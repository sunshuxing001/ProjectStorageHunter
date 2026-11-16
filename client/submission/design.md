# Storage Hunter: Clean & Flip — Submission Cover Design

## Visual Concept

The submission covers unite both pillars of *Storage Hunter: Clean & Flip* in a single key-art scene (`client/assets/resources/items/generated/cover_keyart_bg.jpg`): an open corrugated-steel storage bay bathed in warm workshop tungsten light, anchored by a heavy oak restoration workbench displaying iconic and starter relics mid-restoration—a riveted copper diving helmet, a half-cleaned blue-and-white porcelain dragon vase sparkling under the lamps, and a brushed-silver 1984 dual-cassette boombox beside a wire brush, sponge, and buffing cloth.

## Palette & Lighting

- **Atmosphere & Rafters:** Deep slate warehouse ceiling (`#0b121c` to `#0d1520`) creates quiet, high-contrast negative space above the shutter so the title reads clearly even at small grid-thumbnail sizes.
- **Warm Workshop Accent:** Golden tungsten pendant light, tarnished copper, porcelain cobalt, and brushed steel draw focus directly to the restoration bench in the lower half of the frame.

## Typography & Safe Margins

- **Title Lockup:** Two-tone metallic vertical gradient (`STORAGE` in warm cream-to-gold `#fffdf0 -> #f5c648`, `HUNTER` in molten amber-gold `#fef08a -> #c2520a`) with dark ink outlines (`Avenir Next Heavy` on `16:9`/`1:1`, `Avenir Next Condensed Heavy` on `2:3`), paired with tracked uppercase `CLEAN & FLIP` flanked by tapered gold hairline rules.
- **CrazyGames Storefront Compliance:** Zero outer borders, zero CTA or promotional copy (`Play Now`, etc.), zero store badges or third-party trademarks, and no pill/button framing around the subtitle. All text sits cleanly inside `>= 12%` perimeter safe margins and keeps the top-left `22% x 18%` CrazyGames label zone completely clear across every format.

## Aspect Ratio Compositions (`client/tools/create_covers.py`)

- `cover_landscape_1920x1080.png` & `cover_800x450.png` (`16:9`): Full widescreen warehouse bay showing the entire workbench, dual pendant lamps, side shelving, and centered title lockup cleanly above the rolled-up shutter coil.
- `cover_square_800x800.png` (`1:1`): Tighter horizontal framing (`0.24–0.92` width) keeping the diving helmet, sparkling dragon vase, cleaning tools, and silver boombox intact below the centered title.
- `cover_portrait_800x1200.png` (`2:3`): Vertical framing (`0.255–0.678` width) spotlighting the open bay shutter, diving helmet, dragon vase, and restoration brush with seamless dark ceiling extension above for mobile and portrait carousels.
