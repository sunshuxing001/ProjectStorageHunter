"""Build the standalone HTML upload without editor files or submission media.
Run: python3 client/tools/build_crazygames.py
"""
import base64
import io
import json
import re
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.1.0-basic'
CATALOG_START_MARKER = '/* __CONTENT_CATALOG_START__ */'
CATALOG_END_MARKER = '/* __CONTENT_CATALOG_END__ */'
VALID_CATEGORIES = {
    'tech', 'maritime', 'militaria', 'luxury', 'space',
    'oriental', 'fineart', 'tribal', 'ancient'
}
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


def validate_content_catalog(catalog: dict) -> dict:
    if not isinstance(catalog, dict):
        raise ValueError("content_catalog.json root must be a JSON object")
    districts = catalog.get('districts')
    relics = catalog.get('relics')
    if not isinstance(districts, list) or len(districts) < 1:
        raise ValueError("content_catalog.json must define at least 1 district")
    if not isinstance(relics, dict) or len(relics) < 3:
        raise ValueError("content_catalog.json must define at least 3 relics")

    for key, r in relics.items():
        if not re.match(r'^[a-z0-9_]+$', key):
            raise ValueError(f"Invalid relic key '{key}': must be snake_case")
        assert r.get('restorationProcess','basic') in ('basic','fasteners','kintsugi','precision'), key
        cat = r.get('category')
        if cat not in VALID_CATEGORIES:
            raise ValueError(f"Relic '{key}' has unknown category '{cat}'")
        tex = r.get('texture')
        if not isinstance(tex, str) or not (ROOT / tex).exists():
            raise FileNotFoundError(f"Relic '{key}' texture not found: {tex}")
        cost = r.get('cost')
        if not isinstance(cost, (int, float)) or cost <= 0:
            raise ValueError(f"Relic '{key}' cost must be > 0")
        fake_val = r.get('fakeVal', 50)
        if not isinstance(fake_val, (int, float)) or fake_val < 0 or fake_val > cost * 0.45:
            raise ValueError(f"Relic '{key}' fakeVal ({fake_val}) exceeds economy bound (<= 45% of cost {cost})")

        for field in ('titles', 'origins', 'lores', 'lockerTags', 'lockerTitles',
                      'lockerDescs', 'clueDoors', 'clueTags', 'fakeTitle', 'fakeDesc', 'stampName'):
            _check_i18n_obj(r.get(field), f"relics.{key}.{field}")

        sp = r.get('stampPos') or {}
        if not (50 <= sp.get('x', 0) <= 400 and 50 <= sp.get('y', 0) <= 400 and 30 <= sp.get('w', 0) <= 150 and 25 <= sp.get('h', 0) <= 120):
            raise ValueError(f"Relic '{key}' stampPos out of safe 500x500 canvas bounds: {sp}")

        junk = r.get('salvageJunk') or {}
        _check_i18n_obj(junk.get('name'), f"relics.{key}.salvageJunk.name")
        _check_i18n_obj(junk.get('desc'), f"relics.{key}.salvageJunk.desc")

        safe = r.get('mysterySafe') or {}
        _check_i18n_obj(safe.get('name'), f"relics.{key}.mysterySafe.name")
        safe_img = safe.get('img')
        if not isinstance(safe_img, str) or not (ROOT / safe_img).exists():
            raise FileNotFoundError(f"Relic '{key}' mysterySafe.img not found: {safe_img}")
        loot = safe.get('loot') or {}
        _check_i18n_obj(loot.get('name'), f"relics.{key}.mysterySafe.loot.name")
        _check_i18n_obj(loot.get('desc'), f"relics.{key}.mysterySafe.loot.desc")

        secs = r.get('secondaryItems')
        if not isinstance(secs, list) or len(secs) < 2:
            raise ValueError(f"Relic '{key}' must define at least 2 secondaryItems")
        for idx, sec in enumerate(secs):
            _check_i18n_obj(sec.get('name'), f"relics.{key}.secondaryItems[{idx}].name")
            _check_i18n_obj(sec.get('desc'), f"relics.{key}.secondaryItems[{idx}].desc")

    seen_district_ids = set()
    referenced_relics = set()
    for idx, dist in enumerate(districts):
        did = dist.get('id')
        if not isinstance(did, str) or not re.match(r'^[a-z0-9_]+$', did):
            raise ValueError(f"District[{idx}] has invalid id '{did}'")
        if did in seen_district_ids:
            raise ValueError(f"Duplicate district id '{did}'")
        seen_district_ids.add(did)
        _check_i18n_obj(dist.get('badge'), f"districts[{idx}]({did}).badge")
        _check_i18n_obj(dist.get('desc'), f"districts[{idx}]({did}).desc")
        _check_i18n_obj(dist.get('wingMeta'), f"districts[{idx}]({did}).wingMeta")
        rkeys = dist.get('relicKeys')
        if not isinstance(rkeys, list) or len(rkeys) < 3:
            raise ValueError(f"District '{did}' must reference at least 3 relicKeys")
        for rk in rkeys:
            if rk not in relics:
                raise ValueError(f"District '{did}' references unknown relicKey '{rk}'")
            referenced_relics.add(rk)

    unreferenced = set(relics.keys()) - referenced_relics
    if unreferenced:
        raise ValueError(f"Orphaned relics not assigned to any district: {sorted(unreferenced)}")

    _scan_catalog_strings(catalog)

    return {
        'districts': len(districts),
        'relics': len(relics)
    }


