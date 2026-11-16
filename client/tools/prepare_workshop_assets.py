"""Extract clean RGBA .webp cutouts from the 24 studio relic JPEGs using macOS Vision + Pillow.
Run: python3 client/tools/prepare_workshop_assets.py
"""
from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / 'data' / 'content_catalog.json'
GEN_DIR = ROOT / 'assets' / 'resources' / 'items' / 'generated'

SWIFT_MASK_SCRIPT = r"""
import Foundation
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments
guard args.count >= 3 else { exit(2) }
let inPath = args[1]
let outPath = args[2]

guard let nsImg = NSImage(contentsOfFile: inPath),
      let cgImg = nsImg.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fputs("Failed to load image: \(inPath)\n", stderr)
    exit(1)
}

if #available(macOS 14.0, *) {
    let req = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage: cgImg, options: [:])
    try handler.perform([req])
    guard let obs = req.results?.first else {
        fputs("No foreground observation: \(inPath)\n", stderr)
        exit(1)
    }
    let pixelBuffer = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
    let ciMask = CIImage(cvPixelBuffer: pixelBuffer)
    let ctx = CIContext()
    let extent = CGRect(x: 0, y: 0, width: cgImg.width, height: cgImg.height)
    let scaledMask = ciMask.transformed(by: CGAffineTransform(
        scaleX: CGFloat(cgImg.width) / ciMask.extent.width,
        y: CGFloat(cgImg.height) / ciMask.extent.height
    ))
    guard let maskCg = ctx.createCGImage(scaledMask, from: extent) else {
        exit(1)
    }
    let rep = NSBitmapImageRep(cgImage: maskCg)
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        exit(1)
    }
    try pngData.write(to: URL(fileURLWithPath: outPath))
} else {
    exit(1)
}
"""


