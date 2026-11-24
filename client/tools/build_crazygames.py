"""Build the standalone HTML upload for V2 without editor files or external assets.

Run: python3 client/tools/build_crazygames.py
"""
from __future__ import annotations

import base64
import io
import json
import re
import shutil
import sys
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
V2_DIR = ROOT / 'v2'
VERSION = '3.0.0-basic'
ZIP_VERSION = '1.1.0-basic'

VALID_CATEGORIES = {
    'tech', 'maritime', 'militaria', 'luxury', 'space',
    'oriental', 'fineart', 'tribal', 'ancient', 'oddity'
}
VALID_FAMILIES = {'mechanical', 'ceramic_jade', 'canvas_wood', 'electronics'}

FORBIDDEN_JARGON = ('双选主界面', '逻辑规则', '痛点', '兜底', '测试桩')
FORBIDDEN_IP_TERMS = (
    'Sotheby', 'Dan & Laura', 'Dan y Laura', '丹与劳拉',
    "Dave 'The Mogul'", "Darrell 'The Gambler'", 'YUUUP',
    'Apple-1', 'Apple Computer', 'Intel 4004', 'Leica M3', 'Summarit',
    'Taito', 'Space Invaders', 'Victrola', 'Fabergé', 'NASA ',
    'Wozniak', 'Homebrew Computer', 'Byte Shop', 'HP-35', 'Datanetics',
    'Sanyo', 'Fairchild', 'Busicom', 'Zeiss', 'Leitz', "Master's Voice",
    'Lalique', 'Rembrandt', 'Apollo 11', 'Sharp', 'SHARP', 'ASML', 'TSMC',
    'STORAGE WARS', 'Storage Wars'
)
CJK_RE = re.compile(r'[\u4e00-\u9fff]')
EMOJI_RE = re.compile(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\u2300-\u23FF\uFE0F\u200D]')

MODULE_ORDER = [
    'catalog_data.js',
    'i18n.js',
    'assets.js',
    'sdk.js',
    'audio.js',
    'extensions.js',
    'state.js',
    'gallery_visitors.js',
    'engine_3d.js',
    'ui_renderer.js',
    'logic_act1.js',
    'scene_act1.js',
    'logic_act2.js',
    'scene_act2.js',
    'logic_act3.js',
    'scene_act3.js',
    'main.js',
]


def _check_i18n_obj(obj: dict, label: str):
    if not isinstance(obj, dict):
        raise ValueError(f"{label} must be an object with en/es/zh strings")
    for lang in ('en', 'es', 'zh'):
        val = obj.get(lang)
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"{label}.{lang} must be a non-empty string")
        if lang in ('en', 'es') and CJK_RE.search(val):
            raise ValueError(f"{label}.{lang} contains untranslated CJK characters")
        if EMOJI_RE.search(val):
            raise ValueError(f"{label}.{lang} contains native OS emoji codepoints")
        for bad in FORBIDDEN_JARGON:
            if bad in val:
                raise ValueError(f"{label}.{lang} contains forbidden developer jargon '{bad}'")
        for ip_term in FORBIDDEN_IP_TERMS:
            if ip_term in val:
                raise ValueError(f"{label}.{lang} contains forbidden trademark/IP term '{ip_term}'")


def _scan_catalog_strings(node, path: str = ''):
    if isinstance(node, dict):
        for k, v in node.items():
            child_path = f"{path}.{k}" if path else str(k)
            _scan_catalog_strings(v, child_path)
    elif isinstance(node, list):
        for idx, v in enumerate(node):
            _scan_catalog_strings(v, f"{path}[{idx}]")
    elif isinstance(node, str):
        if EMOJI_RE.search(node):
            raise ValueError(f"{path} contains native OS emoji codepoints")
        if (path.endswith('.en') or path.endswith('.es')) and CJK_RE.search(node):
            raise ValueError(f"{path} contains untranslated CJK characters")
        for ip_term in FORBIDDEN_IP_TERMS:
            if ip_term in node:
                raise ValueError(f"{path} contains forbidden IP term '{ip_term}'")


