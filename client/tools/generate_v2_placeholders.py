#!/usr/bin/env python3
"""Generate crisp 90-degree top-down RGBA fallback sprites for V2 3-hour pack.

Creates:
- 16 relic sprites (512x512 RGBA .webp) under client/assets/v2/placeholders/
- 4 hidden cache sub-relic sprites (256x256 RGBA .webp) under client/assets/v2/placeholders/

Every sprite has genuine transparent edges (alpha=0) and solid shaded interior
(82-86% canvas occupancy) so Act 2 pixel-alpha grime/patina scrubbing works identically
to final AI illustrations.
"""
from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / 'assets' / 'v2' / 'placeholders'

S = 512
C = S // 2


def _shade_rgba(im: Image.Image) -> Image.Image:
    """Add subtle top-left key light gradient only inside non-transparent pixels."""
    w, h = im.size
    grad = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = grad.load()
    src = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a == 0:
                continue
            # Top-left warm highlight -> bottom-right cool shadow
            nx = x / w
            ny = y / h
            lit = 1.12 - (nx * 0.14 + ny * 0.16)
            nr = max(0, min(255, int(r * lit + (1 - nx) * 8)))
            ng = max(0, min(255, int(g * lit + (1 - ny) * 5)))
            nb = max(0, min(255, int(b * lit)))
            px[x, y] = (nr, ng, nb, a)
    return grad


def _new_canvas(size: int = S) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def _save_webp(im: Image.Image, path: Path):
    shaded = _shade_rgba(im)
    shaded.save(path, format='WEBP', quality=84, method=6)


def draw_pinball_glass() -> Image.Image:
    im, d = _new_canvas()
    # Walnut beveled frame (84% height)
    d.rounded_rectangle([68, 42, 444, 470], radius=16, fill=(78, 44, 24, 255), outline=(212, 168, 86, 255), width=6)
    d.rounded_rectangle([88, 62, 424, 450], radius=8, fill=(24, 34, 52, 255), outline=(45, 62, 86, 255), width=3)
    # Retro starburst & comet art
    d.polygon([(256, 86), (288, 178), (382, 178), (306, 232), (336, 326), (256, 270), (176, 326), (206, 232), (130, 178), (224, 178)], fill=(230, 146, 48, 255), outline=(252, 214, 128, 255), width=3)
    d.ellipse([196, 172, 316, 292], fill=(38, 118, 166, 255), outline=(244, 222, 166, 255), width=4)
    # Brass corner cleats & score window
    d.rounded_rectangle([140, 354, 372, 420], radius=6, fill=(14, 18, 24, 255), outline=(212, 172, 92, 255), width=4)
    for rx in range(158, 360, 44):
        d.rectangle([rx, 368, rx + 32, 406], fill=(36, 44, 56, 255), outline=(92, 108, 124, 255), width=2)
    return im


def draw_folk_guitar() -> Image.Image:
    im, d = _new_canvas()
    # Spruce acoustic body top-down (vertical silhouette occupying ~84% height)
    d.ellipse([136, 246, 376, 466], fill=(176, 114, 56, 255), outline=(94, 52, 24, 255), width=6)
    d.ellipse([156, 174, 356, 346], fill=(182, 120, 60, 255), outline=(94, 52, 24, 255), width=5)
    d.ellipse([142, 250, 370, 460], fill=(186, 124, 62, 255))
    # Rosette & sound hole
    d.ellipse([204, 260, 308, 364], fill=(116, 68, 34, 255), outline=(232, 198, 124, 255), width=4)
    d.ellipse([216, 272, 296, 352], fill=(22, 14, 10, 255), outline=(224, 186, 112, 255), width=3)
    # Tortoiseshell pickguard
    d.chord([272, 278, 348, 384], -30, 140, fill=(122, 42, 26, 255))
    # Rosewood bridge
    d.rounded_rectangle([206, 384, 306, 408], radius=4, fill=(58, 30, 18, 255), outline=(210, 186, 146, 255), width=2)
    # Neck & headstock
    d.rectangle([238, 66, 274, 272], fill=(64, 36, 20, 255), outline=(120, 78, 44, 255), width=2)
    d.rounded_rectangle([228, 38, 284, 86], radius=6, fill=(78, 42, 22, 255), outline=(196, 158, 86, 255), width=3)
    for y in range(92, 264, 18):
        d.line([239, y, 273, y], fill=(198, 188, 168, 255), width=2)
    for x in range(243, 271, 5):
        d.line([x, 54, x, 396], fill=(214, 206, 184, 255), width=1)
    for ty in (48, 62, 76):
        d.ellipse([214, ty - 4, 226, ty + 4], fill=(216, 180, 96, 255))
        d.ellipse([286, ty - 4, 298, ty + 4], fill=(216, 180, 96, 255))
    return im


def draw_ship_chronometer() -> Image.Image:
    im, d = _new_canvas()
    # Brass-bound square mahogany gimbal box top-down
    d.rounded_rectangle([58, 58, 454, 454], radius=16, fill=(92, 48, 24, 255), outline=(212, 168, 82, 255), width=6)
    for corner in [(68, 68), (420, 68), (68, 420), (420, 420)]:
        d.rectangle([corner[0], corner[1], corner[0] + 24, corner[1] + 24], fill=(212, 174, 92, 255))
    d.rounded_rectangle([84, 84, 428, 428], radius=10, fill=(36, 22, 14, 255))
    # Gimbal ring & brass bezel
    d.ellipse([104, 104, 408, 408], fill=(176, 138, 62, 255), outline=(244, 212, 128, 255), width=5)
    d.ellipse([126, 126, 386, 386], fill=(214, 172, 86, 255), outline=(124, 88, 32, 255), width=4)
    # Cream porcelain dial
    d.ellipse([142, 142, 370, 370], fill=(242, 232, 208, 255), outline=(88, 66, 38, 255), width=3)
    for ang_deg in range(0, 360, 30):
        a = math.radians(ang_deg)
        d.line([256 + math.cos(a) * 94, 256 + math.sin(a) * 94, 256 + math.cos(a) * 108, 256 + math.sin(a) * 108], fill=(32, 26, 22, 255), width=4)
    # Power reserve sub-dial & seconds sub-dial
    d.ellipse([226, 172, 286, 232], fill=(232, 220, 194, 255), outline=(64, 54, 44, 255), width=2)
    d.ellipse([226, 286, 286, 346], fill=(232, 220, 194, 255), outline=(64, 54, 44, 255), width=2)
    # Blued steel spade hands
    d.line([256, 256, 206, 204], fill=(24, 52, 108, 255), width=7)
    d.line([256, 256, 328, 226], fill=(24, 52, 108, 255), width=5)
    d.ellipse([248, 248, 264, 264], fill=(184, 142, 58, 255))
    return im


