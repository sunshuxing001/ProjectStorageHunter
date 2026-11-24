"""Build standalone single-file HTML and progressive multi-file web packages for V4 (PixiJS 2.5D).

Usage:
  python3 client/tools/build_v4.py          # Basic Launch (4.0.0-basic, ads disabled)
  python3 client/tools/build_v4.py --full   # Full Launch (4.0.0-full, rewarded + midgame ads)
"""
from __future__ import annotations

import base64
import io
import json
import re
import shutil
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
V4_DIR = ROOT / 'v4'
VERSION_BASIC = '4.0.0-basic'
VERSION_FULL = '4.0.0-full'

FORBIDDEN_JARGON = ('双选主界面', '逻辑规则', '痛点', '兜底', '测试桩')
FORBIDDEN_IP_TERMS = (
    'Sotheby', 'Dan & Laura', 'Dan y Laura', '丹与劳拉',
    "Dave 'The Mogul'", "Darrell 'The Gambler'", 'YUUUP',
    'Apple-1', 'Apple Computer', 'Intel 4004', 'Leica M3', 'Summarit',
    'Taito', 'Space Invaders', 'Victrola', 'Fabergé', 'NASA ',
    'Wozniak', 'Homebrew Computer', 'Byte Shop', 'HP-35', 'Datanetics',
    'Sanyo', 'Fairchild', 'Busicom', 'Zeiss', 'Leitz', "Master's Voice",
    'Lalique', 'Rembrandt', 'Apollo 11', 'Sharp', 'SHARP', 'ASML', 'TSMC',
    'STORAGE WARS', 'Storage Wars',
)
CJK_RE = re.compile(r'[\u4e00-\u9fff]')
EMOJI_RE = re.compile(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\u2300-\u23FF\uFE0F\u200D]')
SYNTH_AUDIO_RE = re.compile(r'\b(?:playTone|createOscillator)\b')
ASSET_PATH_RE = re.compile(r'assets/(?:resources|v2|v4)/[a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png|m4a)')

MODULE_ORDER = [
    'assets_manifest.js',
    'catalog_v4.js',
    'i18n.js',
    'sdk.js',
    'audio.js',
    'state.js',
    'stage_engine.js',
    'ui_modals.js',
    'scene_workshop.js',
    'scene_auction.js',
    'scene_counter.js',
    'main.js',
]

_OPT_ASSET_CACHE: dict[Path, tuple[bytes, str]] = {}


def syntax_check_js_files(src_dir: Path) -> list[Path]:
    js_files = sorted(src_dir.glob('*.js'))
    if not js_files:
        raise FileNotFoundError(f'No JS files found in {src_dir}')
    found_names = {p.name for p in js_files}
    ordered_set = set(MODULE_ORDER)
    missing = [m for m in MODULE_ORDER if m not in found_names]
    if missing:
        raise FileNotFoundError(f'Missing V4 source modules: {missing}')
    extra = sorted(found_names - ordered_set)
    if extra:
        raise ValueError(f'Unlisted V4 JS modules not in MODULE_ORDER: {extra}')

    for p in js_files:
        proc = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
        if proc.returncode != 0:
            raise RuntimeError(f'Syntax error in {p.name}:\n{proc.stderr or proc.stdout}')
    return js_files


