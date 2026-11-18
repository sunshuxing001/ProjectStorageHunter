"""Create runtime derivatives from approved masters; never modify the delivered PNGs.

Run before build_crazygames.py when masters change.
"""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageCms

ROOT = Path(__file__).resolve().parents[2]
BRIEFS = ROOT / 'docs/overhaul/generated-art'
START = '/* __GENERATED_ART_START__ */'
END = '/* __GENERATED_ART_END__ */'


def main():
    srgb_profile = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
    jobs = json.loads((BRIEFS / 'manifest.json').read_text())['jobs']
    previous_path = BRIEFS / 'runtime-assets.json'
    previous = {r['id']: r for r in json.loads(previous_path.read_text())['images']} if previous_path.exists() else {}
    runtime, records, replacements = {}, [], {}
    for job in jobs:
        source, dest = ROOT / job['rawOutput'], ROOT / job['productionOutput']
        source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
        with Image.open(source) as original:
            original.load()
            assert list(original.size) == job['rawSize'], job['id']
            size = tuple(job['productionSize'])
            # Deposits are registered in normalized master coordinates. Keep the
            # entire frame, including transparent margins; never crop a layer.
            if job['kind'] == 'registered surface layer':
                size = (512, 512)
            im = original.convert('RGBA' if job['requiresAlpha'] else 'RGB')
            im = im.resize(size, Image.Resampling.LANCZOS)
            dest.parent.mkdir(parents=True, exist_ok=True)
            quality = 72 if job['kind'] == 'registered surface layer' else 78
            cached = previous.get(job['id'], {})
            current = (cached.get('sourceSha256') == source_hash and cached.get('size') == list(size) and cached.get('webpQuality',78) == quality
                       and cached.get('runtimeColorSpace') == job.get('runtimeColorSpace')
                       and dest.is_file() and hashlib.sha256(dest.read_bytes()).hexdigest() == cached.get('sha256'))
            if not current:
                if job['requiresAlpha']:
                    color_options = {'icc_profile': srgb_profile} if job.get('runtimeColorSpace') == 'sRGB' else {}
                    im.save(dest, 'WEBP', quality=quality, method=6, exact=True, **color_options)
                else:
                    im.save(dest, 'JPEG', quality=82, optimize=True)
        record = dict(id=job['id'], source=job['rawOutput'], file=job['productionOutput'],
                      sourceSha256=source_hash,
                      sha256=hashlib.sha256(dest.read_bytes()).hexdigest(),
                      size=list(size), bytes=dest.stat().st_size, webpQuality=quality,
                      includeInGameBundle=job['includeInGameBundle'])
        records.append(record)
        if job.get('runtimeColorSpace'):
            record['runtimeColorSpace'] = job['runtimeColorSpace']
        local = job['productionOutput'].removeprefix('client/')
        for old in job['replaces']:
            replacements['assets/resources/items/generated/' + old] = local
        if job['includeInGameBundle']:
            runtime[job['id']] = dict(src=local, size=list(size), atlas=job.get('atlas'))

    # All consumers, including the embedded catalog, share these same paths.
    catalog_path = ROOT / 'client/data/content_catalog.json'
    catalog_text = catalog_path.read_text()
    source_path = ROOT / 'client/restoration_demo.html'
    source_text = source_path.read_text()
    for old, new in replacements.items():
        catalog_text = catalog_text.replace(old, new)
        source_text = source_text.replace(old, new)
    catalog_path.write_text(catalog_text)
    playback = (ROOT / 'client/data/generated_art_runtime.js').read_text()
    block = START + '\nconst GENERATED_ART = ' + json.dumps(runtime, separators=(',', ':')) + ';\n' + playback + '\n' + END
    if START in source_text:
        start, end = source_text.index(START), source_text.index(END) + len(END)
        source_text = source_text[:start] + block + source_text[end:]
    else:
        # First inline script precedes all UI definitions and game initialization.
        anchor = source_text.index('<script>') + len('<script>')
        source_text = source_text[:anchor] + '\n' + block + '\n' + source_text[anchor:]
    source_path.write_text(source_text)
    total = sum(r['bytes'] for r in records if r['includeInGameBundle'])
    report = dict(masters=len(records), runtimeAssets=len(runtime), imageBytes=total,
                  note='Registration preserves the full master frame; runtime sizes are independent of master specifications.',
                  images=records)
    (BRIEFS / 'runtime-assets.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({k: v for k, v in report.items() if k != 'images'}, indent=2))


if __name__ == '__main__':
    main()
