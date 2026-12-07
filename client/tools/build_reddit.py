"""Build Reddit Devvit Web client bundle from V4 (PixiJS 2.5D + Museum Gallery).

Usage:
  python3 client/tools/build_reddit.py
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import build_v4  # noqa: E402

REPO_ROOT = TOOLS_DIR.parents[1]
REDDIT_CLIENT_DIST = REPO_ROOT / 'reddit' / 'dist' / 'client'
CG_SCRIPT_LINE_RE = re.compile(
    r'\s*<script\s+src=["\']https://sdk\.crazygames\.com/crazygames-sdk-v3\.js["\']\s*>\s*</script>\s*\n?'
)


def main() -> None:
    html_tpl_path = build_v4.V4_DIR / 'index.html'
    pixi_js_path = build_v4.V4_DIR / 'vendor' / 'pixi.min.js'
    if not html_tpl_path.exists():
        raise FileNotFoundError(f'Missing V4 HTML template: {html_tpl_path}')
    if not pixi_js_path.exists():
        raise FileNotFoundError(f'Missing PixiJS vendor bundle: {pixi_js_path}')

    raw_html_tpl = html_tpl_path.read_text(encoding='utf-8')
    html_tpl, removed = CG_SCRIPT_LINE_RE.subn('\n  ', raw_html_tpl, count=1)
    if removed != 1:
        raise RuntimeError('Failed to strip CrazyGames SDK script tag from client/v4/index.html')

    js_files = build_v4.syntax_check_js_files(build_v4.V4_DIR / 'src')
    build_v4.static_validate_sources(js_files, html_tpl)

    raw_js_bundle = build_v4.bundle_v4_js()
    js_web, web_assets = build_v4.prepare_web_bundle(raw_js_bundle, full_mode=False)

    platform_preamble = (
        "window.__SH_PLATFORM__ = 'reddit';\n"
        "window.__SH_ASSET_BASE__ = '';"
    )
    game_js_text = f"{platform_preamble}\n{js_web}\n"
    game_js_bytes = game_js_text.encode('utf-8')

    entry_tag = '<script type="module" src="src/main.js"></script>'
    if entry_tag not in html_tpl:
        raise RuntimeError(f'Missing {entry_tag} in client/v4/index.html')
    pixi_bytes = pixi_js_path.read_bytes()
    pixi_hash = hashlib.sha256(pixi_bytes).hexdigest()[:10]
    game_hash = hashlib.sha256(game_js_bytes).hexdigest()[:10]
    game_html = html_tpl.replace(
        '<script src="vendor/pixi.min.js"></script>',
        f'<script src="vendor/pixi.min.js?v={pixi_hash}"></script>',
        1,
    ).replace(entry_tag, f'<script src="game.js?v={game_hash}"></script>', 1)
    game_html_bytes = game_html.encode('utf-8')
    web_assets['vendor/pixi.min.js'] = pixi_bytes

    all_script_tags = re.findall(r'<script\b([^>]*)>', game_html, flags=re.IGNORECASE)
    for attrs in all_script_tags:
        if not re.search(r'\bsrc\s*=\s*["\'][^"\']+["\']', attrs, flags=re.IGNORECASE):
            raise RuntimeError(f'Inline <script> tag forbidden by Devvit CSP in game.html: <script{attrs}>')

    scripts = [s.split('?', 1)[0] for s in re.findall(r'<script[^>]+src=["\']([^"\']+)', game_html)]
    if scripts != ['vendor/pixi.min.js', 'game.js']:
        raise RuntimeError(f'Unexpected external scripts in Reddit game.html: {scripts}')
    if 'sdk.crazygames.com' in game_html:
        raise RuntimeError('CrazyGames SDK URL still present in Reddit game.html')
    if "window.__SH_PLATFORM__ = 'reddit'" not in game_js_text:
        raise RuntimeError('Missing Reddit platform flag in Reddit game.js')

    REDDIT_CLIENT_DIST.mkdir(parents=True, exist_ok=True)
    for sub_name in ('assets', 'vendor'):
        sub_dir = REDDIT_CLIENT_DIST / sub_name
        if sub_dir.exists():
            shutil.rmtree(sub_dir)

    (REDDIT_CLIENT_DIST / 'game.html').write_bytes(game_html_bytes)
    game_js_path = REDDIT_CLIENT_DIST / 'game.js'
    game_js_path.write_bytes(game_js_bytes)

    syntax_check = subprocess.run(['node', '--check', str(game_js_path)], capture_output=True, text=True)
    if syntax_check.returncode != 0:
        raise RuntimeError(f'Syntax error in bundled game.js:\n{syntax_check.stderr or syntax_check.stdout}')

    for rel, data_bytes in web_assets.items():
        dst = REDDIT_CLIENT_DIST / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data_bytes)

    total_bytes = len(game_html_bytes) + len(game_js_bytes) + sum(len(b) for b in web_assets.values())
    if total_bytes >= 15 * 1024 * 1024:
        raise RuntimeError(f'Reddit client bundle exceeded 15 MiB budget ({total_bytes} bytes)')

    manifest = {
        'platform': 'reddit-devvit-web-v4',
        'engine': 'HTML5 / PixiJS v8 2.5D + Museum Gallery',
        'entry': 'game.html',
        'outDir': str(REDDIT_CLIENT_DIST.relative_to(REPO_ROOT)),
        'entryBytes': len(game_html_bytes),
        'gameJsBytes': len(game_js_bytes),
        'assetCount': len(web_assets),
        'totalBytes': total_bytes,
    }
    print(json.dumps(manifest, indent=2))


if __name__ == '__main__':
    main()