def static_validate_sources(js_files: list[Path], html_tpl: str):
    if EMOJI_RE.search(html_tpl):
        raise ValueError('Native OS emoji found in client/v4/index.html')
    for ip_term in FORBIDDEN_IP_TERMS:
        if ip_term in html_tpl:
            raise ValueError(f"Forbidden IP term '{ip_term}' found in client/v4/index.html")
    for jargon in FORBIDDEN_JARGON:
        if jargon in html_tpl:
            raise ValueError(f"Forbidden jargon '{jargon}' found in client/v4/index.html")

    for p in js_files:
        txt = p.read_text(encoding='utf-8')
        if SYNTH_AUDIO_RE.search(txt):
            raise ValueError(f'Forbidden oscillator/synth call (playTone/createOscillator) found in {p.name}')
        if EMOJI_RE.search(txt):
            raise ValueError(f'Native OS emoji found in {p.name}')
        for ip_term in FORBIDDEN_IP_TERMS:
            if ip_term in txt:
                raise ValueError(f"Forbidden IP term '{ip_term}' found in {p.name}")
        for jargon in FORBIDDEN_JARGON:
            if jargon in txt:
                raise ValueError(f"Forbidden jargon '{jargon}' found in {p.name}")
        for lang, _, value in re.findall(r'\b(en|es)\s*:\s*(["\'`])((?:\\.|(?!\2).)*?)\2', txt, re.S):
            if CJK_RE.search(value):
                raise ValueError(f'Untranslated CJK in {p.name} ({lang}): {value[:80]}')

    # Validate runtime i18n/catalog tables via Node ESM import to catch nested en/es dictionaries too
    node_validator = r"""
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const srcDir = process.argv[1];
const CJK = /[\u4e00-\u9fff]/;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2300-\u23FF\uFE0F\u200D]/u;

function scanVal(val, keyPath, langCtx) {
  if (typeof val === 'string') {
    if (EMOJI.test(val)) throw new Error(`Emoji in ${keyPath}: ${val}`);
    if ((langCtx === 'en' || langCtx === 'es') && CJK.test(val)) {
      throw new Error(`CJK in ${langCtx} string at ${keyPath}: ${val}`);
    }
    return;
  }
  if (Array.isArray(val)) {
    val.forEach((v, i) => scanVal(v, `${keyPath}[${i}]`, langCtx));
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      const nextLang = (k === 'en' || k === 'es' || k === 'zh') ? k : langCtx;
      scanVal(v, keyPath ? `${keyPath}.${k}` : k, nextLang);
    }
  }
}

const i18nMod = await import(pathToFileURL(path.join(srcDir, 'i18n.js')).href);
for (const [k, v] of Object.entries(i18nMod)) {
  if (v && typeof v === 'object') scanVal(v, `i18n.${k}`, null);
}
const catMod = await import(pathToFileURL(path.join(srcDir, 'catalog_v4.js')).href);
for (const [k, v] of Object.entries(catMod)) {
  if (v && typeof v === 'object') scanVal(v, `catalog_v4.${k}`, null);
}
"""
    proc = subprocess.run(['node', '--input-type=module', '-e', node_validator, str(V4_DIR / 'src')],
                          capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f'Runtime i18n/catalog validation failed:\n{proc.stderr or proc.stdout}')


def _optimize_asset_bytes(asset_path: Path) -> tuple[bytes, str]:
    cached = _OPT_ASSET_CACHE.get(asset_path)
    if cached is not None:
        return cached
    if not asset_path.exists():
        raise FileNotFoundError(f'Missing referenced asset: {asset_path}')
    raw = asset_path.read_bytes()
    ext = asset_path.suffix.lower()
    name = asset_path.name
    rel_posix = asset_path.relative_to(ROOT).as_posix()

    if ext == '.m4a':
        res = (raw, 'audio/mp4')
    elif ext == '.webp':
        with Image.open(io.BytesIO(raw)) as im:
            resized = False
            is_v4_cutout = rel_posix.startswith('assets/v4/')
            if is_v4_cutout:
                max_dim = 600 if name.startswith(('buyer_', 'rival_', 'char_')) else 512
                if im.width > max_dim or im.height > max_dim:
                    if im.mode in ('P', 'LA'):
                        im = im.convert('RGBA')
                    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                    resized = True
                q = 80
            elif name.startswith('tex_') and (im.width > 512 or im.height > 512):
                if im.mode in ('P', 'LA'):
                    im = im.convert('RGBA')
                im.thumbnail((512, 512), Image.Resampling.LANCZOS)
                resized = True
                q = 72
            elif name.startswith('relic_') and (im.width > 768 or im.height > 768):
                if im.mode in ('P', 'LA'):
                    im = im.convert('RGBA')
                im.thumbnail((768, 768), Image.Resampling.LANCZOS)
                resized = True
                q = 76
            else:
                q = 76 if name.startswith('relic_') else (72 if name.startswith('tex_') else 78)

            buf = io.BytesIO()
            im.save(buf, format='WEBP', quality=q, method=4)
            cand = buf.getvalue()
            if resized or len(cand) < len(raw):
                raw = cand
        res = (raw, 'image/webp')
    elif ext == '.png':
        with Image.open(io.BytesIO(raw)) as im:
            if im.width > 1024 or im.height > 1024:
                im = im.convert('RGBA')
                im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im.save(buf, format='PNG', optimize=True)
                raw = buf.getvalue()
        res = (raw, 'image/png')
    elif ext in ('.jpg', '.jpeg'):
        with Image.open(io.BytesIO(raw)) as im:
            im = im.convert('RGB')
            resized = False
            if im.width > 1280 or im.height > 720:
                im.thumbnail((1280, 720), Image.Resampling.LANCZOS)
                resized = True
            buf = io.BytesIO()
            im.save(buf, format='JPEG', quality=76, optimize=True, progressive=True)
            cand = buf.getvalue()
            if resized or len(cand) < len(raw):
                raw = cand
        res = (raw, 'image/jpeg')
    else:
        raise ValueError(f'Unsupported asset extension: {asset_path}')

    _OPT_ASSET_CACHE[asset_path] = res
    return res