def draw_whaler_scrimshaw() -> Image.Image:
    im, d = _new_canvas()
    # Curved carved cream boxwood maritime arc top-down on brass cradle ends
    pts = [(70, 320), (118, 256), (190, 202), (284, 166), (382, 152), (452, 164),
           (438, 210), (376, 236), (294, 268), (212, 314), (144, 362), (96, 382)]
    d.polygon(pts, fill=(234, 220, 186, 255), outline=(146, 118, 76, 255), width=4)
    # Carved sepia rigging lines (three-masted ship silhouette engraving, zero text)
    d.polygon([(224, 276), (324, 252), (308, 280), (236, 294)], fill=(54, 40, 28, 255))
    for mx in (248, 276, 304):
        d.line([mx, 270, mx - 8, 206], fill=(48, 36, 24, 255), width=3)
        d.polygon([(mx - 6, 212), (mx + 14, 226), (mx - 4, 246)], fill=(192, 174, 142, 255), outline=(58, 44, 30, 255), width=2)
    # Carved border geometric notches at thick base
    for offset in range(0, 48, 12):
        d.line([104 + offset, 300 - offset // 2, 126 + offset, 344 - offset // 2], fill=(64, 48, 32, 255), width=2)
    return im


def draw_royal_chess_clock() -> Image.Image:
    im, d = _new_canvas()
    # 1885 Victorian Grandmaster twin-dial brass & burled walnut tournament chess clock flat top-down
    d.rounded_rectangle([54, 118, 458, 404], radius=18, fill=(104, 58, 28, 255), outline=(62, 32, 14, 255), width=6)
    d.rounded_rectangle([72, 136, 440, 386], radius=12, fill=(128, 72, 34, 255), outline=(214, 174, 82, 255), width=3)
    # Top brass seesaw toggle bar & dual push buttons
    d.polygon([(126, 94), (386, 108), (386, 126), (126, 112)], fill=(214, 174, 72, 255), outline=(108, 76, 22, 255), width=3)
    d.rounded_rectangle([144, 76, 192, 110], radius=6, fill=(228, 190, 88, 255), outline=(98, 70, 20, 255), width=3)
    d.rounded_rectangle([320, 86, 368, 120], radius=6, fill=(228, 190, 88, 255), outline=(98, 70, 20, 255), width=3)
    # Twin cream enamel mechanical clock faces with brass bezels & blued-steel hands
    for cx in (164, 348):
        d.ellipse([cx - 72, 190, cx + 72, 334], fill=(214, 174, 72, 255), outline=(112, 82, 24, 255), width=4)
        d.ellipse([cx - 58, 204, cx + 58, 320], fill=(242, 232, 208, 255), outline=(74, 62, 46, 255), width=2)
        d.line([cx, 262, cx - 22, 224], fill=(28, 52, 104, 255), width=5)
        d.line([cx, 262, cx + 34, 268], fill=(28, 52, 104, 255), width=4)
        d.ellipse([cx - 7, 255, cx + 7, 269], fill=(184, 138, 48, 255))
    return im


def draw_cipher_rotor() -> Image.Image:
    im, d = _new_canvas()
    # Field olive steel case open top-down
    d.rounded_rectangle([62, 68, 450, 444], radius=16, fill=(58, 66, 54, 255), outline=(112, 124, 104, 255), width=5)
    d.rounded_rectangle([84, 90, 428, 422], radius=10, fill=(32, 34, 30, 255))
    # 3 Brass rotor wheels in top bay
    for rx in (138, 232, 326):
        d.rounded_rectangle([rx, 108, rx + 52, 194], radius=6, fill=(192, 154, 74, 255), outline=(238, 204, 122, 255), width=3)
        for ry in range(118, 188, 14):
            d.line([rx + 4, ry, rx + 48, ry], fill=(96, 72, 28, 255), width=3)
    # Unlit dark glass lamp grid (power OFF)
    for row in range(2):
        for col in range(8):
            cx = 114 + col * 40
            cy = 228 + row * 38
            d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(22, 26, 24, 255), outline=(136, 122, 86, 255), width=2)
    # Mechanical typewriter round key array
    for row in range(3):
        for col in range(8):
            cx = 114 + col * 40 + (row % 2) * 10
            cy = 314 + row * 34
            d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(44, 42, 40, 255), outline=(186, 178, 156, 255), width=3)
    return im


def draw_celadon_incense() -> Image.Image:
    im, d = _new_canvas()
    # Jade-green celadon tripod bowl + carved pierced lotus finial lid seen top-down
    # Three cabriole legs peeking cleanly from round body
    for deg in (30, 150, 270):
        a = math.radians(deg)
        lx, ly = 256 + math.cos(a) * 168, 256 + math.sin(a) * 168
        d.ellipse([lx - 34, ly - 34, lx + 34, ly + 34], fill=(122, 166, 142, 255), outline=(66, 98, 82, 255), width=4)
    # Two sculpted dragon ear handles left/right
    d.rounded_rectangle([42, 212, 118, 300], radius=18, fill=(138, 184, 158, 255), outline=(72, 108, 88, 255), width=4)
    d.rounded_rectangle([394, 212, 470, 300], radius=18, fill=(138, 184, 158, 255), outline=(72, 108, 88, 255), width=4)
    # Main glazed round censer body
    d.ellipse([86, 86, 426, 426], fill=(144, 192, 166, 255), outline=(74, 112, 92, 255), width=6)
    d.ellipse([118, 118, 394, 394], fill=(156, 206, 180, 255), outline=(102, 144, 120, 255), width=3)
    # Pierced petal pattern
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        px, py = 256 + math.cos(a) * 84, 256 + math.sin(a) * 84
        d.ellipse([px - 16, py - 16, px + 16, py + 16], fill=(64, 92, 78, 255), outline=(206, 234, 218, 255), width=2)
    # Central coiled dragon finial knob
    d.ellipse([212, 212, 300, 300], fill=(176, 222, 196, 255), outline=(82, 120, 98, 255), width=4)
    d.ellipse([236, 236, 276, 276], fill=(214, 240, 224, 255))
    return im


def draw_lacquer_screen() -> Image.Image:
    im, d = _new_canvas()
    # 4-panel folding cinnabar lacquer screen laid open top-down
    panels = [(48, 88, 146, 424), (154, 72, 252, 408), (260, 88, 358, 424), (366, 72, 464, 408)]
    for idx, (x0, y0, x1, y1) in enumerate(panels):
        d.rounded_rectangle([x0, y0, x1, y1], radius=4, fill=(42, 24, 18, 255), outline=(212, 170, 82, 255), width=4)
        d.rectangle([x0 + 8, y0 + 10, x1 - 8, y1 - 10], fill=(128, 32, 24, 255), outline=(228, 190, 108, 255), width=2)
        # Mother-of-pearl mountain & crane motif arcs
        midx = (x0 + x1) // 2
        d.polygon([(x0 + 14, y1 - 36), (midx + (idx % 2) * 8, y0 + 130), (x1 - 14, y1 - 36)], fill=(62, 44, 32, 255), outline=(232, 212, 146, 255), width=2)
        d.ellipse([midx - 14, y0 + 56 + idx * 14, midx + 14, y0 + 84 + idx * 14], fill=(238, 232, 214, 255), outline=(218, 182, 92, 255), width=2)
    return im


