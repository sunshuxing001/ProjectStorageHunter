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
    'Taito', 'Space Invaders', 'Victrola', 'Fabergé', 'NASA '
)


def _check_i18n_obj(obj: dict, label: str):
    if not isinstance(obj, dict):
        raise ValueError(f"{label} must be an object with en/es/zh strings")
    for lang in ('en', 'es', 'zh'):
        val = obj.get(lang)
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"{label}.{lang} must be a non-empty string")
        for bad in FORBIDDEN_JARGON:
            if bad in val:
                raise ValueError(f"{label}.{lang} contains forbidden developer jargon '{bad}'")
        for ip_term in FORBIDDEN_IP_TERMS:
            if ip_term in val:
                raise ValueError(f"{label}.{lang} contains forbidden trademark/IP term '{ip_term}'")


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

def inline_local_images(text: str) -> str:
    pattern = re.compile(r'assets/resources/items/generated/([a-zA-Z0-9_.-]+\.jpg)')
    cache = {}
    def repl(match):
        filename = match.group(1)
        if filename not in cache:
            img_path = ROOT / 'assets' / 'resources' / 'items' / 'generated' / filename
            if not img_path.exists():
                raise FileNotFoundError(f"Missing generated asset: {img_path}")
            with Image.open(img_path) as im:
                im = im.convert('RGB')
                im.thumbnail((640, 640), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                im.save(buf, format='JPEG', quality=84, optimize=True)
                b64 = base64.b64encode(buf.getvalue()).decode('ascii')
            cache[filename] = f'data:image/jpeg;base64,{b64}'
        return cache[filename]
    return pattern.sub(repl, text)

def main():
    source = ROOT/'restoration_demo.html'
    catalog_path = ROOT/'data'/'content_catalog.json'
    text, catalog_stats = sync_catalog_into_source(source, catalog_path)
    text = inline_local_images(text)
    assert 'https://sdk.crazygames.com/crazygames-sdk-v3.js' in text
    assert 'showMockAdPlayer' not in text
    assert 'modal-multiplayer' not in text
    for ip_term in FORBIDDEN_IP_TERMS:
        assert ip_term not in text, f"Forbidden trademark/IP term remaining in source: {ip_term}"
    assert text.count('crazyGames.happytime()') <= 4, f"Too many happytime() calls ({text.count('crazyGames.happytime()')})"
    assert 'assets/resources/' not in text, "Un-inlined local asset path remaining!"
    html = text.encode('utf-8')
    # The entry is self-contained except for the official SDK. No Cocos engine is needed.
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