def _encode_asset(asset_path: Path) -> str:
    data_bytes, mime = _optimize_asset_bytes(asset_path)
    return f'data:{mime};base64,' + base64.b64encode(data_bytes).decode('ascii')


def _short_asset_key(rel_path: str) -> str:
    if rel_path.startswith('assets/v4/'):
        return 'v4/' + rel_path[len('assets/v4/'):]
    if rel_path.startswith('assets/v2/'):
        return 'v2/' + rel_path[len('assets/v2/'):]
    if rel_path.startswith('assets/resources/'):
        return 'res/' + rel_path[len('assets/resources/'):]
    return Path(rel_path).name


def _transform_esm_module(name: str, txt: str) -> str:
    exports: list[tuple[str, str]] = []  # (export_name, local_name)

    # 1. Replace `import { a, b as c } from './mod.js';`
    def _repl_named_import(m: re.Match) -> str:
        spec = m.group(1)
        mod_file = Path(m.group(2)).name
        parts = []
        for item in spec.split(','):
            item = item.strip()
            if not item:
                continue
            as_m = re.match(r'^(\w+)\s+as\s+(\w+)$', item)
            if as_m:
                parts.append(f'{as_m.group(1)}: {as_m.group(2)}')
            else:
                parts.append(item)
        return f"const {{ {', '.join(parts)} }} = __require('{mod_file}');"

    txt = re.sub(
        r'^import\s*\{([\s\S]*?)\}\s*from\s*[\'"]([^\'"]+)[\'"];?\s*$',
        _repl_named_import,
        txt,
        flags=re.M,
    )
    txt = re.sub(
        r'^import\s+\*\s+as\s+(\w+)\s+from\s*[\'"]([^\'"]+)[\'"];?\s*$',
        lambda m: f"const {m.group(1)} = __require('{Path(m.group(2)).name}');",
        txt,
        flags=re.M,
    )
    txt = re.sub(
        r'^import\s+(\w+)\s+from\s*[\'"]([^\'"]+)[\'"];?\s*$',
        lambda m: f"const {m.group(1)} = __require('{Path(m.group(2)).name}').default;",
        txt,
        flags=re.M,
    )

    # 2. Handle `export { A as B, C };`
    def _repl_export_list(m: re.Match) -> str:
        for item in m.group(1).split(','):
            item = item.strip()
            if not item:
                continue
            as_m = re.match(r'^(\w+)\s+as\s+(\w+)$', item)
            if as_m:
                exports.append((as_m.group(2), as_m.group(1)))
            else:
                exports.append((item, item))
        return ''

    txt = re.sub(r'^export\s*\{([\s\S]*?)\};?\s*$', _repl_export_list, txt, flags=re.M)

    # 3. Handle `export const/let/var/function/async function/class Name`
    def _repl_export_decl(m: re.Match) -> str:
        prefix = m.group(1)
        ident = m.group(2)
        exports.append((ident, ident))
        return f'{prefix}{ident}'

    txt = re.sub(
        r'^export\s+((?:async\s+)?(?:function|const|let|var|class)\s+)(\w+)',
        _repl_export_decl,
        txt,
        flags=re.M,
    )

    # 4. Handle `export default`
    txt = re.sub(r'^export\s+default\s+', '__exports.default = ', txt, flags=re.M)

    export_lines = []
    seen_exp = set()
    for exp_name, local_name in exports:
        if exp_name in seen_exp:
            continue
        seen_exp.add(exp_name)
        export_lines.append(
            f"Object.defineProperty(__exports, '{exp_name}', {{ enumerable: true, get: () => {local_name} }});"
        )

    body = txt + '\n' + '\n'.join(export_lines)
    return f"__modules['{name}'] = function(__require, __exports) {{\n{body}\n}};"