def validate_v2_catalog(catalog: dict) -> dict:
    if not isinstance(catalog, dict):
        raise ValueError("catalog_v2.json root must be a JSON object")
    districts = catalog.get('districts')
    relics = catalog.get('relics')
    if not isinstance(districts, list) or len(districts) < 10:
        raise ValueError("catalog_v2.json must define at least 10 districts")
    if not isinstance(relics, dict) or len(relics) < 60:
        raise ValueError("catalog_v2.json must define at least 60 relics")

    for key, r in relics.items():
        if not re.match(r'^[a-z0-9_]+$', key):
            raise ValueError(f"Invalid relic key '{key}': must be snake_case")
        fam = r.get('materialFamily')
        if fam not in VALID_FAMILIES:
            raise ValueError(f"Relic '{key}' invalid materialFamily '{fam}'")
        cat = r.get('category')
        if cat not in VALID_CATEGORIES:
            raise ValueError(f"Relic '{key}' unknown category '{cat}'")
        tex = r.get('texture')
        if not isinstance(tex, str) or not (ROOT / tex).exists():
            raise FileNotFoundError(f"Relic '{key}' texture not found: {tex}")
        start_bid = r.get('startBid', 0)
        fake_val = r.get('fakeVal', 0)
        if not isinstance(start_bid, (int, float)) or start_bid <= 0:
            raise ValueError(f"Relic '{key}' startBid must be > 0")
        if not isinstance(fake_val, (int, float)) or fake_val <= 0 or fake_val > start_bid * 0.35 + 0.01:
            raise ValueError(f"Relic '{key}' fakeVal ({fake_val}) exceeds 35% of startBid ({start_bid})")

        for field in ('titles', 'origins', 'lores', 'fakeTitle', 'fakeDesc', 'fakeFlaw', 'stampName'):
            _check_i18n_obj(r.get(field), f"relics.{key}.{field}")
        fg = r.get('fieldGuide') or {}
        _check_i18n_obj(fg.get('authenticRule'), f"relics.{key}.fieldGuide.authenticRule")
        _check_i18n_obj(fg.get('replicaRule'), f"relics.{key}.fieldGuide.replicaRule")

    seen_ids = set()
    ref_relics = set()
    for idx, dist in enumerate(districts):
        did = dist.get('id')
        if did in seen_ids:
            raise ValueError(f"Duplicate district id '{did}'")
        seen_ids.add(did)
        _check_i18n_obj(dist.get('badge'), f"districts[{idx}].badge")
        _check_i18n_obj(dist.get('desc'), f"districts[{idx}].desc")
        _check_i18n_obj(dist.get('wingMeta'), f"districts[{idx}].wingMeta")
        for rk in dist.get('relicKeys', []):
            if rk not in relics:
                raise ValueError(f"District '{did}' references unknown relic '{rk}'")
            ref_relics.add(rk)

    if ref_relics != set(relics.keys()):
        raise ValueError(f"Unassigned relics: {sorted(set(relics.keys()) - ref_relics)}")

    for pid, aff in (catalog.get('provenanceAffixes') or {}).items():
        _check_i18n_obj(aff.get('label'), f"provenanceAffixes.{pid}.label")
        _check_i18n_obj(aff.get('note'), f"provenanceAffixes.{pid}.note")

    for cid, cache in (catalog.get('hiddenCaches') or {}).items():
        _check_i18n_obj(cache.get('title'), f"hiddenCaches.{cid}.title")
        _check_i18n_obj(cache.get('desc'), f"hiddenCaches.{cid}.desc")
        ctex = cache.get('texture')
        if not isinstance(ctex, str) or not (ROOT / ctex).exists():
            raise FileNotFoundError(f"Hidden cache '{cid}' texture not found: {ctex}")

    for mid, mut in (catalog.get('auctionMutators') or {}).items():
        _check_i18n_obj(mut.get('label'), f"auctionMutators.{mid}.label")
        _check_i18n_obj(mut.get('desc'), f"auctionMutators.{mid}.desc")

    for idx, tpl in enumerate(catalog.get('commissionTemplates') or []):
        _check_i18n_obj(tpl.get('title'), f"commissionTemplates[{idx}].title")
        _check_i18n_obj(tpl.get('desc'), f"commissionTemplates[{idx}].desc")

    _scan_catalog_strings(catalog)
    return {'districts': len(districts), 'relics': len(relics)}


_OPT_ASSET_CACHE: dict[Path, tuple[bytes, str]] = {}


