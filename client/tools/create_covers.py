"""Create high-resolution submission covers compositing the game's photorealistic relic artwork
with a before/after restoration split effect and crisp title typography.
"""
import math
import random
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'submission'
BUILD = ROOT / 'crazygames_build'
ASSETS = ROOT / 'assets' / 'resources' / 'items' / 'generated'
FONT = '/System/Library/Fonts/Supplemental/Arial Black.ttf'


def make_split_relic_card(img_path: Path, size: int, split_ratio: float = 0.46) -> Image.Image:
    """Create a rounded relic card showing dirty/rusted patina on the left and gleaming restored relic on the right."""
    src = Image.open(img_path).convert('RGBA').resize((size, size), Image.Resampling.LANCZOS)
    if 'retro_boombox' in img_path.name:
        sd_clean = ImageDraw.Draw(src)
        sd_clean.rectangle(
            (int(size * 0.375), int(size * 0.752), int(size * 0.495), int(size * 0.776)),
            fill=(164, 167, 162, 255),
        )
    clean = ImageEnhance.Contrast(src).enhance(1.12)
    clean = ImageEnhance.Color(clean).enhance(1.15)

    # Create a weathered/rusted left side
    dirty = ImageEnhance.Color(src).enhance(0.35)
    dirty = ImageEnhance.Brightness(dirty).enhance(0.55)
    grime = Image.new('RGBA', (size, size), (68, 38, 18, 145))
    rng = random.Random(42)
    gd = ImageDraw.Draw(grime)
    for _ in range(280):
        rx = rng.randint(0, size)
        ry = rng.randint(0, size)
        rr = rng.randint(2, max(4, size // 45))
        col = rng.choice([(42, 22, 10, 190), (112, 52, 20, 175), (88, 64, 38, 165)])
        gd.ellipse((rx - rr, ry - rr, rx + rr, ry + rr), fill=col)
    dirty = Image.alpha_composite(dirty, grime)

    # Combine dirty (left) and clean (right) with diagonal split
    combined = clean.copy()
    mask = Image.new('L', (size, size), 0)
    md = ImageDraw.Draw(mask)
    split_xTop = int(size * (split_ratio + 0.06))
    split_xBot = int(size * (split_ratio - 0.06))
    md.polygon([(0, 0), (split_xTop, 0), (split_xBot, size), (0, size)], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2))
    combined.paste(dirty, (0, 0), mask)

    # Draw glowing golden restoration laser line along split
    overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.line([(split_xTop, 0), (split_xBot, size)], fill=(251, 191, 36, 235), width=max(4, size // 95))
    od.line([(split_xTop, 0), (split_xBot, size)], fill=(255, 250, 220, 255), width=max(2, size // 200))

    # Rounded corner mask & metallic gold frame
    card_mask = Image.new('L', (size, size), 0)
    cd = ImageDraw.Draw(card_mask)
    radius = int(size * 0.07)
    cd.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)

    framed = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    combined = Image.alpha_composite(combined, overlay)
    framed.paste(combined, (0, 0), card_mask)

    fd = ImageDraw.Draw(framed)
    fd.rounded_rectangle(
        (2, 2, size - 3, size - 3),
        radius=radius,
        outline=(245, 158, 11, 230),
        width=max(4, size // 90),
    )
    return framed


def draw_sparkle(draw: ImageDraw.ImageDraw, cx: int, cy: int, r: int, color='#fef08a'):
    draw.polygon(
        [
            (cx - r, cy),
            (cx - int(r * 0.2), cy - int(r * 0.2)),
            (cx, cy - r),
            (cx + int(r * 0.2), cy - int(r * 0.2)),
            (cx + r, cy),
            (cx + int(r * 0.2), cy + int(r * 0.2)),
            (cx, cy + r),
            (cx - int(r * 0.2), cy + int(r * 0.2)),
        ],
        fill=color,
    )


def make(width: int, height: int, filename: str):
    scale = 2
    w, h = width * scale, height * scale
    im = Image.new('RGBA', (w, h), (11, 15, 25, 255))

    # Rich radial warehouse spotlight background
    bg = Image.new('RGBA', (w, h), (11, 15, 25, 255))
    bpx = bg.load()
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            glow = max(0.0, 1.0 - math.hypot((x - w * 0.5) / (w * 0.65), (y - h * 0.58) / (h * 0.65)))
            r = int(11 + glow * 38)
            g = int(16 + glow * 32)
            b = int(28 + glow * 42)
            bpx[x, y] = (r, g, b, 255)
            if x + 1 < w:
                bpx[x + 1, y] = (r, g, b, 255)
            if y + 1 < h:
                bpx[x, y + 1] = (r, g, b, 255)
            if x + 1 < w and y + 1 < h:
                bpx[x + 1, y + 1] = (r, g, b, 255)
    im = bg

    portrait = height > width
    landscape = width / height > 1.5

    # Supporting side relics (Imperial Faberge Egg & Pharaoh Gold Scarab Pectoral)
    if landscape:
        side_size = int(h * 0.42)
        left_card = make_split_relic_card(ASSETS / 'faberge_imperial_egg.jpg', side_size, 0.42)
        right_card = make_split_relic_card(ASSETS / 'pharaoh_gold_scarab_pectoral_1330bc.jpg', side_size, 0.45)
        left_rot = left_card.rotate(10, expand=True, resample=Image.Resampling.BICUBIC)
        right_rot = right_card.rotate(-10, expand=True, resample=Image.Resampling.BICUBIC)
        im.alpha_composite(left_rot, (int(w * 0.08), int(h * 0.42)))
        im.alpha_composite(right_rot, (int(w * 0.92 - right_rot.width), int(h * 0.42)))

    # Hero Centerpiece Card (1415 Ming Yongle Blue-and-White Dragon Meiping Vase Before/After Restoration)
    hero_size = int(h * 0.58 if landscape else (w * 0.68 if portrait else w * 0.58))
    hero_card = make_split_relic_card(ASSETS / 'ming_blue_dragon_meiping_1415.jpg', hero_size, 0.46)
    hx = (w - hero_size) // 2
    hy = int(h * (0.36 if landscape else (0.39 if portrait else 0.37)))

    # Drop shadow under hero card
    shadow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle(
        (hx - 12, hy + 18, hx + hero_size + 12, hy + hero_size + 28),
        radius=int(hero_size * 0.08),
        fill=(0, 0, 0, 190),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    im = Image.alpha_composite(im, shadow)
    im.alpha_composite(hero_card, (hx, hy))

    d = ImageDraw.Draw(im)

    # Sparkles on the restored right half of hero card
    draw_sparkle(d, hx + int(hero_size * 0.82), hy + int(hero_size * 0.20), int(hero_size * 0.065))
    draw_sparkle(d, hx + int(hero_size * 0.68), hy + int(hero_size * 0.76), int(hero_size * 0.05))
    draw_sparkle(d, hx + int(hero_size * 0.92), hy + int(hero_size * 0.52), int(hero_size * 0.045))

    # Crisp Title Typography
    fs = int(w * (0.048 if landscape else 0.076))
    font = ImageFont.truetype(FONT, fs)
    sub_font = ImageFont.truetype(FONT, int(fs * 0.35))
    top = int(h * (0.032 if landscape else 0.045))

    for text, y_off, fill_col in [
        ('STORAGE', top, '#fef08a'),
        ('HUNTER', top + int(fs * 0.96), '#f59e0b'),
    ]:
        box = d.textbbox((0, 0), text, font=font)
        tw = box[2] - box[0]
        tx = (w - tw) // 2
        d.text((tx, y_off + 6), text, font=font, fill=(0, 0, 0, 210), stroke_width=6, stroke_fill=(0, 0, 0, 210))
        d.text((tx, y_off), text, font=font, fill=fill_col, stroke_width=3, stroke_fill='#451a03')

    label = 'CLEAN & FLIP'
    box = d.textbbox((0, 0), label, font=sub_font)
    lw = box[2] - box[0]
    lh = box[3] - box[1]
    pill_y = top + int(fs * 2.34)
    pill_pad_x = int(lw * 0.18)
    pill_pad_y = int(lh * 0.35)
    d.rounded_rectangle(
        ((w - lw) // 2 - pill_pad_x, pill_y - pill_pad_y, (w + lw) // 2 + pill_pad_x, pill_y + lh + pill_pad_y),
        radius=int(lh * 0.6),
        fill=(15, 23, 42, 230),
        outline=(245, 158, 11, 220),
        width=4,
    )
    d.text(((w - lw) // 2, pill_y - box[1]), label, font=sub_font, fill='#f8fafc')

    out_img = im.convert('RGB').resize((width, height), Image.Resampling.LANCZOS)
    OUT.mkdir(exist_ok=True)
    BUILD.mkdir(exist_ok=True)
    out_img.save(OUT / filename, quality=95)
    shutil.copy2(OUT / filename, BUILD / filename)


if __name__ == '__main__':
    targets = [
        (1920, 1080, 'cover_landscape_1920x1080.png'),
        (800, 450, 'cover_800x450.png'),
        (800, 1200, 'cover_portrait_800x1200.png'),
        (800, 800, 'cover_square_800x800.png'),
    ]
    for w, h, name in targets:
        make(w, h, name)
        print(OUT / name)