def draw_cremona_violin() -> Image.Image:
    im, d = _new_canvas()
    # Golden-amber flamed maple violin laid flat top-down (86% height)
    d.ellipse([138, 260, 374, 462], fill=(168, 86, 28, 255), outline=(88, 38, 12, 255), width=5)
    d.ellipse([156, 178, 356, 330], fill=(172, 88, 30, 255), outline=(88, 38, 12, 255), width=5)
    d.ellipse([144, 264, 368, 456], fill=(184, 96, 32, 255))
    d.rectangle([190, 248, 322, 310], fill=(184, 96, 32, 255))
    # Characteristic f-holes
    d.line([210, 286, 198, 362], fill=(28, 14, 8, 255), width=6)
    d.line([302, 286, 314, 362], fill=(28, 14, 8, 255), width=6)
    # Ebony fingerboard, tailpiece & carved scroll
    d.polygon([(244, 118), (268, 118), (274, 318), (238, 318)], fill=(26, 22, 20, 255), outline=(72, 64, 58, 255), width=2)
    d.polygon([(242, 356), (270, 356), (264, 436), (248, 436)], fill=(28, 24, 22, 255))
    d.ellipse([236, 44, 276, 86], fill=(166, 84, 26, 255), outline=(82, 36, 12, 255), width=4)
    d.rectangle([244, 78, 268, 124], fill=(142, 72, 24, 255))
    # Maple bridge & strings
    d.rectangle([232, 326, 280, 336], fill=(224, 190, 134, 255))
    for sx in (246, 252, 260, 266):
        d.line([sx, 86, sx, 432], fill=(226, 218, 200, 255), width=1)
    # Ebony chinrest
    d.ellipse([172, 386, 246, 450], fill=(24, 20, 18, 255), outline=(64, 54, 48, 255), width=2)
    return im


def draw_artdeco_tiara() -> Image.Image:
    im, d = _new_canvas()
    # Filled stepped Art Deco platinum crest lattice + thick diadem band
    d.pieslice([68, 124, 444, 456], 185, 355, fill=(196, 208, 220, 255), outline=(128, 142, 158, 255), width=4)
    d.arc([68, 124, 444, 456], 184, 356, fill=(224, 232, 240, 255), width=44)
    # Pierced fan cutout ovals for authentic jewel lattice texture without starving interior alpha
    for ang_deg in range(-64, 65, 32):
        a = math.radians(ang_deg - 90)
        cx, cy = 256 + math.cos(a) * 114, 290 + math.sin(a) * 114
        d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(38, 48, 64, 255), outline=(232, 240, 248, 255), width=3)
    # Stepped Art Deco platinum rays & sapphire/pearl drops
    for i, ang_deg in enumerate(range(-70, 75, 14)):
        a = math.radians(ang_deg - 90)
        h_len = 136 - abs(ang_deg) * 1.15
        x0, y0 = 256 + math.cos(a) * 95, 318 + math.sin(a) * 95
        x1, y1 = 256 + math.cos(a) * (110 + h_len), 318 + math.sin(a) * (110 + h_len)
        d.line([x0, y0, x1, y1], fill=(228, 236, 244, 255), width=14)
        col = (44, 108, 214, 255) if i % 2 == 0 else (238, 246, 255, 255)
        d.ellipse([x1 - 13, y1 - 13, x1 + 13, y1 + 13], fill=col, outline=(160, 174, 188, 255), width=3)
    # Center emerald-cut sapphire crest
    d.polygon([(256, 86), (294, 134), (256, 182), (218, 134)], fill=(36, 98, 218, 255), outline=(236, 244, 255, 255), width=5)
    return im


def draw_inca_sun_disk() -> Image.Image:
    im, d = _new_canvas()
    # Hammered pure gold ceremonial sun disk top-down
    # Outer solar rays (24 alternating straight and wavy triangles)
    for idx in range(20):
        a = math.radians(idx * 18)
        a_l = math.radians(idx * 18 - 6)
        a_r = math.radians(idx * 18 + 6)
        r_tip = 216 if idx % 2 == 0 else 196
        d.polygon([
            (256 + math.cos(a_l) * 154, 256 + math.sin(a_l) * 154),
            (256 + math.cos(a) * r_tip, 256 + math.sin(a) * r_tip),
            (256 + math.cos(a_r) * 154, 256 + math.sin(a_r) * 154),
        ], fill=(228, 176, 54, 255), outline=(146, 98, 18, 255), width=3)
    d.ellipse([96, 96, 416, 416], fill=(238, 186, 58, 255), outline=(142, 94, 18, 255), width=5)
    d.ellipse([126, 126, 386, 386], fill=(214, 158, 42, 255), outline=(252, 218, 114, 255), width=4)
    # Turquoise border studs
    for idx in range(12):
        a = math.radians(idx * 30)
        tx, ty = 256 + math.cos(a) * 142, 256 + math.sin(a) * 142
        d.ellipse([tx - 10, ty - 10, tx + 10, ty + 10], fill=(42, 186, 178, 255), outline=(112, 74, 16, 255), width=2)
    # Embossed solar face mask
    d.ellipse([186, 182, 326, 330], fill=(244, 198, 72, 255), outline=(146, 98, 20, 255), width=4)
    d.ellipse([212, 228, 238, 248], fill=(44, 182, 174, 255))
    d.ellipse([274, 228, 300, 248], fill=(44, 182, 174, 255))
    d.polygon([(256, 244), (242, 282), (270, 282)], fill=(198, 144, 34, 255))
    d.rectangle([226, 294, 286, 306], fill=(118, 74, 14, 255))
    return im


def draw_persian_astrolabe() -> Image.Image:
    im, d = _new_canvas()
    # Ornate pierced brass astrolabe laid flat top-down (86% height including suspension throne)
    # Suspension shackle & carved kursi throne at top
    d.ellipse([232, 36, 280, 84], fill=(0, 0, 0, 0), outline=(228, 184, 82, 255), width=8)
    d.polygon([(204, 122), (256, 72), (308, 122)], fill=(214, 170, 68, 255), outline=(128, 90, 24, 255), width=4)
    # Outer mater rim
    d.ellipse([84, 114, 428, 458], fill=(208, 164, 66, 255), outline=(116, 82, 24, 255), width=6)
    d.ellipse([112, 142, 400, 430], fill=(164, 126, 48, 255), outline=(244, 210, 116, 255), width=3)
    # Celestial climate altitude arcs
    for r in (48, 86, 118):
        d.ellipse([256 - r, 286 - r, 256 + r, 286 + r], outline=(94, 68, 22, 255), width=2)
    # Pierced brass rete ecliptic ring & diagonal alidade pointer
    d.ellipse([166, 162, 346, 342], outline=(238, 198, 96, 255), width=10)
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        d.line([256, 286, 256 + math.cos(a) * 136, 286 + math.sin(a) * 136], fill=(236, 196, 94, 255), width=5)
    d.polygon([(126, 206), (144, 192), (386, 366), (368, 380)], fill=(244, 208, 108, 255), outline=(104, 72, 18, 255), width=3)
    d.ellipse([240, 270, 272, 302], fill=(176, 46, 42, 255), outline=(248, 214, 118, 255), width=3)
    return im