def _optimize_asset_bytes(asset_path: Path) -> tuple[bytes, str]:
    cached = _OPT_ASSET_CACHE.get(asset_path)
    if cached is not None:
        return cached
    if not asset_path.exists():
        raise FileNotFoundError(f"Missing referenced asset: {asset_path}")
    raw = asset_path.read_bytes()
    ext = asset_path.suffix.lower()
    name = asset_path.name
    if ext == '.m4a':
        res = (raw, 'audio/mp4')
    elif ext == '.webp':
        with Image.open(io.BytesIO(raw)) as im:
            resized = False
            if name.startswith(('buyer_', 'rival_', 'char_', 'art_v3_character_')) and (im.width > 256 or im.height > 256):
                if im.mode in ('P', 'LA'):
                    im = im.convert('RGBA')
                im.thumbnail((256, 256), Image.Resampling.LANCZOS)
                resized = True
            elif name.startswith('tex_') and (im.width > 512 or im.height > 512):
                if im.mode in ('P', 'LA'):
                    im = im.convert('RGBA')
                im.thumbnail((512, 512), Image.Resampling.LANCZOS)
                resized = True
            q = 72 if (name.startswith('relic_') and name.endswith('_clean.webp')) else (70 if name.startswith('tex_') else 76)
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
            im.save(buf, format='JPEG', quality=74, optimize=True, progressive=True)
            cand = buf.getvalue()
            if resized or len(cand) < len(raw):
                raw = cand
        res = (raw, 'image/jpeg')
    else:
        raise ValueError(f"Unsupported asset extension: {asset_path}")
    _OPT_ASSET_CACHE[asset_path] = res
    return res


def _encode_asset(asset_path: Path) -> str:
    data_bytes, mime = _optimize_asset_bytes(asset_path)
    return f'data:{mime};base64,' + base64.b64encode(data_bytes).decode('ascii')


def bundle_v2_js() -> str:
    chunks = []
    for name in MODULE_ORDER:
        src_path = V2_DIR / 'src' / name
        txt = src_path.read_text(encoding='utf-8')
        txt = re.sub(r'^import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"];?\s*$', '', txt, flags=re.M)
        txt = re.sub(r'^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)', '', txt, flags=re.M)
        chunks.append(f'// === {name} ===\n' + txt)
    return '(function(){\n"use strict";\n' + '\n'.join(chunks) + '\n})();'


def _short_asset_key(rel_path: str) -> str:
    if rel_path.startswith('assets/v2/'):
        return 'v2/' + rel_path[len('assets/v2/'):]
    return Path(rel_path).name


def _build_superseded_map(catalog: dict | None) -> dict[str, str]:
    assets_txt = (V2_DIR / 'src' / 'assets.js').read_text(encoding='utf-8')
    m = re.search(r'export const V2_ART_OVERRIDES = (\{[\s\S]*?\});', assets_txt)
    if not m:
        return {}
    try:
        overrides = json.loads(m.group(1))
    except Exception:
        return {}
    superseded: dict[str, str] = {}
    relics = (catalog or {}).get('relics') or {}
    caches = (catalog or {}).get('hiddenCaches') or {}
    for k, target_rel in overrides.items():
        if not isinstance(target_rel, str) or not (ROOT / target_rel).exists():
            continue
        if k.startswith('assets/') and k != target_rel:
            superseded[k] = target_rel
        elif k.startswith('relic_') and k[6:] in relics:
            old_tex = relics[k[6:]].get('texture')
            if isinstance(old_tex, str) and old_tex != target_rel:
                superseded[old_tex] = target_rel
        elif k.startswith('cache_') and k[6:] in caches:
            old_tex = caches[k[6:]].get('texture')
            if isinstance(old_tex, str) and old_tex != target_rel:
                superseded[old_tex] = target_rel
    return superseded


def inline_assets_into_bundle(js_text: str, catalog: dict | None = None) -> tuple[str, str]:
    pattern = re.compile(r'assets/(?:resources|v2)/[a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png|m4a)')
    paths = list(dict.fromkeys(pattern.findall(js_text)))
    superseded_map = _build_superseded_map(catalog)
    inline_map: dict[str, str] = {}
    rel_to_key: dict[str, str] = {}

    for rel in paths:
        eff_rel = superseded_map.get(rel, rel)
        if not (ROOT / eff_rel).exists():
            eff_rel = rel
        short_key = _short_asset_key(eff_rel)
        if short_key not in inline_map:
            inline_map[short_key] = _encode_asset(ROOT / eff_rel)
        rel_to_key[rel] = short_key

    js_text = pattern.sub(lambda match: rel_to_key[match.group(0)], js_text)
    assert not pattern.search(js_text), 'Un-inlined local asset path remaining in bundled JS!'
    preamble = f'window.__SH_INLINE_ASSETS__ = {json.dumps(inline_map, separators=(",", ":"))};'
    return preamble, js_text


