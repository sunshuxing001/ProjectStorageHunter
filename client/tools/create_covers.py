"""Generate CrazyGames submission covers from the unified key-art scene.

Produces 4 aspect-ratio-tailored PNG covers compliant with CrazyGames guidelines
(clean full-bleed artwork, zero outer borders, zero CTA/marketing badges, and
title lockup kept clear of safe margins and the top-left 22% x 18% label zone):
  - cover_landscape_1920x1080.png (16:9)
  - cover_800x450.png (16:9)
  - cover_portrait_800x1200.png (2:3)
  - cover_square_800x800.png (1:1)
"""
from __future__ import annotations

from pathlib import Path
from typing import Tuple

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'submission'
ASSETS = ROOT / 'assets' / 'resources' / 'items' / 'generated'
KEYART_PATH = ASSETS / 'art_v3_scene_cover.jpg'

FONT_CONDENSED_HEAVY = '/System/Library/Fonts/Avenir Next Condensed.ttc'
FONT_SANS_PATH = '/System/Library/Fonts/Avenir Next.ttc'
FONT_IMPACT_FALLBACK = '/System/Library/Fonts/Supplemental/Impact.ttf'


def _load_font(path: str, size: int, index: int = 0) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size, index=index)
    except OSError:
        return ImageFont.truetype(FONT_IMPACT_FALLBACK, size)


def _vertical_gradient(
    width: int,
    height: int,
    top_rgb: Tuple[int, int, int],
    bottom_rgb: Tuple[int, int, int],
    mid_rgb: Tuple[int, int, int] | None = None,
) -> Image.Image:
    grad = Image.new('RGBA', (1, height))
    px = grad.load()
    for y in range(height):
        t = y / max(1, height - 1)
        if mid_rgb is None:
            r = int(top_rgb[0] * (1 - t) + bottom_rgb[0] * t)
            g = int(top_rgb[1] * (1 - t) + bottom_rgb[1] * t)
            b = int(top_rgb[2] * (1 - t) + bottom_rgb[2] * t)
        elif t < 0.5:
            u = t * 2.0
            r = int(top_rgb[0] * (1 - u) + mid_rgb[0] * u)
            g = int(top_rgb[1] * (1 - u) + mid_rgb[1] * u)
            b = int(top_rgb[2] * (1 - u) + mid_rgb[2] * u)
        else:
            u = (t - 0.5) * 2.0
            r = int(mid_rgb[0] * (1 - u) + bottom_rgb[0] * u)
            g = int(mid_rgb[1] * (1 - u) + bottom_rgb[1] * u)
            b = int(mid_rgb[2] * (1 - u) + bottom_rgb[2] * u)
        px[0, y] = (r, g, b, 255)
    return grad.resize((width, height), Image.Resampling.BILINEAR)


