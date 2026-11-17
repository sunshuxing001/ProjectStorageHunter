"""Inspect the six new deposit masters without modifying source or runtime art."""
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
SOURCE = ROOT / 'output/imagegen/storage-hunter-quality-pass1'
REF = OUT.parent / 'art-handoff/references'
FONT = ImageFont.truetype('/System/Library/Fonts/Avenir Next.ttc', 16)


def count(mask):
    return sum(mask.histogram()[1:])


def binary(alpha, threshold):
    return alpha.point(lambda v: 255 if v > threshold else 0)


def board(im, cell=16):
    bg = Image.new('RGBA', im.size, '#b3a58d')
    draw = ImageDraw.Draw(bg)
    for y in range(0, im.height, cell):
        for x in range(0, im.width, cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill='#dbd2c1')
    return Image.alpha_composite(bg, im).convert('RGB')


def sheet(rows, filename, tile=256):
    result = Image.new('RGB', (len(rows[0]) * (tile + 12), len(rows) * (tile + 42)), '#27211d')
    draw = ImageDraw.Draw(result)
    for y, row in enumerate(rows):
        for x, (label, image) in enumerate(row):
            preview = image.resize((tile, tile), Image.Resampling.LANCZOS)
            result.paste(board(preview), (x * (tile + 12) + 6, y * (tile + 42) + 6))
            draw.text((x * (tile + 12) + 7, y * (tile + 42) + tile + 12), label, font=FONT, fill='#fff6e7')
    result.save(OUT / filename, quality=95)


def main():
    report, isolated, comparisons = [], [], []
    zip_path = SOURCE.with_suffix('.zip')
    with ZipFile(zip_path) as archive:
        assert archive.testzip() is None
        zip_hash = {Path(n).name: hashlib.sha256(archive.read(n)).hexdigest()
                    for n in archive.namelist() if n.endswith('.png')}
    for key in ('mechanic', 'diving', 'ming_vase'):
        clean = Image.open(REF / f'relic_{key}_clean.png').convert('RGBA')
        ca = clean.getchannel('A')
        cb = binary(ca, 32)
        strict_outside = binary(ca, 0).point(lambda v: 255 - v)
        expanded = binary(ca, 0).filter(ImageFilter.MaxFilter(5))
        far_outside = expanded.point(lambda v: 255 - v)
        old_both = clean.copy()
        new_both = clean.copy()
        layers = []
        for kind in ('corrosion', 'mud'):
            name = f'relic_{key}_{kind}.png'
            path = SOURCE / name
            with Image.open(path) as original:
                original.load()
                layer = original.convert('RGBA')
                metadata = dict(size=list(original.size), mode=original.mode, format=original.format,
                                embeddedColorProfile=bool(original.info.get('icc_profile') or 'srgb' in original.info),
                                bitDepth=path.read_bytes()[24])
            assert layer.size == clean.size
            old = Image.open(REF / name).convert('RGBA')
            la = layer.getchannel('A')
            visible = binary(la, 32)
            hist = la.histogram(cb)
            mass = sum(i*n for i, n in enumerate(la.histogram()))
            outside_mass = sum(i*n for i, n in enumerate(la.histogram(strict_outside)))
            far_count = count(ImageChops.multiply(visible, far_outside))
            coverage = {str(t): round(count(ImageChops.multiply(binary(la, t), cb)) / count(cb), 6)
                        for t in (0, 32, 128, 192)}
            thumb = Image.alpha_composite(clean, layer).resize((256, 256), Image.Resampling.LANCZOS)
            clean_thumb = clean.resize((256, 256), Image.Resampling.LANCZOS)
            diff = ImageChops.difference(thumb.convert('RGB'), clean_thumb.convert('RGB'))
            mask = binary(clean_thumb.getchannel('A'), 32)
            packed = io.BytesIO()
            layer.resize((640, 640), Image.Resampling.LANCZOS).save(packed, 'WEBP', quality=78, method=6, exact=True)
            runtime = Image.open(io.BytesIO(packed.getvalue())).convert('RGBA')
            target_alpha = layer.resize((640, 640), Image.Resampling.LANCZOS).getchannel('A')
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            report.append(dict(file=name, sha256=digest, bytes=path.stat().st_size, **metadata,
                               zipMatchesDirectory=zip_hash.get(name) == digest,
                               differsFromOld=path.read_bytes() != (REF / name).read_bytes(),
                               trueTransparentFraction=round(la.histogram()[0]/(1024*1024), 6),
                               alphaBounds=la.getbbox(), cleanBounds=ca.getbbox(),
                               objectCoverageByAlphaThreshold=coverage,
                               meanAlphaOnObject=round(sum(i*n for i,n in enumerate(hist))/(255*count(cb)), 6),
                               outsideObjectVisiblePixels=count(ImageChops.multiply(visible, strict_outside)),
                               outsideObjectAlphaMassFraction=round(outside_mass/max(1,mass), 6),
                               outsideTwoPixelMarginVisiblePixels=far_count,
                               meanRgbDifferenceAt256px=round(sum(ImageStat.Stat(diff, mask).mean)/3, 3),
                               runtimeWebpEstimateBytes=len(packed.getvalue()),
                               runtimeAlphaUnchanged=ImageChops.difference(runtime.getchannel('A'), target_alpha).getbbox() is None,
                               existingRuntimeBytes=(ROOT / 'client/assets/resources/items/generated' / ('art_v3_' + name.replace('.png', '.webp'))).stat().st_size))
            isolated.append([(f'{key} / {kind}: old layer', old), (f'{key} / {kind}: new layer', layer),
                             ('clean + new layer', Image.alpha_composite(clean, layer))])
            old_both = Image.alpha_composite(old_both, old)
            new_both = Image.alpha_composite(new_both, layer)
            layers.append(layer)
        half = new_both.copy()
        half.paste(clean.crop((0, 0, 512, 1024)), (0, 0))
        comparisons.append([(f'{key}: clean', clean), ('old corrosion + mud', old_both),
                            ('new corrosion + mud', new_both), ('left cleaned / right dirty', half)])
    sheet(isolated, 'layers-and-composites.jpg')
    sheet(comparisons, 'before-after-256.jpg')
    (OUT / 'metrics.json').write_text(json.dumps({'files': report,
        'note': 'Coverage is measured within clean alpha >32, not the full canvas. Alpha-mass spill and 2px margin distinguish edge antialiasing from registration errors. WebP sizes are in-memory estimates only. Visual acceptance is recorded separately.'}, indent=2)+'\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