def bundle_v4_js() -> str:
    chunks = [
        'const __modules = Object.create(null);',
        'const __cache = Object.create(null);',
        'function __require(id) {',
        '  if (__cache[id]) return __cache[id].exports;',
        '  const mod = { exports: {} };',
        '  __cache[id] = mod;',
        '  if (!__modules[id]) throw new Error("Missing bundled module: " + id);',
        '  __modules[id](__require, mod.exports);',
        '  return mod.exports;',
        '}',
    ]
    for name in MODULE_ORDER:
        src_path = V4_DIR / 'src' / name
        txt = src_path.read_text(encoding='utf-8')
        chunks.append(f'// === {name} ===\n' + _transform_esm_module(name, txt))
    chunks.append("__require('main.js');")
    bundled = '(function(){\n"use strict";\n' + '\n'.join(chunks) + '\n})();'

    # Verify bundled JS parses cleanly with Node
    proc = subprocess.run(
        ['node', '-e', 'let d="";process.stdin.on("data",c=>d+=c);process.stdin.on("end",()=>{new Function(d);});'],
        input=bundled,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f'Bundled V4 JS syntax verification failed:\n{proc.stderr or proc.stdout}')
    return bundled


def inline_assets_into_bundle(js_text: str) -> tuple[str, str, int]:
    paths = list(dict.fromkeys(ASSET_PATH_RE.findall(js_text)))
    inline_map: dict[str, str] = {}
    rel_to_key: dict[str, str] = {}

    for rel in paths:
        short_key = _short_asset_key(rel)
        if short_key not in inline_map:
            inline_map[short_key] = _encode_asset(ROOT / rel)
        rel_to_key[rel] = short_key

    js_inlined = ASSET_PATH_RE.sub(lambda m: rel_to_key[m.group(0)], js_text)
    if ASSET_PATH_RE.search(js_inlined):
        raise RuntimeError('Un-inlined local asset path remaining in bundled JS!')
    preamble = f'window.__SH_INLINE_ASSETS__ = {json.dumps(inline_map, separators=(",", ":"))};'
    return preamble, js_inlined, len(inline_map)


def prepare_web_bundle(js_text: str, full_mode: bool) -> tuple[str, dict[str, bytes]]:
    paths = list(dict.fromkeys(ASSET_PATH_RE.findall(js_text)))
    web_assets: dict[str, bytes] = {}
    for rel in paths:
        if rel not in web_assets:
            web_assets[rel] = _optimize_asset_bytes(ROOT / rel)[0]
    js_web = js_text
    if full_mode:
        js_web, swapped = re.subn(r"const RELEASE_MODE\s*=\s*'basic'", "const RELEASE_MODE = 'full'", js_web, count=1)
        if swapped != 1:
            raise RuntimeError('Failed to switch RELEASE_MODE to full in progressive web bundle')
    return js_web, web_assets