def _make_ceiling_canvas(w: int, h: int, top_scrim_end_ratio: float) -> Image.Image:
    """Create a deep warehouse slate ceiling base matching cover_keyart_bg top (#0d1520)."""
    base = _vertical_gradient(w, h, (11, 18, 28), (13, 21, 32), mid_rgb=(13, 21, 32))
    glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = w // 2, int(h * 0.28)
    rx, ry = int(w * 0.36), int(h * 0.16)
    gd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(26, 36, 52, 55))
    glow = glow.filter(ImageFilter.GaussianBlur(max(12, w // 14)))
    base = Image.alpha_composite(base, glow)

    scrim_h = max(1, int(h * top_scrim_end_ratio))
    scrim_alpha = Image.new('L', (1, scrim_h))
    spx = scrim_alpha.load()
    for y in range(scrim_h):
        t = y / max(1, scrim_h - 1)
        spx[0, y] = int(85 * ((1.0 - t) ** 1.6))
    scrim = Image.new('RGBA', (w, scrim_h), (7, 11, 18, 255))
    scrim.putalpha(scrim_alpha.resize((w, scrim_h), Image.Resampling.BILINEAR))
    base.alpha_composite(scrim, (0, 0))
    return base


def _compose_keyart(w: int, h: int) -> Tuple[Image.Image, float]:
    """Compose aspect-appropriate key art and return (canvas_rgba, shutter_top_ratio)."""
    src = Image.open(KEYART_PATH).convert('RGBA')
    src = ImageEnhance.Contrast(src).enhance(1.06)
    src = ImageEnhance.Color(src).enhance(1.08)
    sw, sh = src.size

    aspect = w / float(h)
    if aspect > 1.35:
        # 16:9 widescreen: full scene framing with subtle dark top gradient for crisp title contrast
        canvas = src.resize((w, h), Image.Resampling.LANCZOS)
        top_band_h = int(h * 0.38)
        fade = Image.new('L', (1, top_band_h))
        fpx = fade.load()
        for y in range(top_band_h):
            t = y / max(1, top_band_h - 1)
            fpx[0, y] = int(140 * ((1.0 - t) ** 1.6))
        overlay = Image.new('RGBA', (w, top_band_h), (8, 12, 20, 255))
        overlay.putalpha(fade.resize((w, top_band_h), Image.Resampling.BILINEAR))
        canvas.alpha_composite(overlay, (0, 0))
        return canvas, 0.388

    if aspect >= 0.9:
        # 1:1 square: centers diving helmet + sparkling dragon vase + tools + boombox
        crop_box = (int(sw * 0.24), 0, int(sw * 0.92), sh)
        cropped = src.crop(crop_box)
        scaled_h = int(round(w * cropped.height / cropped.width))
        scaled = cropped.resize((w, scaled_h), Image.Resampling.LANCZOS)
        anchor_y = h - scaled_h

        # Feather strictly within the flat dark band (y < 0.105) above the horizontal beam
        feather_h = max(1, int(scaled_h * 0.10))
        alpha = Image.new('L', (1, scaled_h), 255)
        apx = alpha.load()
        for y in range(feather_h):
            t = y / max(1, feather_h - 1)
            apx[0, y] = int(255 * (t ** 1.3))
        scaled.putalpha(alpha.resize((w, scaled_h), Image.Resampling.BILINEAR))

        canvas = _make_ceiling_canvas(w, h, top_scrim_end_ratio=0.30)
        canvas.alpha_composite(scaled, (0, anchor_y))
        shutter_top = (anchor_y + 0.388 * scaled_h) / float(h)
        return canvas, shutter_top

    # 2:3 portrait: frames rolled-up bay shutter + copper helmet + dragon vase + restoration brush cleanly
    crop_box = (int(sw * 0.255), 0, int(sw * 0.678), sh)
    cropped = src.crop(crop_box)
    scaled_h = int(round(w * cropped.height / cropped.width))
    scaled = cropped.resize((w, scaled_h), Image.Resampling.LANCZOS)
    anchor_y = h - scaled_h

    # Feather strictly above the ceiling crossbeam (y_ratio < 0.105) so no beam fades out mid-air
    feather_h = max(1, int(scaled_h * 0.10))
    alpha = Image.new('L', (1, scaled_h), 255)
    apx = alpha.load()
    for y in range(feather_h):
        t = y / max(1, feather_h - 1)
        apx[0, y] = int(255 * (t ** 1.3))
    scaled.putalpha(alpha.resize((w, scaled_h), Image.Resampling.BILINEAR))

    canvas = _make_ceiling_canvas(w, h, top_scrim_end_ratio=0.34)
    canvas.alpha_composite(scaled, (0, anchor_y))
    shutter_top = (anchor_y + 0.388 * scaled_h) / float(h)
    return canvas, shutter_top


def _render_gradient_word(
    text: str,
    font: ImageFont.FreeTypeFont,
    top_rgb: Tuple[int, int, int],
    mid_rgb: Tuple[int, int, int],
    bottom_rgb: Tuple[int, int, int],
    stroke_color: Tuple[int, int, int, int],
    stroke_width: int,
    shadow_offset: int,
    shadow_blur: int,
) -> Image.Image:
    """Render crisp metallic-gradient typography with ink outline and soft shadow."""
    probe = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    pd = ImageDraw.Draw(probe)
    bx0, by0, bx1, by1 = pd.textbbox((0, 0), text, font=font, stroke_width=stroke_width)
    tw = max(1, bx1 - bx0)
    th = max(1, by1 - by0)

    pad = stroke_width + shadow_blur * 2 + shadow_offset + 12
    cw = tw + pad * 2
    ch = th + pad * 2
    tx = pad - bx0
    ty = pad - by0

    shadow = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text(
        (tx, ty + shadow_offset),
        text,
        font=font,
        fill=(6, 9, 15, 225),
        stroke_width=stroke_width + 2,
        stroke_fill=(6, 9, 15, 225),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(shadow_blur))

    outline = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    od = ImageDraw.Draw(outline)
    od.text(
        (tx, ty),
        text,
        font=font,
        fill=stroke_color,
        stroke_width=stroke_width,
        stroke_fill=stroke_color,
    )

    glyph_mask = Image.new('L', (cw, ch), 0)
    gd = ImageDraw.Draw(glyph_mask)
    gd.text((tx, ty), text, font=font, fill=255)
    fill_grad = _vertical_gradient(cw, ch, top_rgb, bottom_rgb, mid_rgb=mid_rgb)
    tight_grad = _vertical_gradient(cw, max(1, th), top_rgb, bottom_rgb, mid_rgb=mid_rgb)
    fill_grad.paste(tight_grad, (0, max(0, min(ch - th, pad))))
    fill_layer = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    fill_layer.paste(fill_grad, (0, 0), glyph_mask)

    bevel_mask = ImageChops.subtract(
        glyph_mask,
        ImageChops.offset(glyph_mask, 0, max(2, th // 22)),
    )
    bevel_layer = Image.new('RGBA', (cw, ch), (255, 255, 240, 125))
    bevel_layer.putalpha(bevel_mask.point(lambda a: int(a * 0.45)))

    composed = Image.alpha_composite(shadow, outline)
    composed = Image.alpha_composite(composed, fill_layer)
    composed = Image.alpha_composite(composed, bevel_layer)
    return composed


def _render_tracked_subtitle(
    text: str,
    font: ImageFont.FreeTypeFont,
    tracking_px: int,
    fill: Tuple[int, int, int, int],
    rule_w: int,
    rule_h: int,
) -> Image.Image:
    """Render clean tracked subtitle with tapered gold accent lines (no button/pill box)."""
    probe = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    pd = ImageDraw.Draw(probe)
    char_metrics = []
    total_chars_w = 0
    max_top = 10**6
    max_bot = -10**6
    for idx, ch in enumerate(text):
        b = pd.textbbox((0, 0), ch, font=font, stroke_width=2)
        cw = b[2] - b[0]
        adv = int(pd.textlength(ch, font=font))
        char_metrics.append((ch, b, cw, adv))
        total_chars_w += adv + (tracking_px if idx < len(text) - 1 else 0)
        max_top = min(max_top, b[1])
        max_bot = max(max_bot, b[3])

    text_h = max(1, max_bot - max_top)
    gap = max(12, rule_w // 4)
    pad = 16
    cw = total_chars_w + (rule_w + gap) * 2 + pad * 2
    ch = text_h + pad * 2

    layer = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)

    cur_x = pad + rule_w + gap
    base_y = pad - max_top
    for ch_s, _, _, adv in char_metrics:
        ld.text((cur_x, base_y + 2), ch_s, font=font, fill=(6, 9, 15, 215), stroke_width=3, stroke_fill=(6, 9, 15, 215))
        ld.text((cur_x, base_y), ch_s, font=font, fill=fill, stroke_width=2, stroke_fill=(26, 14, 4, 240))
        cur_x += adv + tracking_px

    mid_y = ch // 2
    ld.rectangle((pad, mid_y - rule_h // 2, pad + rule_w, mid_y + max(1, rule_h // 2)), fill=(251, 191, 36, 220))
    ld.rectangle((cw - pad - rule_w, mid_y - rule_h // 2, cw - pad, mid_y + max(1, rule_h // 2)), fill=(251, 191, 36, 220))
    return layer


def _trim_alpha(im: Image.Image) -> Tuple[Image.Image, Tuple[int, int, int, int]]:
    bbox = im.getbbox()
    if not bbox:
        return im, (0, 0, im.width, im.height)
    return im.crop(bbox), bbox


def _draw_title_lockup(canvas: Image.Image, shutter_top_ratio: float) -> Tuple[float, float, float, float]:
    """Composite crisp STORAGE HUNTER / CLEAN & FLIP lockup above shutter within safe bounds."""
    w, h = canvas.size
    aspect = w / float(h)

    if aspect > 1.35:
        # 16:9: top starts at 12.2% and ends cleanly above shutter (~38.8%), left >= 28% (clears 22%x18%)
        title_font_path = FONT_SANS_PATH
        f1_size = int(h * 0.090)
        f2_size = int(h * 0.106)
        f3_size = int(h * 0.030)
        top_y = int(h * 0.122)
        gap_12 = int(h * 0.008)
        gap_23 = int(h * 0.015)
        stroke1, stroke2 = max(4, h // 210), max(5, h // 180)
        rule_w = int(w * 0.038)
    elif aspect >= 0.9:
        # 1:1 square: below 18% top-left zone and cleanly above shutter (~49.4%)
        title_font_path = FONT_SANS_PATH
        f1_size = int(h * 0.096)
        f2_size = int(h * 0.112)
        f3_size = int(h * 0.031)
        top_y = int(h * 0.186)
        gap_12 = int(h * 0.010)
        gap_23 = int(h * 0.016)
        stroke1, stroke2 = max(4, h // 190), max(5, h // 160)
        rule_w = int(w * 0.052)
    else:
        # 2:3 portrait: bold upper lockup clear of top-left 22% x 18% and sitting above shutter (~46%)
        title_font_path = FONT_CONDENSED_HEAVY
        f1_size = int(w * 0.132)
        f2_size = int(w * 0.154)
        f3_size = int(w * 0.040)
        top_y = int(h * 0.188)
        gap_12 = int(h * 0.008)
        gap_23 = int(h * 0.015)
        stroke1, stroke2 = max(4, w // 170), max(5, w // 145)
        rule_w = int(w * 0.062)

    f1 = _load_font(title_font_path, f1_size, index=8)
    f2 = _load_font(title_font_path, f2_size, index=8)
    f3 = _load_font(FONT_SANS_PATH, f3_size, index=0)

    line1, _ = _trim_alpha(
        _render_gradient_word(
            'STORAGE',
            f1,
            top_rgb=(255, 253, 240),
            mid_rgb=(254, 240, 138),
            bottom_rgb=(245, 198, 72),
            stroke_color=(24, 13, 4, 255),
            stroke_width=stroke1,
            shadow_offset=max(3, f1_size // 18),
            shadow_blur=max(3, f1_size // 20),
        )
    )
    line2, _ = _trim_alpha(
        _render_gradient_word(
            'HUNTER',
            f2,
            top_rgb=(254, 240, 138),
            mid_rgb=(245, 158, 11),
            bottom_rgb=(194, 82, 10),
            stroke_color=(28, 12, 2, 255),
            stroke_width=stroke2,
            shadow_offset=max(4, f2_size // 17),
            shadow_blur=max(4, f2_size // 19),
        )
    )
    line3, _ = _trim_alpha(
        _render_tracked_subtitle(
            'CLEAN & FLIP',
            f3,
            tracking_px=max(2, f3_size // 6),
            fill=(248, 250, 252, 255),
            rule_w=rule_w,
            rule_h=max(2, f3_size // 11),
        )
    )

    total_h = line1.height + gap_12 + line2.height + gap_23 + line3.height
    shutter_px = int(h * shutter_top_ratio)
    if top_y + total_h > shutter_px - int(h * 0.018):
        top_y = max(int(h * 0.122), shutter_px - int(h * 0.018) - total_h)

    y1 = top_y
    y2 = y1 + line1.height + gap_12
    y3 = y2 + line2.height + gap_23

    x1 = (w - line1.width) // 2
    x2 = (w - line2.width) // 2
    x3 = (w - line3.width) // 2

    canvas.alpha_composite(line1, (x1, y1))
    canvas.alpha_composite(line2, (x2, y2))
    canvas.alpha_composite(line3, (x3, y3))

    min_x = min(x1, x2, x3) / float(w)
    max_x = max(x1 + line1.width, x2 + line2.width, x3 + line3.width) / float(w)
    min_y = y1 / float(h)
    max_y = (y3 + line3.height) / float(h)
    return min_x, min_y, max_x, max_y


def make(width: int, height: int, filename: str) -> Tuple[float, float, float, float]:
    """Build one submission cover at 2x supersampling and save crisp RGB PNG."""
    scale = 2
    w, h = width * scale, height * scale
    canvas, shutter_top = _compose_keyart(w, h)
    norm_bbox = _draw_title_lockup(canvas, shutter_top)

    out_img = canvas.convert('RGB').resize((width, height), Image.Resampling.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    out_path = OUT / filename
    out_img.save(out_path, format='PNG', optimize=True)
    return norm_bbox


if __name__ == '__main__':
    targets = [
        (1920, 1080, 'cover_landscape_1920x1080.png'),
        (800, 450, 'cover_800x450.png'),
        (800, 1200, 'cover_portrait_800x1200.png'),
        (800, 800, 'cover_square_800x800.png'),
    ]
    for w, h, name in targets:
        bx0, by0, bx1, by1 = make(w, h, name)
        clear_tl = (bx0 >= 0.225) or (by0 >= 0.185)
        safe = (bx0 >= 0.12) and (by0 >= 0.12) and (bx1 <= 0.88) and (by1 <= 0.88)
        print(
            f'{OUT / name} | title_bbox=({bx0:.3f},{by0:.3f},{bx1:.3f},{by1:.3f}) '
            f'safe12={safe} clear_top_left_22x18={clear_tl}'
        )
