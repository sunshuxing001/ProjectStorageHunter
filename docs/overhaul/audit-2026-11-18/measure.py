"""Measure shipped sprite bounds and record review evidence without editing game art."""
import hashlib
import json
import shutil
import struct
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
ART = ROOT / 'client/assets/resources/items/generated'
canvas = Image.new('RGB', (1200, 840), '#535b64')
draw = ImageDraw.Draw(canvas)
records = []
for row, key in enumerate(('ochre', 'teal', 'plum', 'sand')):
    frames = []
    metrics = {}
    for kind, selected in (('idle', (4, 5)), ('walk', (0, 1, 2, 3, 4, 5, 6, 7))):
        path = ART / f'art_v3_visitor_{key}{"_walk" if kind == "walk" else ""}.webp'
        sheet = Image.open(path).convert('RGBA')
        width, height = sheet.width // 4, sheet.height // 2
        metrics[kind] = []
        for index in selected:
            x, y = (index % 4) * width, (index // 4) * height
            cell = sheet.crop((x, y, x + width, y + height))
            bounds = cell.getchannel('A').point(lambda value: 255 if value > 32 else 0).getbbox()
            visible_height = (bounds[3] - bounds[1]) * 216 / height
            metrics[kind].append({'frame': index, 'alphaBounds': bounds, 'renderedHeightPx': visible_height})
            frames.append((kind, index, cell, bounds))
    records.append({'character': key, 'renderBodyHeightPx': 216, **metrics})
    for col, (kind, index, cell, bounds) in enumerate(frames):
        # Same render scale and same visible bottom: expose idle/walk size mismatch.
        cell = cell.resize((144, 216), Image.Resampling.LANCZOS)
        left = col * 120 - 12
        floor = row * 210 + 190
        top = round(floor - bounds[3] * 216 / height)
        canvas.paste(cell, (left, top), cell)
        draw.text((col * 120 + 5, row * 210 + 4), f'{key} {kind}{index}', fill='white')
        draw.line((col * 120, floor, col * 120 + 118, floor), fill='#ffcc70')
canvas.save(OUT / 'idle-walk-comparison.webp', quality=95)
(OUT / 'sprite-height-validation.json').write_text(json.dumps(records, indent=2) + '\n')

def boxes(data, start=0, end=None):
    end = len(data) if end is None else end
    while start + 8 <= end:
        size, kind = struct.unpack_from('>I4s', data, start)
        header = 8
        if size == 1:
            size = struct.unpack_from('>Q', data, start + 8)[0]
            header = 16
        if size == 0:
            size = end - start
        if size < header or start + size > end:
            raise ValueError('Invalid MP4 box')
        yield kind, start + header, start + size
        if kind in (b'moov', b'trak', b'mdia', b'minf', b'stbl'):
            yield from boxes(data, start + header, start + size)
        start += size

media_path = ROOT / 'docs/overhaul/media-validation.json'
media = json.loads(media_path.read_text())
for item in media:
    data = (ROOT / 'client/submission' / item['file']).read_bytes()
    parsed = list(boxes(data))
    item['sha256'] = hashlib.sha256(data).hexdigest()
    item['moofCount'] = sum(kind == b'moof' for kind, _, _ in parsed)
    item['sampleCounts'] = [struct.unpack_from('>I', data, start + 8)[0]
                            for kind, start, _ in parsed if kind == b'stsz']
    assert item['moofCount'] == 0 and item['sampleCounts'] and all(item['sampleCounts'])
(OUT / 'media-validation.json').write_text(json.dumps(media, indent=2) + '\n')
shutil.copy2(ROOT / 'client/submission/build-manifest.json', OUT / 'build-manifest.json')
regression_log = Path('/tmp/museum-audit-nov18/regression.log')
if regression_log.exists():
    shutil.copy2(regression_log, OUT / 'regression.json')
print(json.dumps({'characters': len(records), 'media': media}, indent=2))