def _extract_priority_asset_paths() -> list[str]:
    script = r"""
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const mod = await import(pathToFileURL(path.join(process.argv[1], 'assets_manifest.js')).href);
const keys = Array.isArray(mod.V4_PRIORITY_IMAGES) ? mod.V4_PRIORITY_IMAGES : [];
const imgs = mod.V4_IMAGES || {};
const paths = keys.map((k) => imgs[k]).filter((v) => typeof v === 'string');
console.log(JSON.stringify(paths));
"""
    proc = subprocess.run(['node', '--input-type=module', '-e', script, str(V4_DIR / 'src')],
                          capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f'Failed to inspect V4_PRIORITY_IMAGES:\n{proc.stderr or proc.stdout}')
    return json.loads(proc.stdout.strip() or '[]')


def _assemble_html(html_tpl: str, pixi_js: str, script_blocks: list[str]) -> str:
    html_out = html_tpl
    if pixi_js:
        pixi_tag = '<script src="vendor/pixi.min.js"></script>'
        if pixi_tag not in html_out:
            raise RuntimeError('Expected <script src="vendor/pixi.min.js"></script> in client/v4/index.html')
        html_out = html_out.replace(
            pixi_tag,
            f'<script>\n{pixi_js.replace("</script", "<\\/script")}\n</script>',
            1,
        )
    tags = '\n'.join(
        f'<script>\n{blk.replace("</script", "<\\/script")}\n</script>'
        for blk in script_blocks
    )
    entry_tag = '<script type="module" src="src/main.js"></script>'
    if entry_tag not in html_out:
        raise RuntimeError('Expected <script type="module" src="src/main.js"></script> in client/v4/index.html')
    html_out = html_out.replace(entry_tag, tags, 1)
    return html_out