def draw_alchemist_codex() -> Image.Image:
    im, d = _new_canvas()
    # Open illuminated vellum manuscript laid flat top-down (86% width)
    d.rounded_rectangle([44, 76, 468, 436], radius=12, fill=(78, 42, 22, 255), outline=(214, 174, 86, 255), width=6)
    # Twin parchment pages
    d.rectangle([62, 94, 252, 418], fill=(232, 216, 178, 255), outline=(146, 116, 74, 255), width=3)
    d.rectangle([260, 94, 450, 418], fill=(236, 220, 184, 255), outline=(146, 116, 74, 255), width=3)
    d.rectangle([248, 86, 264, 426], fill=(56, 30, 16, 255))
    # Left page gold-leaf astrolabe / celestial geometry diagram
    d.ellipse([96, 134, 218, 256], fill=(42, 62, 112, 255), outline=(218, 174, 64, 255), width=5)
    d.polygon([(157, 146), (206, 232), (108, 232)], fill=(218, 174, 64, 255), outline=(182, 54, 42, 255), width=3)
    for ly in range(282, 396, 16):
        d.line([86, ly, 226, ly], fill=(104, 82, 56, 255), width=3)
    # Right page botanical/celestial diagram & illuminated rubric bars
    d.ellipse([296, 142, 414, 260], fill=(158, 44, 36, 255), outline=(224, 182, 74, 255), width=5)
    d.ellipse([322, 168, 388, 234], fill=(224, 182, 74, 255))
    for ly in range(282, 396, 16):
        d.line([286, ly, 426, ly], fill=(104, 82, 56, 255), width=3)
    # Brass corner clasps
    for cy in (146, 350):
        d.rectangle([450, cy, 476, cy + 24], fill=(216, 176, 86, 255))
    return im


def draw_lunar_seismometer() -> Image.Image:
    im, d = _new_canvas()
    # Gold Kapton-foil cylindrical aerospace base top-down with folded solar arrays (86% width)
    # Left & right folded solar paddles
    d.rounded_rectangle([40, 212, 164, 300], radius=6, fill=(24, 48, 96, 255), outline=(212, 182, 92, 255), width=4)
    d.rounded_rectangle([348, 212, 472, 300], radius=6, fill=(24, 48, 96, 255), outline=(212, 182, 92, 255), width=4)
    for gx in range(58, 158, 26):
        d.line([gx, 216, gx, 296], fill=(166, 198, 236, 255), width=2)
    for gx in range(366, 466, 26):
        d.line([gx, 216, gx, 296], fill=(166, 198, 236, 255), width=2)
    # Central gold thermal foil collar & machined titanium housing
    d.ellipse([116, 116, 396, 396], fill=(218, 168, 46, 255), outline=(146, 102, 22, 255), width=5)
    d.ellipse([142, 142, 370, 370], fill=(176, 184, 194, 255), outline=(86, 94, 104, 255), width=4)
    # Dark unlit sensor aperture & folded titanium dish ribs (power OFF)
    d.ellipse([184, 184, 328, 328], fill=(34, 38, 44, 255), outline=(212, 176, 84, 255), width=4)
    d.line([256, 192, 256, 320], fill=(142, 150, 160, 255), width=4)
    d.line([192, 256, 320, 256], fill=(142, 150, 160, 255), width=4)
    d.ellipse([232, 232, 280, 280], fill=(196, 152, 54, 255))
    return im


def draw_magnetic_core_plane() -> Image.Image:
    im, d = _new_canvas()
    # Vintage anodized aluminum + phenolic core memory frame laid flat top-down (86%)
    d.rounded_rectangle([54, 54, 458, 458], radius=12, fill=(146, 114, 72, 255), outline=(212, 182, 108, 255), width=5)
    d.rounded_rectangle([78, 78, 434, 434], radius=6, fill=(48, 36, 28, 255), outline=(188, 156, 88, 255), width=3)
    # 16x16 woven copper wire grid & ferrite bead array
    for p in range(110, 410, 20):
        d.line([104, p, 408, p], fill=(196, 128, 66, 255), width=2)
        d.line([p, 104, p, 408], fill=(196, 128, 66, 255), width=2)
    for y in range(110, 410, 20):
        for x in range(110, 410, 20):
            d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(26, 26, 30, 255))
    # Gold perimeter solder turret pins
    for px in range(74, 444, 18):
        d.ellipse([px - 4, 62, px + 4, 70], fill=(228, 190, 84, 255))
        d.ellipse([px - 4, 442, px + 4, 450], fill=(228, 190, 84, 255))
    return im


def draw_quantum_cryo_stage() -> Image.Image:
    im, d = _new_canvas()
    # 24k gold-plated multi-tier cryogenic chandelier top plate seen strictly 90-deg overhead (86%)
    d.ellipse([54, 54, 458, 458], fill=(212, 166, 54, 255), outline=(138, 98, 24, 255), width=6)
    d.ellipse([90, 90, 422, 422], fill=(186, 142, 44, 255), outline=(248, 214, 118, 255), width=4)
    # Coaxial gold resonator cutouts & curved microwave feedlines (unlit)
    for deg in range(0, 360, 30):
        a = math.radians(deg)
        hx, hy = 256 + math.cos(a) * 158, 256 + math.sin(a) * 158
        d.ellipse([hx - 14, hy - 14, hx + 14, hy + 14], fill=(42, 34, 22, 255), outline=(244, 208, 108, 255), width=3)
        d.arc([168, 168, 344, 344], deg, deg + 24, fill=(238, 196, 86, 255), width=5)
    d.ellipse([172, 172, 340, 340], fill=(42, 48, 56, 255), outline=(228, 186, 78, 255), width=5)
    # Dark unlit central sapphire qubit die holder
    d.rounded_rectangle([210, 210, 302, 302], radius=8, fill=(22, 26, 32, 255), outline=(218, 178, 76, 255), width=4)
    d.rectangle([232, 232, 280, 280], fill=(46, 56, 70, 255))
    return im


def draw_buried_proto_cart() -> Image.Image:
    im, d = _new_canvas()
    # Gold anodized 1982 game ROM cartridge laid flat top-down (84%)
    d.rounded_rectangle([88, 44, 424, 468], radius=14, fill=(214, 168, 52, 255), outline=(126, 88, 22, 255), width=6)
    for ry in range(72, 134, 14):
        d.line([104, ry, 408, ry], fill=(154, 114, 34, 255), width=5)
    # Recessed blank silver foil label + bottom bare gold PCB connector edge
    d.rounded_rectangle([120, 154, 392, 394], radius=10, fill=(38, 42, 48, 255), outline=(242, 208, 108, 255), width=4)
    d.polygon([(256, 186), (344, 274), (256, 362), (168, 274)], fill=(226, 178, 56, 255), outline=(252, 228, 142, 255), width=4)
    d.rectangle([124, 412, 388, 456], fill=(32, 86, 52, 255))
    for px in range(136, 382, 14):
        d.rectangle([px, 416, px + 8, 454], fill=(236, 194, 72, 255))
    return im


