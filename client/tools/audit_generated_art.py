"""Read-only audit of delivered PNG masters; save metrics/contact sheets, never alter artwork.

python3 client/tools/audit_generated_art.py
"""
from __future__ import annotations

import hashlib
import argparse
import io
import json
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[2]
BRIEFS = ROOT / 'docs/overhaul/generated-art'
OUT = BRIEFS / 'delivery-review'


def coverage(alpha):
    histogram = alpha.histogram()
    total = alpha.width * alpha.height
    return dict(transparentFraction=round(histogram[0] / total, 5),
                maxAlpha=alpha.getextrema()[1],
                alphaBelow33Fraction=round(sum(histogram[:33]) / total, 5),
                opaqueFraction=round(histogram[255] / total, 5),
                partialAlphaFraction=round(sum(histogram[1:255]) / total, 5),
                bbox=alpha.point(lambda a: 255 if a > 32 else 0).getbbox())


def checker(size, cell=20):
    im = Image.new('RGBA', size, (178, 164, 141, 255))
    draw = ImageDraw.Draw(im)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(214, 205, 186, 255))
    return im


def sheet(entries, name, cols, tile=(360, 390)):
    if not entries:
        return
    rows = (len(entries) + cols - 1) // cols
    canvas = Image.new('RGB', (cols * tile[0], rows * tile[1]), '#272c2d')
    font = ImageFont.truetype('/System/Library/Fonts/Avenir Next.ttc', 15)
    draw = ImageDraw.Draw(canvas)
    for index, (label, original) in enumerate(entries):
        im = original.copy().convert('RGBA')
        im.thumbnail((tile[0] - 20, tile[1] - 42), Image.Resampling.LANCZOS)
        x, y = (index % cols) * tile[0], (index // cols) * tile[1]
        board = checker((tile[0] - 12, tile[1] - 38))
        board.alpha_composite(im, ((board.width - im.width) // 2, (board.height - im.height) // 2))
        canvas.paste(board.convert('RGB'), (x + 6, y + 6))
        draw.text((x + 9, y + tile[1] - 26), label, fill='white', font=font)
    canvas.save(OUT / name, quality=94)


def main():
    global OUT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=OUT, help='Review directory; use a new directory to preserve prior reviews')
    args = parser.parse_args()
    OUT = args.out
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((BRIEFS / 'manifest.json').read_text())
    delivery_path = ROOT / 'output/imagegen/storage-hunter/delivery-report.json'
    delivery = json.loads(delivery_path.read_text())
    claimed = {item['id']: item for item in delivery['items']}
    missing, results, images, groups = [], [], {}, {}
    zip_path = ROOT / 'output/imagegen/storage-hunter-delivery.zip'
    zip_result = None
    if zip_path.is_file():
        with ZipFile(zip_path) as archive:
            bad = archive.testzip()
            zip_hashes = {info.filename: hashlib.sha256(archive.read(info)).hexdigest()
                          for info in archive.infolist() if not info.is_dir()}
        zip_result = dict(crcError=bad, entries=len(zip_hashes), mismatches=[])
    for job in manifest['jobs']:
        path = ROOT / job['rawOutput']
        if not path.is_file():
            missing.append(dict(id=job['id'], kind=job['kind'], expected=job['rawOutput'],
                                reportedStatus=claimed.get(job['id'], {}).get('status')))
            continue
        with Image.open(path) as source:
            source.load()
            im = source.copy()
            result = dict(id=job['id'], kind=job['kind'], file=job['rawOutput'],
                          size=list(im.size), expectedSize=job['rawSize'], mode=im.mode,
                          bytes=path.stat().st_size, format=source.format,
                          sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                          reportedStatus=claimed.get(job['id'], {}).get('status'),
                          hasEmbeddedColorProfile=bool(source.info.get('icc_profile') or 'srgb' in source.info),
                          metadataPass=source.format == 'PNG' and list(im.size) == job['rawSize'])
        images[job['id']] = im
        groups.setdefault(job['kind'], []).append((job['id'], im))
        if job['requiresAlpha']:
            if 'A' not in im.getbands():
                result['metadataPass'] = False
                result['alphaError'] = 'Missing alpha channel'
            else:
                result['alpha'] = coverage(im.getchannel('A'))
                # Soft light, glass and deposits can be entirely semi-transparent.
                if result['alpha']['transparentFraction'] == 0 or im.getchannel('A').getextrema()[1] == 0:
                    result['metadataPass'] = False
        atlas = job.get('atlas')
        if atlas:
            cw, ch = im.width // atlas['columns'], im.height // atlas['rows']
            frames, frame_images = [], []
            for index in range(atlas['count']):
                x, y = index % atlas['columns'] * cw, index // atlas['columns'] * ch
                frame = im.crop((x, y, x + cw, y + ch))
                frame_images.append((f'{job["id"]} frame {index + 1}', frame))
                frame_data = dict(index=index + 1, alpha=coverage(frame.getchannel('A')),
                                  sha256=hashlib.sha256(frame.tobytes()).hexdigest())
                bb = frame_data['alpha']['bbox']
                if bb:
                    frame_data['bboxCenter'] = [round((bb[0]+bb[2])/2, 2), round((bb[1]+bb[3])/2, 2)]
                frames.append(frame_data)
            result['atlasFrames'] = frames
            sheet(frame_images, job['id'].replace('.', '-') + '-frames.jpg', atlas['columns'])
            # Keep an actual atlas preview over a contrasting background for gutter/halo review.
            preview = checker(im.size, 32)
            preview.alpha_composite(im.convert('RGBA'))
            preview.convert('RGB').save(OUT / (job['id'].replace('.', '-') + '-checker.jpg'), quality=95)
        # Compression is an in-memory feasibility estimate; do not create replacement assets.
        packed = im.convert('RGBA' if job['requiresAlpha'] else 'RGB').resize(tuple(job['productionSize']), Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        packed.save(buffer, 'WEBP' if job['requiresAlpha'] else 'JPEG', quality=86, **({'method': 5} if job['requiresAlpha'] else {'optimize': True}))
        result['packedEstimate'] = dict(quality=86, bytes=len(buffer.getvalue()), budgetBytes=job['maxPackedBytes'],
                                       fitsBudget=len(buffer.getvalue()) <= job['maxPackedBytes'])
        if zip_result is not None and zip_hashes.get(job['rawOutput']) != result['sha256']:
            zip_result['mismatches'].append(job['id'])
        results.append(result)
    overlays = []
    for result in results:
        if result['kind'] != 'registered surface layer':
            continue
        clean_id = result['id'].rsplit('.', 1)[0] + '.clean'
        if clean_id not in images:
            continue
        layer, clean = images[result['id']].convert('RGBA'), images[clean_id].convert('RGBA')
        if layer.size != clean.size:
            overlays.append(dict(id=result['id'], error='Size differs from clean master'))
            continue
        ca, la = clean.getchannel('A'), layer.getchannel('A')
        cb = ca.point(lambda a: 255 if a > 32 else 0)
        lb = la.point(lambda a: 255 if a > 32 else 0)
        count = lambda mask: sum(mask.histogram()[1:])
        intersection = count(ImageChops.multiply(cb, lb))
        union = count(ImageChops.lighter(cb, lb))
        outer = count(ImageChops.subtract(lb, cb))
        overlay = dict(id=result['id'], alphaIntersectionOverUnion=round(intersection / max(1, union), 5),
                       layerAlphaOutsideCleanFraction=round(outer / max(1, count(lb)), 5),
                       cleanAreaCoveredFraction=round(intersection / max(1, count(cb)), 5))
        histogram = la.histogram(cb)
        overlay['meanAlphaOnCleanObject'] = round(sum(i * n for i, n in enumerate(histogram)) / max(1, count(cb)) / 255, 6)
        overlays.append(overlay)
        composed = Image.alpha_composite(clean, layer)
        sheet([(clean_id, clean), (result['id'], layer), ('clean + layer', composed)],
              result['id'].replace('.', '-') + '-alignment.jpg', 3, (420, 450))
    sheet(groups.get('relic cutout', []), 'relics.jpg', 6)
    sheet(groups.get('environment artwork', []), 'scenes.jpg', 3, (560, 350))
    sheet(groups.get('character portrait', []), 'characters.jpg', 3, (400, 530))
    sheet(groups.get('scene layer', []), 'setpieces.jpg', 2, (450, 650))
    for kind, name in [('tool cutout', 'tools.jpg'), ('interactive prop cutout', 'props.jpg'), ('loading emblem', 'emblem.jpg')]:
        sheet(groups.get(kind, []), name, 4)
    report = dict(status='INCOMPLETE_DELIVERY' if missing else 'FILES_COMPLETE_VISUAL_REVIEW_REQUIRED', expectedJobs=len(manifest['jobs']), delivered=len(results), missingCount=len(missing),
                  metadataPass=sum(r['metadataPass'] for r in results),
                  deliveredByKind=dict(Counter(r['kind'] for r in results)), missingByKind=dict(Counter(r['kind'] for r in missing)),
                  rawBytes=sum(r['bytes'] for r in results),
                  note='PNG master sizes are not runtime package sizes. Pixel and visual review is required beyond alpha-channel presence.',
                  zip=zip_result, missing=missing, images=results, surfaceAlignment=overlays)
    (OUT / 'audit.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    (OUT / 'MISSING_TASKS.txt').write_text('\n'.join(item['id'] for item in missing) + '\n')
    print(json.dumps({k: report[k] for k in ['expectedJobs','delivered','missingCount','metadataPass','deliveredByKind','missingByKind','zip']}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