def main():
    full_mode = '--full' in sys.argv
    version = VERSION_FULL if full_mode else VERSION_BASIC

    html_tpl_path = V4_DIR / 'index.html'
    pixi_js_path = V4_DIR / 'vendor' / 'pixi.min.js'
    if not html_tpl_path.exists():
        raise FileNotFoundError(f'Missing V4 HTML template: {html_tpl_path}')
    if not pixi_js_path.exists():
        raise FileNotFoundError(f'Missing PixiJS vendor bundle: {pixi_js_path}')

    html_tpl = html_tpl_path.read_text(encoding='utf-8')
    pixi_js_text = pixi_js_path.read_text(encoding='utf-8')

    js_files = syntax_check_js_files(V4_DIR / 'src')
    static_validate_sources(js_files, html_tpl)

    if 'https://sdk.crazygames.com/crazygames-sdk-v3.js' not in html_tpl:
        raise RuntimeError('Missing CrazyGames SDK v3 script tag in client/v4/index.html')

    raw_js_bundle = bundle_v4_js()
    preamble, js_bundle, asset_count = inline_assets_into_bundle(raw_js_bundle)

    if full_mode:
        js_bundle, swapped = re.subn(r"const RELEASE_MODE\s*=\s*'basic'", "const RELEASE_MODE = 'full'", js_bundle, count=1)
        if swapped != 1 or not re.search(r"const RELEASE_MODE\s*=\s*'full'", js_bundle):
            raise RuntimeError('Failed to switch RELEASE_MODE to full')
    else:
        if not re.search(r"const RELEASE_MODE\s*=\s*'basic'", js_bundle):
            raise RuntimeError('Basic build must keep RELEASE_MODE = basic')

    if js_bundle.count('crazyBridge.happytime()') > 4:
        raise RuntimeError('Too many crazyBridge.happytime() calls in bundle')

    # 1. Standalone single-file HTML
    html_out = _assemble_html(html_tpl, pixi_js_text, [preamble, js_bundle])
    scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)', html_out)
    if scripts != ['https://sdk.crazygames.com/crazygames-sdk-v3.js']:
        raise RuntimeError(f'Unexpected external scripts in single-file HTML: {scripts}')
    if ASSET_PATH_RE.search(html_out):
        raise RuntimeError('Un-inlined local asset path remaining in standalone HTML!')

    html_bytes = html_out.encode('utf-8')
    if len(html_bytes) >= 18 * 1024 * 1024:
        raise RuntimeError(f'Standalone HTML exceeded 18 MiB budget ({len(html_bytes)} bytes)')

    build_dir = ROOT / 'crazygames_build'
    build_dir.mkdir(exist_ok=True)
    out_html_name = 'index_full_ads.html' if full_mode else 'index.html'
    (build_dir / out_html_name).write_bytes(html_bytes)

    single_zip_name = (
        f'storage_hunter_crazygames_v{VERSION_FULL}-ads.zip'
        if full_mode else
        f'storage_hunter_crazygames_v{VERSION_BASIC}.zip'
    )
    single_zip_path = ROOT / single_zip_name
    with ZipFile(single_zip_path, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr('index.html', html_bytes)
    with ZipFile(single_zip_path) as zf:
        assert zf.namelist() == ['index.html']
        assert zf.testzip() is None

    # 2. Progressive multi-file web build + ZIP
    js_web, web_assets = prepare_web_bundle(raw_js_bundle, full_mode)
    web_html = _assemble_html(html_tpl, '', ["window.__SH_ASSET_BASE__ = '';", js_web])
    web_html_bytes = web_html.encode('utf-8')
    pixi_bytes = pixi_js_text.encode('utf-8')
    web_assets['vendor/pixi.min.js'] = pixi_bytes

    web_scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)', web_html)
    if web_scripts != ['https://sdk.crazygames.com/crazygames-sdk-v3.js', 'vendor/pixi.min.js']:
        raise RuntimeError(f'Unexpected external scripts in progressive web HTML: {web_scripts}')

    priority_paths = _extract_priority_asset_paths()
    priority_bytes = sum(len(web_assets[p]) for p in priority_paths if p in web_assets)
    first_paint_bytes = len(web_html_bytes) + len(pixi_bytes) + priority_bytes
    if first_paint_bytes >= 5 * 1024 * 1024:
        raise RuntimeError(
            f'Progressive first-paint payload exceeded 5 MB budget '
            f'({first_paint_bytes} bytes: html={len(web_html_bytes)}, pixi={len(pixi_bytes)}, priority={priority_bytes})'
        )

    web_dir = build_dir / ('web_full_ads' if full_mode else 'web')
    if web_dir.exists():
        shutil.rmtree(web_dir)
    web_dir.mkdir(parents=True)
    (web_dir / 'index.html').write_bytes(web_html_bytes)
    for rel, data_bytes in web_assets.items():
        dst = web_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data_bytes)

    web_zip_name = (
        f'storage_hunter_crazygames_v{VERSION_FULL}-ads-web.zip'
        if full_mode else
        f'storage_hunter_crazygames_v{VERSION_BASIC}-web.zip'
    )
    web_zip_path = ROOT / web_zip_name
    with ZipFile(web_zip_path, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr('index.html', web_html_bytes)
        for rel in sorted(web_assets.keys()):
            zf.writestr(rel, web_assets[rel])
    with ZipFile(web_zip_path) as zf:
        assert zf.testzip() is None

    web_total_bytes = len(web_html_bytes) + sum(len(b) for b in web_assets.values())
    manifest = {
        'version': version,
        'engine': 'HTML5 / PixiJS v8 2.5D Illustrated Stage',
        'launchMode': 'Full Launch (IAA rewarded + midgame ads enabled)' if full_mode else 'Basic Launch (ads disabled)',
        'archive': single_zip_path.name,
        'archiveBytes': single_zip_path.stat().st_size,
        'uncompressedBytes': len(html_bytes),
        'inlinedAssetCount': asset_count,
        'webFolder': f'crazygames_build/{web_dir.name}',
        'webFolderEntryBytes': len(web_html_bytes),
        'webFirstPaintBytes': first_paint_bytes,
        'webPriorityAssetCount': len(priority_paths),
        'webFolderTotalBytes': web_total_bytes,
        'webAssetCount': len(web_assets),
        'webArchive': web_zip_path.name,
        'webArchiveBytes': web_zip_path.stat().st_size,
        'entrySha256': sha256(html_bytes).hexdigest(),
    }
    if not full_mode:
        (ROOT / 'submission' / 'build-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(manifest, indent=2))


if __name__ == '__main__':
    main()