def draw_sunken_watch_0220() -> Image.Image:
    im, d = _new_canvas()
    # 1912 water-stained solid gold hunter pocket watch top-down
    d.ellipse([226, 34, 286, 88], fill=(0, 0, 0, 0), outline=(218, 174, 62, 255), width=10)
    d.rectangle([238, 72, 274, 108], fill=(208, 162, 54, 255))
    d.ellipse([84, 96, 428, 440], fill=(216, 170, 56, 255), outline=(118, 84, 24, 255), width=6)
    d.ellipse([112, 124, 400, 412], fill=(234, 224, 196, 255), outline=(142, 112, 54, 255), width=4)
    # Teal verdigris tide line stain at bottom-right half of porcelain dial
    d.chord([114, 126, 398, 410], 15, 165, fill=(134, 168, 152, 255))
    for deg in range(0, 360, 30):
        a = math.radians(deg)
        d.line([256 + math.cos(a) * 110, 268 + math.sin(a) * 110, 256 + math.cos(a) * 130, 268 + math.sin(a) * 130], fill=(42, 34, 26, 255), width=4)
    # Stopped hands pointing exactly 02:20
    d.line([256, 268, 314, 232], fill=(24, 42, 86, 255), width=8)
    d.line([256, 268, 336, 314], fill=(24, 42, 86, 255), width=5)
    d.ellipse([246, 258, 266, 278], fill=(198, 150, 46, 255))
    return im


def draw_trick_padlock_puzzle() -> Image.Image:
    im, d = _new_canvas()
    # Heavy 1914 engraved brass challenge padlock with concentric dial plates top-down
    d.ellipse([146, 54, 366, 258], fill=(0, 0, 0, 0), outline=(196, 152, 58, 255), width=36)
    d.ellipse([146, 54, 366, 258], fill=(0, 0, 0, 0), outline=(104, 72, 22, 255), width=4)
    d.rounded_rectangle([108, 176, 404, 456], radius=34, fill=(214, 170, 66, 255), outline=(106, 74, 22, 255), width=6)
    d.rounded_rectangle([134, 202, 378, 430], radius=22, fill=(184, 142, 52, 255), outline=(238, 202, 102, 255), width=4)
    # Twin rotary secret dial wheels & keyhole cover escutcheon
    d.ellipse([186, 248, 326, 388], fill=(228, 186, 78, 255), outline=(96, 66, 18, 255), width=5)
    d.ellipse([226, 288, 286, 348], fill=(42, 34, 24, 255), outline=(238, 202, 102, 255), width=3)
    for rx, ry in [(154, 224), (358, 224), (154, 408), (358, 408)]:
        d.ellipse([rx - 10, ry - 10, rx + 10, ry + 10], fill=(144, 104, 34, 255))
    return im


def draw_nine_dragon_cup() -> Image.Image:
    im, d = _new_canvas()
    # Imperial white-and-cobalt porcelain wide bowl top-down with coiled relief dragon center column
    d.ellipse([66, 66, 446, 446], fill=(238, 240, 236, 255), outline=(42, 74, 146, 255), width=8)
    d.ellipse([96, 96, 416, 416], fill=(224, 232, 238, 255), outline=(56, 92, 168, 255), width=4)
    # 8 radial wave petals
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        wx, wy = 256 + math.cos(a) * 114, 256 + math.sin(a) * 114
        d.ellipse([wx - 28, wy - 28, wx + 28, wy + 28], fill=(54, 88, 166, 255), outline=(232, 238, 244, 255), width=3)
    # Central jade-and-gold siphon core post
    d.ellipse([206, 206, 306, 306], fill=(116, 174, 142, 255), outline=(218, 174, 62, 255), width=6)
    d.ellipse([238, 238, 274, 274], fill=(22, 32, 44, 255), outline=(234, 198, 92, 255), width=3)
    return im


def draw_lumiere_cinema_cam() -> Image.Image:
    im, d = _new_canvas()
    # 1896 Walnut & polished brass pioneer hand-cranked cinematograph projector top-down
    # Twin upper brass film reels side-by-side
    for cx in (186, 314):
        d.ellipse([cx - 56, 68, cx + 56, 180], fill=(212, 168, 66, 255), outline=(108, 76, 22, 255), width=5)
        d.ellipse([cx - 26, 98, cx + 26, 150], fill=(54, 34, 20, 255), outline=(236, 198, 96, 255), width=3)
    # Main French walnut projector housing box
    d.rounded_rectangle([104, 156, 388, 404], radius=14, fill=(104, 58, 28, 255), outline=(218, 178, 82, 255), width=6)
    d.rounded_rectangle([126, 178, 366, 382], radius=8, fill=(128, 74, 36, 255), outline=(74, 40, 18, 255), width=3)
    # Front protruding brass projection lens barrel & crank handle
    d.rounded_rectangle([382, 232, 466, 328], radius=10, fill=(214, 172, 68, 255), outline=(96, 68, 20, 255), width=5)
    d.ellipse([434, 246, 464, 314], fill=(34, 48, 68, 255), outline=(238, 204, 112, 255), width=3)
    d.rounded_rectangle([54, 238, 106, 322], radius=8, fill=(186, 146, 54, 255), outline=(88, 62, 18, 255), width=4)
    return im


def draw_amber_dino_tail() -> Image.Image:
    im, d = _new_canvas()
    # Polished honey-red fossil amber cabochon laid flat top-down (86%)
    d.ellipse([76, 48, 436, 464], fill=(214, 118, 28, 255), outline=(128, 56, 12, 255), width=6)
    d.ellipse([104, 78, 408, 434], fill=(234, 146, 42, 255))
    # Preserved delicate feathered quill plume amber inclusions inside
    pts = [(160, 384), (196, 316), (232, 254), (266, 202), (306, 154), (350, 114)]
    d.line(pts, fill=(84, 38, 16, 255), width=10)
    for px, py in pts:
        d.line([px, py, px - 42, py - 24], fill=(122, 58, 22, 255), width=3)
        d.line([px, py, px + 36, py - 32], fill=(122, 58, 22, 255), width=3)
    d.ellipse([142, 134, 174, 166], fill=(252, 212, 126, 255))
    return im