def sync_catalog_into_source(source_path: Path, catalog_path: Path) -> tuple[str, dict]:
    catalog = json.loads(catalog_path.read_text(encoding='utf-8'))
    stats = validate_content_catalog(catalog)
    text = source_path.read_text(encoding='utf-8')
    if CATALOG_START_MARKER not in text or CATALOG_END_MARKER not in text:
        raise RuntimeError("Missing CONTENT_CATALOG markers in restoration_demo.html")
    start_idx = text.index(CATALOG_START_MARKER) + len(CATALOG_START_MARKER)
    end_idx = text.index(CATALOG_END_MARKER, start_idx)
    catalog_js = f"\n        const CONTENT_CATALOG = {json.dumps(catalog, ensure_ascii=False, indent=2)};\n        "
    updated_text = text[:start_idx] + catalog_js + text[end_idx:]
    if updated_text != text:
        source_path.write_text(updated_text, encoding='utf-8')
    return updated_text, stats

def _encode_generated_image(img_path: Path, filename: str) -> str:
    """Encode a generated .jpg, .png, or .webp asset as a data URI without unnecessary recompression."""
    if not img_path.exists():
        raise FileNotFoundError(f"Missing generated asset: {img_path}")
    raw_bytes = img_path.read_bytes()
    lower_name = filename.lower()
    if lower_name.endswith('.webp'):
        with Image.open(io.BytesIO(raw_bytes)) as im:
            # Curated atlas dimensions must retain their cell boundaries. Runtime
            # derivatives have already been sized/compressed by pack_generated_art.
            if filename.startswith('art_v3_'):
                assert im.format == 'WEBP'
                return 'data:image/webp;base64,' + base64.b64encode(raw_bytes).decode('ascii')
            needs_resize = im.width > 768 or im.height > 768
            if not needs_resize and im.format == 'WEBP':
                chosen_bytes = raw_bytes
            else:
                im_rgba = im.convert('RGBA')
                if needs_resize:
                    im_rgba.thumbnail((768, 768), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im_rgba.save(buf, format='WEBP', quality=86, method=6)
                chosen_bytes = buf.getvalue()
        b64 = base64.b64encode(chosen_bytes).decode('ascii')
        return f'data:image/webp;base64,{b64}'
    if lower_name.endswith('.png'):
        with Image.open(io.BytesIO(raw_bytes)) as im:
            needs_resize = im.width > 768 or im.height > 768
            if not needs_resize and im.format == 'PNG':
                chosen_bytes = raw_bytes
            else:
                im_rgba = im.convert('RGBA')
                if needs_resize:
                    im_rgba.thumbnail((768, 768), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im_rgba.save(buf, format='PNG', optimize=True)
                chosen_bytes = buf.getvalue()
        b64 = base64.b64encode(chosen_bytes).decode('ascii')
        return f'data:image/png;base64,{b64}'

    if filename.startswith('art_v3_'):
        return 'data:image/jpeg;base64,' + base64.b64encode(raw_bytes).decode('ascii')
    wide_scenes = {'storage_locker_interior_scene.jpg', 'workbench_wood_bg.jpg', 'workbench_wood_refined.jpg', 'appraisal_counter_bg.jpg'}
    max_box = (1280, 720) if filename in wide_scenes else (768, 768)
    with Image.open(io.BytesIO(raw_bytes)) as im:
        needs_resize = im.width > max_box[0] or im.height > max_box[1]
        is_clean_jpeg = (im.format == 'JPEG' and im.mode in ('RGB', 'L'))
        im_rgb = im.convert('RGB')
        if needs_resize:
            im_rgb.thumbnail(max_box, Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im_rgb.save(buf, format='JPEG', quality=86, optimize=True)
        reencoded_bytes = buf.getvalue()
        # Inline original bytes directly whenever resizing wasn't needed (zero generational PSNR loss or inflation).
        if not needs_resize and is_clean_jpeg and len(raw_bytes) <= max(len(reencoded_bytes) * 2, 512 * 1024):
            chosen_bytes = raw_bytes
        else:
            chosen_bytes = reencoded_bytes
    b64 = base64.b64encode(chosen_bytes).decode('ascii')
    return f'data:image/jpeg;base64,{b64}'


def _encode_audio_asset(audio_path: Path) -> str:
    """Encode an AAC .m4a audio clip directly as a data:audio/mp4 base64 URI."""
    if not audio_path.exists():
        raise FileNotFoundError(f"Missing audio asset: {audio_path}")
    raw_bytes = audio_path.read_bytes()
    if not raw_bytes:
        raise ValueError(f"Empty audio asset: {audio_path}")
    b64 = base64.b64encode(raw_bytes).decode('ascii')
    return f'data:audio/mp4;base64,{b64}'


def inline_local_assets(text: str) -> str:
    """Store each image once, resolving JS, CSS and parsed/dynamic image elements.

    A shared data table avoids repeating large base64 strings in the catalog,
    tool definitions and template literals. The observer also hydrates image
    attributes inserted by later innerHTML updates, before the next paint.
    """
    img_pattern = re.compile(r'assets/resources/items/generated/([a-zA-Z0-9_.-]+\.(?:jpg|png|webp))')
    audio_pattern = re.compile(r'assets/resources/audio/([a-zA-Z0-9_.-]+\.m4a)')
    cache = {}

    def register_img(match):
        filename = match.group(1)
        key = ('img', filename)
        if key not in cache:
            img_path = ROOT / 'assets' / 'resources' / 'items' / 'generated' / filename
            cache[key] = _encode_generated_image(img_path, filename)
        return filename

    def repl_audio(match):
        filename = match.group(1)
        key = ('audio', filename)
        if key not in cache:
            audio_path = ROOT / 'assets' / 'resources' / 'audio' / filename
            cache[key] = _encode_audio_asset(audio_path)
        return cache[key]

    filenames = list(dict.fromkeys(img_pattern.findall(text)))
    for filename in filenames:
        register_img(img_pattern.search('assets/resources/items/generated/' + filename))
    css_vars = {}
    for index, filename in enumerate(filenames):
        path = 'assets/resources/items/generated/' + filename
        escaped = re.escape(path)
        var = f'--packed-image-{index}'
        css_vars[var] = filename
        text = re.sub(r'url\([\"\']?' + escaped + r'[\"\']?\)', f'var({var})', text)
        text = re.sub(r'\bsrc=([\"\'])' + escaped + r'\1', 'data-bundled-src="' + filename + '"', text)
        text = re.sub(r'([\"\'])' + escaped + r'\1', lambda _: 'GAME_ASSETS[' + json.dumps(filename) + ']', text)
    assert not img_pattern.search(text), 'Unsupported image-reference context'
    image_table = {name: cache[('img', name)] for name in filenames}
    bootstrap = '''<script>
const GAME_ASSETS = __TABLE__;
for (const [name, file] of Object.entries(__VARS__)) {
    document.documentElement.style.setProperty(name, 'url("'+GAME_ASSETS[file]+'")');
}
function hydrateBundledImages(root) {
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    const nodes = root.matches?.('[data-bundled-src]') ? [root] : [];
    nodes.push(...root.querySelectorAll('[data-bundled-src]'));
    for (const node of nodes) {
        const src = GAME_ASSETS[node.getAttribute('data-bundled-src')];
        if (src) { node.src = src; node.removeAttribute('data-bundled-src'); }
    }
}
new MutationObserver(records => {
    for (const record of records) {
        if (record.type === 'attributes') hydrateBundledImages(record.target);
        else for (const node of record.addedNodes) hydrateBundledImages(node);
    }
}).observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['data-bundled-src']});
</script>'''.replace('__TABLE__', json.dumps(image_table, separators=(',', ':'))).replace('__VARS__', json.dumps(css_vars))
    text = text.replace('<head>', '<head>\n' + bootstrap, 1)
    text = audio_pattern.sub(repl_audio, text)
    return text


def inline_local_images(text: str) -> str:
    """Backwards-compatible alias that inlines generated images (.jpg/.png) and audio (.m4a)."""
    return inline_local_assets(text)

def main():
    source = ROOT/'restoration_demo.html'
    catalog_path = ROOT/'data'/'content_catalog.json'
    text, catalog_stats = sync_catalog_into_source(source, catalog_path)
    assert 'https://sdk.crazygames.com/crazygames-sdk-v3.js' in text
    assert 'showMockAdPlayer' not in text
    assert 'modal-multiplayer' not in text
    for ip_term in FORBIDDEN_IP_TERMS:
        assert ip_term not in text, f"Forbidden trademark/IP term remaining in source: {ip_term}"
    assert text.count('crazyGames.happytime()') <= 4, f"Too many happytime() calls ({text.count('crazyGames.happytime()')})"
    assert not EMOJI_RE.search(text), 'Native OS emoji remaining in source'
    assert re.search(r"const RELEASE_MODE\s*=\s*'basic'", text), 'Release must remain Basic'
    scripts = re.findall(r'<script[^>]+src=[\"\']([^\"\']+)', text)
    assert scripts == ['https://sdk.crazygames.com/crazygames-sdk-v3.js'], scripts
    # Inline dictionaries, including template literals, must keep en/es free of CJK.
    for lang, _, value in re.findall(r'\b(en|es)\s*:\s*([\"\'`])((?:\\.|(?!\2).)*?)\2', text, re.S):
        assert not CJK_RE.search(value), f'CJK in {lang} source text: {value[:80]}'
    text = inline_local_assets(text)
    assert 'assets/resources/' not in text, "Un-inlined local asset path remaining!"
    html = text.encode('utf-8')
    # The entry is self-contained except for the official SDK. No Cocos engine is needed.
    assert len(html) < 18 * 1024 * 1024, f"Standalone HTML exceeded 18 MB budget ({len(html)} bytes)"
    build = ROOT/'crazygames_build'
    build.mkdir(exist_ok=True)
    (build/'index.html').write_bytes(html)
    output = ROOT/f'storage_hunter_crazygames_v{VERSION}.zip'
    with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr('index.html', html)
    with ZipFile(output) as archive:
        assert archive.namelist() == ['index.html']
        assert archive.testzip() is None
        assert archive.read('index.html') == html
    manifest = {'version':VERSION,'engine':'HTML5 / Canvas 2D', 'launchMode':'Basic Launch (ads disabled)', 'archive':output.name,
                'districts': catalog_stats['districts'], 'relics': catalog_stats['relics'],
                'archiveBytes':output.stat().st_size,'uncompressedBytes':len(html),'fileCount':1,
                'entrySha256':sha256(html).hexdigest()}
    (ROOT/'submission'/'build-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest,indent=2))

if __name__ == '__main__': main()
