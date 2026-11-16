# 第一批：先生成这四项

先读 HANDOFF.md。以下四项用于统一工作台、藏品、泡沫和抛光的视觉标准；不是完整任务清单。

## 076. scene.workbench · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_workbench.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_workbench.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/workbench_wood_refined.jpg` — composition reference

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: strict high-angle walnut restoration bench, broad central empty leather pad, peripheral brush, lamp and tray
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 001. relic.mechanic.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_mechanic_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mechanic_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/retro_boombox_1984_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: 1980s silver dual-cassette portable radio, two circular speakers, equalizer and slim aerials
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 111. fx.foam · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_foam.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_foam.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：gather, spread, crest, thin, pop, dissolve, dissipate, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: dense wet microbubble foam gathering, spreading and breaking into irregular transparent suds
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. gather, spread, crest, thin, pop, dissolve, dissipate, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 115. fx.polish · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_polish.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_polish.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：begin, grow, sweep, crest, pass, soften, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a restrained curved white specular glint with soft anisotropic light streaks and tiny natural glints
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. begin, grow, sweep, crest, pass, soften, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```