def prepare_web_bundle(js_text: str, catalog: dict | None = None, full_mode: bool = False) -> tuple[str, dict[str, bytes]]:
    pattern = re.compile(r'assets/(?:resources|v2)/[a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png|m4a)')
    paths = list(dict.fromkeys(pattern.findall(js_text)))
    superseded_map = _build_superseded_map(catalog)
    web_assets: dict[str, bytes] = {}
    rel_to_eff: dict[str, str] = {}

    for rel in paths:
        eff_rel = superseded_map.get(rel, rel)
        if not (ROOT / eff_rel).exists():
            eff_rel = rel
        if eff_rel not in web_assets:
            web_assets[eff_rel] = _optimize_asset_bytes(ROOT / eff_rel)[0]
        rel_to_eff[rel] = eff_rel

    js_web = pattern.sub(lambda match: rel_to_eff[match.group(0)], js_text)
    if full_mode:
        js_web, _ = re.subn(r"const RELEASE_MODE\s*=\s*'basic'", "const RELEASE_MODE = 'full'", js_web, count=1)
    return js_web, web_assets


def _assemble_html(html_tpl: str, css_text: str, three_js: str, script_blocks: list[str]) -> str:
    html_out = html_tpl
    if '<link rel="stylesheet" href="styles/main.css" />' in html_out:
        html_out = html_out.replace(
            '<link rel="stylesheet" href="styles/main.css" />',
            f'<style>\n{css_text}\n</style>',
            1,
        )
    if three_js and '<script src="vendor/three.min.js"></script>' in html_out:
        html_out = html_out.replace(
            '<script src="vendor/three.min.js"></script>',
            f'<script>\n{three_js.replace("</script", "<\\/script")}\n</script>',
            1,
        )
    tags = '\n'.join(
        f'<script>\n{blk.replace("</script", "<\\/script")}\n</script>'
        for blk in script_blocks
    )
    html_out = html_out.replace(
        '<script type="module" src="src/main.js"></script>',
        tags,
        1,
    )
    return html_out