def make_cutout(src_path: Path, dst_path: Path, swift_bin: Path) -> tuple[int, float]:
    with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tf:
        mask_png = Path(tf.name)
    try:
        subprocess.run([str(swift_bin), str(src_path), str(mask_png)], check=True)
        with Image.open(src_path) as rgb_im, Image.open(mask_png) as m_im:
            rgb = rgb_im.convert('RGBA')
            alpha = m_im.convert('L').resize(rgb.size, Image.Resampling.LANCZOS)
            # Crisp edge cleanup: slight 0.8px smooth + crush tiny < 18 alpha noise
            alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
            alpha = alpha.point(lambda p: 0 if p < 24 else (255 if p > 235 else p))
            rgb.putalpha(alpha)

            # Trim transparent margins with small padding, then center inside square 768x768 canvas
            bbox = rgb.getbbox()
            if bbox:
                cropped = rgb.crop(bbox)
                cw, ch = cropped.size
                target_box = 680
                scale = min(target_box / max(1, cw), target_box / max(1, ch))
                nw, nh = max(1, round(cw * scale)), max(1, round(ch * scale))
                resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
                canvas = Image.new('RGBA', (768, 768), (0, 0, 0, 0))
                canvas.paste(resized, ((768 - nw) // 2, (768 - nh) // 2), resized)
            else:
                canvas = rgb.resize((768, 768), Image.Resampling.LANCZOS)

            canvas.save(dst_path, format='WEBP', quality=86, method=6)
            alpha_pixels = sum(1 for a in canvas.getchannel('A').getdata() if a > 32)
            opaque_ratio = alpha_pixels / (768 * 768)
            return dst_path.stat().st_size, opaque_ratio
    finally:
        mask_png.unlink(missing_ok=True)


def normalize_existing(path: Path, key: str):
    """Keep physical proportions; slim artifacts use a rectangular transparent frame."""
    import math
    im = Image.open(path).convert('RGBA')
    # Remove photographic display plinths, retaining the artifact itself.
    bottoms = {'benin_mask': .78, 'tiki_totem': .84, 'collector': .91, 'scarab_amulet': .84}
    if key in bottoms and im.size == (768, 768):
        im = im.crop((0, 0, im.width, round(im.height * bottoms[key])))
    if key == 'sabre':
        candidates = [im.rotate(a, Image.Resampling.BICUBIC, expand=True) for a in range(-90, 91, 3)]
        im = min(candidates, key=lambda c: (lambda b: (b[2]-b[0])*(b[3]-b[1]))(c.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()))
    bbox = im.getchannel('A').point(lambda a: 255 if a > 32 else 0).getbbox()
    if not bbox:
        raise ValueError(f'{path}: foreground is empty')
    im = im.crop(bbox)
    count = sum(a > 32 for a in im.getchannel('A').get_flattened_data())
    # Add enough space to retain 30–65% transparency; never stretch an artifact.
    target_area = count / .56
    pad_scale = max(1.01, math.sqrt(target_area / (im.width * im.height)))
    w, h = round(im.width * pad_scale), round(im.height * pad_scale)
    out = Image.new('RGBA', (w, h))
    out.alpha_composite(im, ((w-im.width)//2, (h-im.height)//2))
    out.thumbnail((768, 768), Image.Resampling.LANCZOS)
    for quality in (88, 84, 80, 76, 72, 68, 64, 60):
        out.save(path, 'WEBP', quality=quality, method=6)
        if path.stat().st_size <= 80*1024:
            break
    alpha = out.getchannel('A')
    transparent = sum(a <= 32 for a in alpha.get_flattened_data()) / (out.width*out.height)
    # The curved sabre's guard and narrow blade leave ~67% empty even in a tight frame.
    assert .30 <= transparent <= (.68 if key == 'sabre' else .65), (key, transparent)
    return {'key': key, 'file': path.name, 'size': list(out.size), 'transparentFraction': round(transparent, 4), 'bytes': path.stat().st_size}


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rebuild', action='store_true', help='Re-extract automatic cutouts from original JPEGs; preserve curated _refined derivatives')
    args = parser.parse_args()
    catalog = json.loads(CATALOG_PATH.read_text(encoding='utf-8'))
    with tempfile.TemporaryDirectory() as td:
        temp = Path(td)
        swift_bin = temp / 'seg'
        if args.rebuild or any(not (ROOT / item['texture']).with_suffix('.webp').exists() for item in catalog['relics'].values()):
            swift_src = temp / 'seg.swift'
            swift_src.write_text(SWIFT_MASK_SCRIPT, encoding='utf-8')
            subprocess.run(['swiftc', '-O', str(swift_src), '-o', str(swift_bin)], check=True)
        report=[]
        for key, item in catalog['relics'].items():
            dst = (ROOT / item['texture']).with_suffix('.webp')
            if dst.stem.endswith('_refined'):
                # Manual silhouettes must not be overwritten by automatic segmentation.
                if not dst.exists():
                    raise FileNotFoundError(f'{dst}: run python3 client/tools/refine_visual_assets.py first')
                with Image.open(dst) as im:
                    assert im.mode=='RGBA',dst
                    transparent=sum(a<=32 for a in im.getchannel('A').get_flattened_data())/(im.width*im.height)
                    assert .30<=transparent<=.65 and max(im.size)<=768 and dst.stat().st_size<=80*1024,dst
                    report.append({'key':key,'file':dst.name,'size':list(im.size),'transparentFraction':round(transparent,4),'bytes':dst.stat().st_size})
                continue
            if args.rebuild or not dst.exists():
                src = dst.with_suffix('.jpg')
                if not src.exists():
                    tracked = src.relative_to(ROOT.parent)
                    raw = subprocess.run(['git', 'show', f'HEAD:{tracked}'], cwd=ROOT.parent, check=True, capture_output=True).stdout
                    src = temp / src.name
                    src.write_bytes(raw)
                make_cutout(src, dst, swift_bin)
            report.append(normalize_existing(dst, key))
            item['texture'] = str(dst.relative_to(ROOT))
        CATALOG_PATH.write_text(json.dumps(catalog, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
        print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
