"""Build separate distribution packages for GameDistribution, GamePix, and GameMonetize.

Usage:
  python3 client/tools/build_platforms.py
"""
from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import build_v4  # noqa: E402

REPO_ROOT = TOOLS_DIR.parents[1]
PLATFORMS_OUT = build_v4.ROOT / 'dist_platforms'

CG_SCRIPT_LINE_RE = re.compile(
    r'\s*<script\s+src=["\']https://sdk\.crazygames\.com/crazygames-sdk-v3\.js["\']\s*>\s*</script>\s*\n?'
)

PLATFORM_CONFIGS = {
    'gamedistribution': {
        'label': 'GameDistribution (Azerion)',
        'zip_name': 'storage_hunter_gamedistribution.zip',
        'head_snippet': """  <script>
    window["GD_OPTIONS"] = {
      "gameId": "YOUR_GAMEDISTRIBUTION_GAME_ID",
      "onEvent": function (event) {
        if (typeof window.__SH_GD_EVENT__ === "function") {
          window.__SH_GD_EVENT__(event);
        }
      }
    };
    (function (d, s, id) {
      var js, fjs = d.getElementsByTagName(s)[0];
      if (d.getElementById(id)) return;
      js = d.createElement(s); js.id = id;
      js.src = "https://html5.api.gamedistribution.com/main.min.js";
      fjs.parentNode.insertBefore(js, fjs);
    })(document, "script", "gamedistribution-jssdk");
  </script>""",
        'readme': (
            'GameDistribution (Azerion) Distribution Package\n'
            '================================================\n'
            '1. Create your game in the GameDistribution developer portal.\n'
            '2. Replace YOUR_GAMEDISTRIBUTION_GAME_ID in index.html (inside GD_OPTIONS) with your real Game ID.\n'
            '3. Re-zip the contents of this directory (excluding README.txt) or upload storage_hunter_gamedistribution.zip after updating gameId.\n'
        ),
    },
    'gamepix': {
        'label': 'GamePix',
        'zip_name': 'storage_hunter_gamepix.zip',
        'head_snippet': '  <script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>',
        'readme': (
            'GamePix Distribution Package\n'
            '============================\n'
            '1. Upload storage_hunter_gamepix.zip directly in the GamePix Developer Dashboard.\n'
            '2. No external links or third-party ad SDKs are included.\n'
            '3. Interstitials and Rewarded Ads automatically pause/mute and resume the PixiJS stage.\n'
        ),
    },
    'gamemonetize': {
        'label': 'GameMonetize',
        'zip_name': 'storage_hunter_gamemonetize.zip',
        'head_snippet': """  <script>
    window.SDK_OPTIONS = {
      gameId: "pmmfn1ochz44hxqgzcp80p8npvjo1mwg",
      onEvent: function (a) {
        if (typeof window.__SH_GM_EVENT__ === "function") {
          window.__SH_GM_EVENT__(a);
        }
      }
    };
    (function (a, b, c) {
      var d = a.getElementsByTagName(b)[0];
      if (a.getElementById(c)) return;
      var s = a.createElement(b); s.id = c;
      s.src = "https://api.gamemonetize.com/sdk.js";
      d.parentNode.insertBefore(s, d);
    })(document, "script", "gamemonetize-sdk");
  </script>""",
        'readme': (
            'GameMonetize Distribution Package\n'
            '=================================\n'
            '1. Create your game in the GameMonetize dashboard to obtain your Game ID.\n'
            '2. Replace YOUR_GAMEMONETIZE_GAME_ID in index.html (inside SDK_OPTIONS) with your real Game ID.\n'
            '3. Test with GameMonetize Verify Game tool and upload the ZIP.\n'
        ),
    },
}


def build_platform(target: str, cfg: dict, raw_js: str, html_tpl: str, pixi_bytes: bytes) -> dict:
    js_web, web_assets = build_v4.prepare_web_bundle(raw_js, full_mode=True)
    js_web, swapped = re.subn(
        r"const PLATFORM_TARGET\s*=\s*'crazygames'",
        f"const PLATFORM_TARGET = '{target}'",
        js_web,
        count=1,
    )
    if swapped != 1:
        raise RuntimeError(f'Failed to switch PLATFORM_TARGET to {target}')

    clean_tpl, removed = CG_SCRIPT_LINE_RE.subn(f"\n{cfg['head_snippet']}\n", html_tpl, count=1)
    if removed != 1:
        raise RuntimeError(f'Failed to replace CrazyGames SDK script tag for {target}')

    if 'sdk.crazygames.com' in clean_tpl:
        raise RuntimeError(f'CrazyGames SDK URL leaked into {target} index.html')

    web_assets['vendor/pixi.min.js'] = pixi_bytes
    game_js_bytes = f"window.__SH_ASSET_BASE__ = '';\n{js_web}\n".encode('utf-8')
    entry_tag = '<script type="module" src="src/main.js"></script>'
    if entry_tag not in clean_tpl:
        raise RuntimeError('Missing entry script tag in client/v4/index.html')
    index_html = clean_tpl.replace(entry_tag, '<script src="game.js"></script>', 1)
    index_bytes = index_html.encode('utf-8')

    target_dir = PLATFORMS_OUT / target
    if target_dir.exists():
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    (target_dir / 'index.html').write_bytes(index_bytes)
    (target_dir / 'game.js').write_bytes(game_js_bytes)
    for rel, data_bytes in web_assets.items():
        dst = target_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data_bytes)

    zip_path = target_dir / cfg['zip_name']
    with ZipFile(zip_path, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr('index.html', index_bytes)
        zf.writestr('game.js', game_js_bytes)
        for rel in sorted(web_assets.keys()):
            zf.writestr(rel, web_assets[rel])
    with ZipFile(zip_path) as zf:
        assert zf.testzip() is None

    (target_dir / 'README.txt').write_text(cfg['readme'], encoding='utf-8')

    total_bytes = len(index_bytes) + len(game_js_bytes) + sum(len(b) for b in web_assets.values())
    return {
        'platform': target,
        'label': cfg['label'],
        'dir': str(target_dir.relative_to(REPO_ROOT)),
        'zip': str(zip_path.relative_to(REPO_ROOT)),
        'zipBytes': zip_path.stat().st_size,
        'unpackedBytes': total_bytes,
        'assetCount': len(web_assets),
    }


def main() -> None:
    html_tpl_path = build_v4.V4_DIR / 'index.html'
    pixi_js_path = build_v4.V4_DIR / 'vendor' / 'pixi.min.js'
    html_tpl = html_tpl_path.read_text(encoding='utf-8')
    pixi_bytes = pixi_js_path.read_bytes()

    js_files = build_v4.syntax_check_js_files(build_v4.V4_DIR / 'src')
    build_v4.static_validate_sources(js_files, html_tpl)
    raw_js = build_v4.bundle_v4_js()

    results = [
        build_platform(target, cfg, raw_js, html_tpl, pixi_bytes)
        for target, cfg in PLATFORM_CONFIGS.items()
    ]
    print(json.dumps({'platforms': results}, indent=2))


if __name__ == '__main__':
    main()