def draw_antikythera_orrery() -> Image.Image:
    im, d = _new_canvas()
    # Irregular verdigris-patinated Aegean shipwreck bronze geared astronomical frame
    pts = [(94, 76), (392, 62), (446, 184), (416, 428), (156, 452), (70, 326)]
    d.polygon(pts, fill=(68, 118, 102, 255), outline=(38, 66, 56, 255), width=6)
    # Overlapping ancient bronze toothed wheels
    for cx, cy, rad, col in [(248, 248, 128, (148, 122, 64, 255)), (178, 176, 68, (112, 152, 124, 255)), (322, 322, 74, (164, 136, 72, 255))]:
        for deg in range(0, 360, 20):
            a = math.radians(deg)
            tx, ty = cx + math.cos(a) * (rad + 8), cy + math.sin(a) * (rad + 8)
            d.ellipse([tx - 8, ty - 8, tx + 8, ty + 8], fill=col)
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=col, outline=(48, 66, 54, 255), width=4)
        d.ellipse([cx - rad // 2, cy - rad // 2, cx + rad // 2, cy + rad // 2], fill=(56, 94, 80, 255))
    return im


def draw_cyber_glove_proto() -> Image.Image:
    im, d = _new_canvas()
    # Matte black nylon & graphite retro VR haptic glove top-down (86%)
    d.rounded_rectangle([140, 224, 372, 464], radius=24, fill=(44, 48, 56, 255), outline=(126, 134, 146, 255), width=4)
    # 5 spread gloved fingers + wrist buckle housing
    fingers = [
        (102, 256, 148, 354),
        (146, 92, 186, 248),
        (202, 54, 244, 238),
        (262, 66, 304, 240),
        (320, 114, 362, 254),
    ]
    for fx0, fy0, fx1, fy1 in fingers:
        d.rounded_rectangle([fx0, fy0, fx1, fy1], radius=18, fill=(52, 56, 66, 255), outline=(168, 176, 186, 255), width=3)
        d.line([(fx0 + fx1) // 2, fy0 + 18, (fx0 + fx1) // 2, fy1 - 6], fill=(54, 168, 214, 255), width=5)
    # Back-of-hand dorsal PCB junction (unlit LEDs)
    d.rounded_rectangle([176, 260, 336, 392], radius=10, fill=(32, 86, 62, 255), outline=(212, 178, 76, 255), width=4)
    d.rectangle([206, 294, 306, 364], fill=(28, 32, 38, 255))
    return im


def draw_illusionist_chest() -> Image.Image:
    im, d = _new_canvas()
    # 1888 Stage Magician purple-velvet & ebony trick coffret open top-down
    d.rounded_rectangle([54, 58, 458, 454], radius=14, fill=(46, 36, 32, 255), outline=(212, 170, 82, 255), width=6)
    d.rounded_rectangle([74, 78, 438, 434], radius=8, fill=(88, 36, 122, 255), outline=(218, 176, 86, 255), width=3)
    # Fitted magic props: brass coin cylinders, linked silver stage rings, ebony/brass wand, prism crystal cups
    d.rounded_rectangle([96, 100, 176, 408], radius=10, fill=(208, 164, 62, 255), outline=(104, 72, 20, 255), width=4)
    d.ellipse([204, 106, 306, 208], fill=(206, 214, 224, 255), outline=(104, 112, 124, 255), width=5)
    d.ellipse([224, 168, 326, 270], fill=(0, 0, 0, 0), outline=(228, 232, 240, 255), width=8)
    d.rounded_rectangle([208, 312, 316, 406], radius=8, fill=(214, 170, 68, 255), outline=(92, 64, 18, 255), width=3)
    for vy in (116, 212, 308):
        d.rounded_rectangle([336, vy, 412, vy + 72], radius=12, fill=(142, 204, 218, 255), outline=(224, 184, 92, 255), width=3)
    return im


def draw_submini_brass_camera() -> Image.Image:
    im, d = _new_canvas()
    # 1958 Clockwork matchbox brass subminiature pocket camera + metallic dual-spool film cassette
    d.rounded_rectangle([58, 126, 454, 274], radius=16, fill=(208, 166, 68, 255), outline=(104, 72, 20, 255), width=5)
    d.rectangle([82, 146, 430, 254], fill=(42, 38, 36, 255), outline=(232, 196, 102, 255), width=3)
    # Recessed precision multi-coated optical lens turret (unlit power OFF)
    d.ellipse([196, 142, 316, 262], fill=(216, 176, 74, 255), outline=(96, 68, 20, 255), width=4)
    d.ellipse([222, 168, 290, 236], fill=(20, 26, 36, 255), outline=(188, 196, 206, 255), width=3)
    # Twin-spool brushed-steel film magazine beneath
    d.rounded_rectangle([108, 286, 404, 404], radius=16, fill=(166, 174, 182, 255), outline=(74, 80, 88, 255), width=4)
    d.ellipse([142, 314, 204, 376], fill=(38, 42, 48, 255), outline=(218, 178, 78, 255), width=3)
    d.ellipse([308, 314, 370, 376], fill=(38, 42, 48, 255), outline=(218, 178, 78, 255), width=3)
    return im


def draw_automaton_bird() -> Image.Image:
    im, d = _new_canvas()
    # 1785 Geneva gold-and-royal-blue guilloche enamel open snuffbox with tiny jeweled songbird popped flat
    d.rounded_rectangle([62, 108, 450, 412], radius=24, fill=(216, 172, 62, 255), outline=(124, 86, 24, 255), width=6)
    d.rounded_rectangle([84, 130, 428, 390], radius=16, fill=(32, 68, 146, 255), outline=(244, 212, 114, 255), width=4)
    # Open oval grille pierced plate + iridescent jeweled mechanical songbird in center
    d.ellipse([146, 160, 366, 360], fill=(224, 180, 68, 255), outline=(138, 96, 26, 255), width=4)
    d.ellipse([166, 180, 346, 340], fill=(28, 24, 22, 255), outline=(244, 212, 114, 255), width=3)
    d.ellipse([212, 216, 304, 304], fill=(44, 176, 148, 255), outline=(232, 198, 94, 255), width=3)  # Bird plumage body
    d.polygon([(296, 232), (336, 244), (296, 260)], fill=(236, 192, 64, 255))  # Gold beak
    return im


def draw_emerald_mariner_compass() -> Image.Image:
    im, d = _new_canvas()
    # 1715 Sunken Galleon gold sunburst & emerald cabochon compass laid flat top-down
    d.ellipse([66, 66, 446, 446], fill=(212, 168, 60, 255), outline=(104, 72, 20, 255), width=6)
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        tx, ty = 256 + math.cos(a) * 188, 256 + math.sin(a) * 188
        d.ellipse([tx - 20, ty - 20, tx + 20, ty + 20], fill=(28, 152, 102, 255), outline=(238, 198, 86, 255), width=4)
    # Deep malachite bowl & 8-point mother-of-pearl star rose
    d.ellipse([106, 106, 406, 406], fill=(18, 66, 52, 255), outline=(228, 188, 84, 255), width=5)
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        r = 128 if deg % 90 == 0 else 86
        d.polygon([
            (256 + math.cos(a - 0.18) * 28, 256 + math.sin(a - 0.18) * 28),
            (256 + math.cos(a) * r, 256 + math.sin(a) * r),
            (256 + math.cos(a + 0.18) * 28, 256 + math.sin(a + 0.18) * 28),
        ], fill=(232, 208, 134, 255), outline=(112, 82, 26, 255), width=2)
    d.ellipse([230, 230, 282, 282], fill=(24, 168, 112, 255), outline=(248, 214, 118, 255), width=4)
    return im


def draw_rosewood_puzzle_sphere() -> Image.Image:
    im, d = _new_canvas()
    # 1850 Rosewood & inlaid gold wire celestial zodiac puzzle sphere top-down
    d.ellipse([66, 66, 446, 446], fill=(92, 38, 28, 255), outline=(218, 174, 72, 255), width=6)
    d.ellipse([96, 96, 416, 416], fill=(116, 48, 36, 255), outline=(232, 190, 86, 255), width=3)
    # Exposed shifted dovetail seam revealing golden planetary gears inside
    d.line([86, 256, 426, 256], fill=(28, 16, 12, 255), width=12)
    d.line([256, 86, 256, 426], fill=(28, 16, 12, 255), width=12)
    d.ellipse([166, 166, 346, 346], fill=(214, 170, 62, 255), outline=(92, 62, 18, 255), width=5)
    d.ellipse([206, 206, 306, 306], fill=(32, 64, 136, 255), outline=(246, 214, 112, 255), width=4)
    return im


def draw_jeweled_kaleidoscope() -> Image.Image:
    im, d = _new_canvas()
    # 1872 Victorian engraved brass & stained-glass prism kaleidoscope barrel on twin rests
    d.rounded_rectangle([118, 114, 176, 398], radius=10, fill=(112, 62, 28, 255), outline=(216, 176, 76, 255), width=4)
    d.rounded_rectangle([326, 114, 384, 398], radius=10, fill=(112, 62, 28, 255), outline=(216, 176, 76, 255), width=4)
    # Main heavy brass cylindrical barrel & walnut sleeve
    d.rounded_rectangle([62, 160, 446, 352], radius=22, fill=(212, 170, 66, 255), outline=(104, 72, 20, 255), width=5)
    d.rounded_rectangle([108, 172, 326, 340], radius=10, fill=(118, 54, 32, 255), outline=(236, 198, 96, 255), width=3)
    # Twin stained-glass jewel chamber wheels & brass collar rings
    d.ellipse([322, 164, 446, 348], fill=(224, 182, 74, 255), outline=(98, 68, 20, 255), width=4)
    for cx, cy, col in [(384, 212, (196, 46, 56, 255)), (354, 268, (34, 152, 108, 255)), (412, 272, (42, 92, 186, 255))]:
        d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=col, outline=(244, 212, 112, 255), width=3)
    return im


def draw_meteorite_star_medallion() -> Image.Image:
    im, d = _new_canvas()
    # Ancient royal hammered 24k gold pectoral framing silvery Widmanstatten meteorite iron disk
    d.ellipse([216, 42, 296, 112], fill=(0, 0, 0, 0), outline=(228, 184, 72, 255), width=12)
    d.ellipse([76, 84, 436, 444], fill=(224, 176, 52, 255), outline=(118, 82, 18, 255), width=6)
    d.ellipse([118, 126, 394, 402], fill=(166, 176, 188, 255), outline=(244, 208, 98, 255), width=5)
    # Crystalline Widmanstatten iron lattice hatches
    for offset in range(-80, 96, 24):
        d.line([164, 264 + offset, 348, 264 - offset], fill=(224, 232, 242, 255), width=2)
    # 8-point gold sun-star filigree + central lapis cabochon
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        d.line([256, 264, 256 + math.cos(a) * 130, 264 + math.sin(a) * 130], fill=(236, 190, 62, 255), width=6)
    d.ellipse([214, 222, 298, 306], fill=(34, 74, 168, 255), outline=(246, 212, 108, 255), width=5)
    return im


def draw_lunar_dust_canister() -> Image.Image:
    im, d = _new_canvas()
    # Heavy machined stainless/titanium Apollo-era Apollo-free vacuum lunar core sample canister top-down
    d.ellipse([66, 66, 446, 446], fill=(176, 184, 194, 255), outline=(74, 82, 92, 255), width=6)
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        bx, by = 256 + math.cos(a) * 164, 256 + math.sin(a) * 164
        d.ellipse([bx - 16, by - 16, bx + 16, by + 16], fill=(224, 194, 96, 255), outline=(74, 82, 92, 255), width=3)
    # Transparent sapphire view-port showing dark charcoal lunar dust & basalt stones inside
    d.ellipse([128, 128, 384, 384], fill=(42, 46, 52, 255), outline=(212, 176, 76, 255), width=6)
    for rx, ry, rr in [(216, 224, 22), (284, 268, 28), (242, 304, 18)]:
        d.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill=(98, 102, 108, 255), outline=(146, 152, 160, 255), width=2)
    return im


def draw_mirror_codex_leaf() -> Image.Image:
    im, d = _new_canvas()
    # Dual aged ochre Renaissance vellum notebook spread top-down with flying wing gear sketch
    d.rounded_rectangle([46, 84, 466, 428], radius=10, fill=(214, 184, 134, 255), outline=(108, 76, 42, 255), width=5)
    d.line([256, 86, 256, 426], fill=(128, 92, 54, 255), width=6)
    # Left folio mechanical wing rib sketch in iron-gall sepia ink
    d.polygon([(82, 330), (146, 144), (232, 212)], fill=(0, 0, 0, 0), outline=(92, 58, 34, 255), width=4)
    for lx in (110, 140, 172):
        d.line([146, 144, lx, 310], fill=(92, 58, 34, 255), width=2)
    # Right folio vitruvian geometric gear & unreadable sepia notes
    d.ellipse([292, 132, 426, 266], fill=(0, 0, 0, 0), outline=(92, 58, 34, 255), width=4)
    d.rectangle([310, 150, 408, 248], outline=(92, 58, 34, 255), width=3)
    for ly in range(294, 396, 16):
        d.line([284, ly, 434, ly], fill=(104, 68, 42, 255), width=3)
    return im


def draw_peacock_clock_egg() -> Image.Image:
    im, d = _new_canvas()
    # Translucent sky-crystal & sculpted 24k gold peacock plumage ovoid lying horizontally top-down
    d.ellipse([66, 114, 446, 398], fill=(186, 224, 236, 255), outline=(218, 172, 58, 255), width=8)
    d.ellipse([96, 138, 416, 374], fill=(142, 198, 218, 255), outline=(244, 208, 108, 255), width=3)
    # Sculpted golden peacock tail rays + emerald/ruby eyespots
    for deg in range(-70, 75, 22):
        a = math.radians(deg)
        x1, y1 = 236 + math.cos(a) * 140, 256 + math.sin(a) * 96
        d.line([204, 256, x1, y1], fill=(228, 180, 56, 255), width=7)
        d.ellipse([x1 - 14, y1 - 14, x1 + 14, y1 + 14], fill=(24, 152, 102, 255), outline=(238, 198, 86, 255), width=3)
    d.ellipse([136, 224, 214, 288], fill=(232, 184, 58, 255), outline=(126, 88, 22, 255), width=4)
    return im


def draw_mars_stereo_cam() -> Image.Image:
    im, d = _new_canvas()
    # Aerospace white-ceramic & brushed titanium twin-eye planetary lander mast camera head top-down
    d.rounded_rectangle([54, 126, 458, 356], radius=24, fill=(214, 218, 224, 255), outline=(86, 94, 106, 255), width=6)
    d.rectangle([208, 350, 304, 454], fill=(154, 162, 172, 255), outline=(72, 78, 88, 255), width=5)
    # Twin dark sapphire optical camera barrels (unlit power OFF) + gold Kapton collar accents
    for cx in (148, 364):
        d.ellipse([cx - 64, 176, cx + 64, 304], fill=(146, 154, 164, 255), outline=(216, 174, 58, 255), width=6)
        d.ellipse([cx - 40, 200, cx + 40, 280], fill=(20, 24, 32, 255), outline=(74, 88, 114, 255), width=4)
    d.rounded_rectangle([224, 190, 288, 290], radius=6, fill=(44, 48, 56, 255), outline=(216, 174, 58, 255), width=3)
    return im


def draw_platonic_orrery() -> Image.Image:
    im, d = _new_canvas()
    # Nested solid 24k gold celestial zodiac rings & faceted crystal polyhedron core top-down
    for rad, col in [(204, (218, 172, 54, 255)), (164, (176, 134, 38, 255)), (124, (234, 190, 68, 255))]:
        d.ellipse([256 - rad, 256 - rad, 256 + rad, 256 + rad], fill=col, outline=(104, 72, 18, 255), width=5)
    # Inner sapphire celestial background & golden icosahedron/cube prism core
    d.ellipse([154, 154, 358, 358], fill=(22, 42, 92, 255), outline=(248, 214, 108, 255), width=4)
    pts = [(256, 158), (344, 210), (344, 302), (256, 354), (168, 302), (168, 210)]
    d.polygon(pts, fill=(238, 194, 68, 255), outline=(118, 82, 20, 255), width=4)
    d.polygon([(256, 158), (344, 302), (168, 302)], fill=(252, 218, 112, 255), outline=(126, 88, 22, 255), width=3)
    return im


def draw_cache_prop(kind: str) -> Image.Image:
    im, d = _new_canvas(256)
    if kind == 'cipher_ledger':
        d.rounded_rectangle([40, 28, 216, 228], radius=8, fill=(96, 52, 28, 255), outline=(214, 174, 86, 255), width=4)
        d.rectangle([54, 42, 202, 214], fill=(228, 210, 172, 255))
        for y in range(62, 198, 18):
            d.line([70, y, 186, y], fill=(92, 72, 48, 255), width=3)
        d.ellipse([150, 154, 192, 196], fill=(166, 36, 32, 255), outline=(228, 182, 82, 255), width=2)
    elif kind == 'bullion_coin':
        d.ellipse([36, 36, 220, 220], fill=(232, 184, 56, 255), outline=(146, 102, 20, 255), width=5)
        d.ellipse([54, 54, 202, 202], fill=(214, 162, 44, 255), outline=(252, 222, 120, 255), width=3)
        d.polygon([(128, 74), (168, 114), (150, 174), (106, 174), (88, 114)], fill=(246, 204, 84, 255), outline=(136, 94, 18, 255), width=3)
    elif kind == 'microfilm_capsule':
        d.rounded_rectangle([32, 86, 224, 170], radius=36, fill=(182, 190, 198, 255), outline=(92, 98, 108, 255), width=4)
        d.rectangle([92, 86, 164, 170], fill=(134, 142, 152, 255), outline=(222, 228, 234, 255), width=3)
        d.ellipse([190, 106, 214, 150], fill=(212, 168, 66, 255))
    elif kind == 'meteor_shard':
        # Faceted emerald-gold olivine iron pallasite meteorite slice top-down
        d.polygon([(52, 82), (162, 34), (222, 118), (192, 218), (74, 212), (34, 148)], fill=(124, 132, 144, 255), outline=(218, 184, 92, 255), width=4)
        for ox, oy, orr in [(106, 102, 18), (162, 124, 20), (124, 168, 22), (82, 148, 14)]:
            d.ellipse([ox - orr, oy - orr, ox + orr, oy + orr], fill=(142, 196, 62, 255), outline=(72, 104, 28, 255), width=2)
    elif kind == 'silk_cipher_scroll':
        # Palm-sized vintage mulberry silk cipher sheet & carnelian brass collar
        d.rounded_rectangle([36, 46, 220, 210], radius=6, fill=(234, 224, 196, 255), outline=(156, 128, 84, 255), width=4)
        for y in range(72, 194, 18):
            d.line([54, y, 200, y], fill=(74, 92, 126, 255), width=3)
        d.ellipse([162, 152, 204, 194], fill=(166, 42, 38, 255))
    else:  # wax_signet
        d.ellipse([66, 30, 190, 154], fill=(224, 178, 66, 255), outline=(138, 98, 24, 255), width=4)
        d.ellipse([84, 48, 172, 136], fill=(142, 46, 38, 255))
        d.ellipse([86, 134, 170, 222], fill=(168, 36, 32, 255), outline=(224, 178, 66, 255), width=4)
    return im


RELIC_DRAWERS = {
    'pinball_glass': draw_pinball_glass,
    'folk_guitar': draw_folk_guitar,
    'ship_chronometer': draw_ship_chronometer,
    'whaler_scrimshaw': draw_whaler_scrimshaw,
    'royal_chess_clock': draw_royal_chess_clock,
    'cipher_rotor': draw_cipher_rotor,
    'celadon_incense': draw_celadon_incense,
    'lacquer_screen': draw_lacquer_screen,
    'cremona_violin': draw_cremona_violin,
    'artdeco_tiara': draw_artdeco_tiara,
    'inca_sun_disk': draw_inca_sun_disk,
    'persian_astrolabe': draw_persian_astrolabe,
    'alchemist_codex': draw_alchemist_codex,
    'lunar_seismometer': draw_lunar_seismometer,
    'magnetic_core_plane': draw_magnetic_core_plane,
    'quantum_cryo_stage': draw_quantum_cryo_stage,
    # 20 Hook & Chapter 8-9 Relics
    'buried_proto_cart': draw_buried_proto_cart,
    'sunken_watch_0220': draw_sunken_watch_0220,
    'trick_padlock_puzzle': draw_trick_padlock_puzzle,
    'nine_dragon_cup': draw_nine_dragon_cup,
    'lumiere_cinema_cam': draw_lumiere_cinema_cam,
    'amber_dino_tail': draw_amber_dino_tail,
    'antikythera_orrery': draw_antikythera_orrery,
    'cyber_glove_proto': draw_cyber_glove_proto,
    'illusionist_chest': draw_illusionist_chest,
    'submini_brass_camera': draw_submini_brass_camera,
    'automaton_bird': draw_automaton_bird,
    'emerald_mariner_compass': draw_emerald_mariner_compass,
    'rosewood_puzzle_sphere': draw_rosewood_puzzle_sphere,
    'jeweled_kaleidoscope': draw_jeweled_kaleidoscope,
    'meteorite_star_medallion': draw_meteorite_star_medallion,
    'lunar_dust_canister': draw_lunar_dust_canister,
    'mirror_codex_leaf': draw_mirror_codex_leaf,
    'peacock_clock_egg': draw_peacock_clock_egg,
    'mars_stereo_cam': draw_mars_stereo_cam,
    'platonic_orrery': draw_platonic_orrery,
}


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for key, fn in RELIC_DRAWERS.items():
        im = fn()
        _save_webp(im, OUT_DIR / f'fallback_relic_{key}.webp')
    caches = ('cipher_ledger', 'bullion_coin', 'microfilm_capsule', 'wax_signet', 'meteor_shard', 'silk_cipher_scroll')
    for cache_id in caches:
        im = draw_cache_prop(cache_id)
        _save_webp(im, OUT_DIR / f'fallback_cache_{cache_id}.webp')
    print(f'Generated {len(RELIC_DRAWERS)} relic + {len(caches)} cache RGBA fallback sprites in {OUT_DIR}')


if __name__ == '__main__':
    main()