def main():
    full_mode = '--full' in sys.argv
    catalog = json.loads((V2_DIR / 'data' / 'catalog_v2.json').read_text(encoding='utf-8'))
    catalog_stats = validate_v2_catalog(catalog)

    html_tpl = (V2_DIR / 'index.html').read_text(encoding='utf-8')
    css_path = V2_DIR / 'styles' / 'main.css'
    css_text = css_path.read_text(encoding='utf-8') if css_path.exists() else ''
    three_js_path = V2_DIR / 'vendor' / 'three.min.js'
    assert three_js_path.exists(), f'Missing Three.js vendor bundle: {three_js_path}'
    three_js_text = three_js_path.read_text(encoding='utf-8')
    raw_js_bundle = bundle_v2_js()

    preamble, js_bundle = inline_assets_into_bundle(raw_js_bundle, catalog)

    # Validate rules before HTML assembly
    assert 'https://sdk.crazygames.com/crazygames-sdk-v3.js' in html_tpl
    if full_mode:
        js_bundle, swapped = re.subn(r"const RELEASE_MODE\s*=\s*'basic'", "const RELEASE_MODE = 'full'", js_bundle, count=1)
        assert swapped == 1 and re.search(r"const RELEASE_MODE\s*=\s*'full'", js_bundle), 'Failed to switch RELEASE_MODE to full'
    else:
        assert re.search(r"const RELEASE_MODE\s*=\s*'basic'", js_bundle), 'Release must remain Basic'
    assert js_bundle.count('crazyBridge.happytime()') <= 4, 'Too many happytime() calls'
    for ip_term in FORBIDDEN_IP_TERMS:
        assert ip_term not in js_bundle and ip_term not in html_tpl, f'Forbidden IP term: {ip_term}'
    assert not EMOJI_RE.search(js_bundle) and not EMOJI_RE.search(html_tpl), 'Emoji found!'

    for lang, _, value in re.findall(r'\b(en|es)\s*:\s*(["\'`])((?:\\.|(?!\2).)*?)\2', js_bundle, re.S):
        assert not CJK_RE.search(value), f'CJK in {lang} text: {value[:80]}'

    html_out = _assemble_html(html_tpl, css_text, three_js_text, [preamble, js_bundle])

    scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)', html_out)
    assert scripts == ['https://sdk.crazygames.com/crazygames-sdk-v3.js'], scripts
    asset_path_re = r'assets/(?:resources|v2)/[a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png|m4a)'
    assert not re.search(asset_path_re, html_out), 'Un-inlined local asset path remaining in built HTML!'

    html_bytes = html_out.encode('utf-8')
    assert len(html_bytes) < 18 * 1024 * 1024, f'Standalone HTML exceeded 18 MB budget ({len(html_bytes)} bytes)'

    build_dir = ROOT / 'crazygames_build'
    build_dir.mkdir(exist_ok=True)
    out_html_name = 'index_full_ads.html' if full_mode else 'index.html'
    (build_dir / out_html_name).write_bytes(html_bytes)

    zip_path = ROOT / ('storage_hunter_crazygames_v2.0.0-full-ads.zip' if full_mode else f'storage_hunter_crazygames_v{ZIP_VERSION}.zip')
    with ZipFile(zip_path, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr('index.html', html_bytes)
    with ZipFile(zip_path) as zf:
        assert zf.namelist() == ['index.html']
        assert zf.testzip() is None
        assert zf.read('index.html') == html_bytes

    # Multi-file progressive web folder + ZIP (eliminates slow single-file boot on throttled networks)
    js_web, web_assets = prepare_web_bundle(raw_js_bundle, catalog, full_mode)
    web_html = _assemble_html(html_tpl, css_text, '', ["window.__SH_ASSET_BASE__ = '';", js_web])
    web_html_bytes = web_html.encode('utf-8')
    web_assets['vendor/three.min.js'] = three_js_text.encode('utf-8')
    web_scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)', web_html)
    assert web_scripts == ['https://sdk.crazygames.com/crazygames-sdk-v3.js', 'vendor/three.min.js'], web_scripts

    web_dir = build_dir / ('web_full_ads' if full_mode else 'web')
    if web_dir.exists():
        shutil.rmtree(web_dir)
    web_dir.mkdir(parents=True)
    (web_dir / 'index.html').write_bytes(web_html_bytes)
    for eff_rel, data_bytes in web_assets.items():
        dst = web_dir / eff_rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data_bytes)

    web_zip_path = ROOT / ('storage_hunter_crazygames_v2.0.0-full-ads-web.zip' if full_mode else 'storage_hunter_crazygames_v2.0.0-basic-web.zip')
    with ZipFile(web_zip_path, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr('index.html', web_html_bytes)
        for eff_rel in sorted(web_assets.keys()):
            zf.writestr(eff_rel, web_assets[eff_rel])
    with ZipFile(web_zip_path) as zf:
        assert zf.testzip() is None

    web_total_bytes = len(web_html_bytes) + sum(len(b) for b in web_assets.values())
    manifest = {
        'version': '3.0.0-full' if full_mode else VERSION,
        'engine': 'HTML5 / Three.js WebGL 3D',
        'launchMode': 'Full Launch (IAA rewarded + midgame ads enabled)' if full_mode else 'Basic Launch (ads disabled)',
        'archive': zip_path.name,
        'districts': catalog_stats['districts'],
        'relics': catalog_stats['relics'],
        'archiveBytes': zip_path.stat().st_size,
        'uncompressedBytes': len(html_bytes),
        'webFolder': f'crazygames_build/{web_dir.name}',
        'webFolderEntryBytes': len(web_html_bytes),
        'webFolderTotalBytes': web_total_bytes,
        'webAssetCount': len(web_assets),
        'webArchive': web_zip_path.name,
        'webArchiveBytes': web_zip_path.stat().st_size,
        'fileCount': 1,
        'entrySha256': sha256(html_bytes).hexdigest(),
    }
    if not full_mode:
        (ROOT / 'submission' / 'build-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(manifest, indent=2))


if __name__ == '__main__':
    main()
