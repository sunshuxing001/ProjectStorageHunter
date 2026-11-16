# 全部图片生成 Prompt

先读 HANDOFF.md。每段英文 prompt 可以独立复制；生成前按“参考图”挂载图片，不要只复制路径文字。

尺寸格式为宽 × 高。原图为 PNG；游戏压缩规格仅供后续接入，原图不要按其 KB 上限压缩。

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

## 002. relic.mechanic.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_mechanic_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mechanic_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.mechanic.clean`

参考图：

- `output/imagegen/storage-hunter/relic_mechanic_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on 1980s silver dual-cassette portable radio, two circular speakers, equalizer and slim aerials
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 003. relic.mechanic.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_mechanic_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mechanic_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.mechanic.clean`

参考图：

- `output/imagegen/storage-hunter/relic_mechanic_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on 1980s silver dual-cassette portable radio, two circular speakers, equalizer and slim aerials
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 004. relic.mansion.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_mansion_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mansion_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/antique_pocket_watch_1888.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: Victorian gold pocket watch, ivory dial, unlettered fine tick marks, winding crown and bow
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 005. relic.mansion.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_mansion_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mansion_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.mansion.clean`

参考图：

- `output/imagegen/storage-hunter/relic_mansion_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on Victorian gold pocket watch, ivory dial, unlettered fine tick marks, winding crown and bow
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 006. relic.mansion.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_mansion_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_mansion_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.mansion.clean`

参考图：

- `output/imagegen/storage-hunter/relic_mansion_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on Victorian gold pocket watch, ivory dial, unlettered fine tick marks, winding crown and bow
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 007. relic.collector.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_collector_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_collector_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/crusader_helmet_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: medieval steel great helm with riveted brass cross reinforcement and authentic vent holes
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 008. relic.collector.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_collector_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_collector_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.collector.clean`

参考图：

- `output/imagegen/storage-hunter/relic_collector_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on medieval steel great helm with riveted brass cross reinforcement and authentic vent holes
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 009. relic.collector.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_collector_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_collector_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.collector.clean`

参考图：

- `output/imagegen/storage-hunter/relic_collector_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on medieval steel great helm with riveted brass cross reinforcement and authentic vent holes
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 010. relic.gramophone.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_gramophone_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_gramophone_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/victrola_gramophone.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: early twentieth-century gramophone, large brass horn, dark polished wooden cabinet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 011. relic.gramophone.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_gramophone_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_gramophone_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.gramophone.clean`

参考图：

- `output/imagegen/storage-hunter/relic_gramophone_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on early twentieth-century gramophone, large brass horn, dark polished wooden cabinet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 012. relic.gramophone.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_gramophone_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_gramophone_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.gramophone.clean`

参考图：

- `output/imagegen/storage-hunter/relic_gramophone_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on early twentieth-century gramophone, large brass horn, dark polished wooden cabinet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 013. relic.leica.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_leica_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_leica_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/leica_m3_camera.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: 1950s silver and black leather mechanical rangefinder camera with a glass lens
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 014. relic.leica.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_leica_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_leica_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.leica.clean`

参考图：

- `output/imagegen/storage-hunter/relic_leica_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on 1950s silver and black leather mechanical rangefinder camera with a glass lens
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 015. relic.leica.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_leica_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_leica_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.leica.clean`

参考图：

- `output/imagegen/storage-hunter/relic_leica_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on 1950s silver and black leather mechanical rangefinder camera with a glass lens
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 016. relic.diving.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_diving_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_diving_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/mark_v_diving_helmet.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: early twentieth-century copper deep-sea diving helmet, round glass ports and brass fittings
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 017. relic.diving.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_diving_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_diving_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.diving.clean`

参考图：

- `output/imagegen/storage-hunter/relic_diving_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on early twentieth-century copper deep-sea diving helmet, round glass ports and brass fittings
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 018. relic.diving.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_diving_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_diving_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.diving.clean`

参考图：

- `output/imagegen/storage-hunter/relic_diving_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on early twentieth-century copper deep-sea diving helmet, round glass ports and brass fittings
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 019. relic.faberge.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_faberge_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_faberge_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/faberge_imperial_egg.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: original imperial-style cobalt enamel jeweled egg, gold filigree, elegant integrated feet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 020. relic.faberge.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_faberge_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_faberge_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.faberge.clean`

参考图：

- `output/imagegen/storage-hunter/relic_faberge_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on original imperial-style cobalt enamel jeweled egg, gold filigree, elegant integrated feet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 021. relic.faberge.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_faberge_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_faberge_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.faberge.clean`

参考图：

- `output/imagegen/storage-hunter/relic_faberge_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on original imperial-style cobalt enamel jeweled egg, gold filigree, elegant integrated feet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 022. relic.arcade.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_arcade_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_arcade_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/arcade_motherboard_1978.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: late 1970s green arcade circuit board, discrete chips, connectors and bundled colored wires
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 023. relic.arcade.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_arcade_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_arcade_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.arcade.clean`

参考图：

- `output/imagegen/storage-hunter/relic_arcade_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on late 1970s green arcade circuit board, discrete chips, connectors and bundled colored wires
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 024. relic.arcade.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_arcade_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_arcade_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.arcade.clean`

参考图：

- `output/imagegen/storage-hunter/relic_arcade_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on late 1970s green arcade circuit board, discrete chips, connectors and bundled colored wires
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 025. relic.sextant.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_sextant_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sextant_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/spanish_gilded_sextant_1720.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: eighteenth-century brass marine sextant, graduated arc without numbers, telescope and mirrors
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 026. relic.sextant.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_sextant_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sextant_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.sextant.clean`

参考图：

- `output/imagegen/storage-hunter/relic_sextant_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on eighteenth-century brass marine sextant, graduated arc without numbers, telescope and mirrors
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 027. relic.sextant.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_sextant_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sextant_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.sextant.clean`

参考图：

- `output/imagegen/storage-hunter/relic_sextant_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on eighteenth-century brass marine sextant, graduated arc without numbers, telescope and mirrors
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 028. relic.sabre.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_sabre_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sabre_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/napoleon_cavalry_sabre_1805.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: early nineteenth-century curved cavalry sabre with ornate brass hilt and blued steel blade
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 029. relic.sabre.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_sabre_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sabre_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.sabre.clean`

参考图：

- `output/imagegen/storage-hunter/relic_sabre_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on early nineteenth-century curved cavalry sabre with ornate brass hilt and blued steel blade
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 030. relic.sabre.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_sabre_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_sabre_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.sabre.clean`

参考图：

- `output/imagegen/storage-hunter/relic_sabre_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on early nineteenth-century curved cavalry sabre with ornate brass hilt and blued steel blade
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 031. relic.apollo.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_apollo_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apollo_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/apollo_chronograph_1969.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: 1960s mechanical spaceflight chronograph with black dial, three subdials and steel bracelet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 032. relic.apollo.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_apollo_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apollo_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.apollo.clean`

参考图：

- `output/imagegen/storage-hunter/relic_apollo_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on 1960s mechanical spaceflight chronograph with black dial, three subdials and steel bracelet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 033. relic.apollo.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_apollo_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apollo_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.apollo.clean`

参考图：

- `output/imagegen/storage-hunter/relic_apollo_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on 1960s mechanical spaceflight chronograph with black dial, three subdials and steel bracelet
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 034. relic.ming_vase.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_ming_vase_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_ming_vase_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/ming_blue_dragon_meiping_1415.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: fifteenth-century blue-and-white porcelain meiping vase, original dragon-inspired decoration
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 035. relic.ming_vase.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_ming_vase_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_ming_vase_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.ming_vase.clean`

参考图：

- `output/imagegen/storage-hunter/relic_ming_vase_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on fifteenth-century blue-and-white porcelain meiping vase, original dragon-inspired decoration
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 036. relic.ming_vase.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_ming_vase_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_ming_vase_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.ming_vase.clean`

参考图：

- `output/imagegen/storage-hunter/relic_ming_vase_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on fifteenth-century blue-and-white porcelain meiping vase, original dragon-inspired decoration
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 037. relic.jade_seal.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_jade_seal_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_jade_seal_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/yuanmingyuan_jade_seal_1790.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: eighteenth-century dark green jade seal with an intricate dragon finial and silk tassel
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 038. relic.jade_seal.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_jade_seal_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_jade_seal_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.jade_seal.clean`

参考图：

- `output/imagegen/storage-hunter/relic_jade_seal_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on eighteenth-century dark green jade seal with an intricate dragon finial and silk tassel
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 039. relic.jade_seal.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_jade_seal_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_jade_seal_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.jade_seal.clean`

参考图：

- `output/imagegen/storage-hunter/relic_jade_seal_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on eighteenth-century dark green jade seal with an intricate dragon finial and silk tassel
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 040. relic.bronze_ding.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_bronze_ding_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_bronze_ding_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/shang_bronze_taotie_ding_1100bc.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: ancient Chinese ritual bronze ding vessel, three sturdy legs, raised handles and geometric relief
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 041. relic.bronze_ding.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_bronze_ding_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_bronze_ding_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.bronze_ding.clean`

参考图：

- `output/imagegen/storage-hunter/relic_bronze_ding_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on ancient Chinese ritual bronze ding vessel, three sturdy legs, raised handles and geometric relief
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 042. relic.bronze_ding.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_bronze_ding_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_bronze_ding_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.bronze_ding.clean`

参考图：

- `output/imagegen/storage-hunter/relic_bronze_ding_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on ancient Chinese ritual bronze ding vessel, three sturdy legs, raised handles and geometric relief
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 043. relic.rembrandt.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_rembrandt_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_rembrandt_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/dutch_golden_age_portrait_1655.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: original seventeenth-century Dutch-style oil portrait of an anonymous collector in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 044. relic.rembrandt.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_rembrandt_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_rembrandt_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.rembrandt.clean`

参考图：

- `output/imagegen/storage-hunter/relic_rembrandt_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on original seventeenth-century Dutch-style oil portrait of an anonymous collector in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 045. relic.rembrandt.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_rembrandt_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_rembrandt_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.rembrandt.clean`

参考图：

- `output/imagegen/storage-hunter/relic_rembrandt_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on original seventeenth-century Dutch-style oil portrait of an anonymous collector in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 046. relic.water_lilies.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_water_lilies_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_water_lilies_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/impressionist_water_lilies_1899.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: original pond-and-lily oil painting with loose natural brushwork in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 047. relic.water_lilies.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_water_lilies_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_water_lilies_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.water_lilies.clean`

参考图：

- `output/imagegen/storage-hunter/relic_water_lilies_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on original pond-and-lily oil painting with loose natural brushwork in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 048. relic.water_lilies.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_water_lilies_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_water_lilies_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.water_lilies.clean`

参考图：

- `output/imagegen/storage-hunter/relic_water_lilies_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on original pond-and-lily oil painting with loose natural brushwork in a carved gold frame
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 049. relic.benin_mask.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_benin_mask_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_benin_mask_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/benin_ivory_leopard_mask_1550_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: sixteenth-century West African ivory-colored royal pendant mask with intricate carved headdress
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 050. relic.benin_mask.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_benin_mask_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_benin_mask_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.benin_mask.clean`

参考图：

- `output/imagegen/storage-hunter/relic_benin_mask_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on sixteenth-century West African ivory-colored royal pendant mask with intricate carved headdress
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 051. relic.benin_mask.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_benin_mask_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_benin_mask_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.benin_mask.clean`

参考图：

- `output/imagegen/storage-hunter/relic_benin_mask_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on sixteenth-century West African ivory-colored royal pendant mask with intricate carved headdress
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 052. relic.aztec_mask.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_aztec_mask_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_aztec_mask_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/aztec_turquoise_serpent_mask_1480_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: fifteenth-century Mesoamerican turquoise mosaic serpent mask with gold accents
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 053. relic.aztec_mask.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_aztec_mask_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_aztec_mask_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.aztec_mask.clean`

参考图：

- `output/imagegen/storage-hunter/relic_aztec_mask_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on fifteenth-century Mesoamerican turquoise mosaic serpent mask with gold accents
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 054. relic.aztec_mask.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_aztec_mask_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_aztec_mask_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.aztec_mask.clean`

参考图：

- `output/imagegen/storage-hunter/relic_aztec_mask_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on fifteenth-century Mesoamerican turquoise mosaic serpent mask with gold accents
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 055. relic.tiki_totem.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_tiki_totem_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_tiki_totem_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/polynesian_tiki_navigators_staff_1770_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: eighteenth-century Polynesian carved hardwood navigator figure with shell inlays and rope detail
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 056. relic.tiki_totem.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_tiki_totem_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_tiki_totem_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.tiki_totem.clean`

参考图：

- `output/imagegen/storage-hunter/relic_tiki_totem_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on eighteenth-century Polynesian carved hardwood navigator figure with shell inlays and rope detail
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 057. relic.tiki_totem.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_tiki_totem_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_tiki_totem_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.tiki_totem.clean`

参考图：

- `output/imagegen/storage-hunter/relic_tiki_totem_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on eighteenth-century Polynesian carved hardwood navigator figure with shell inlays and rope detail
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 058. relic.scarab_amulet.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_scarab_amulet_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_scarab_amulet_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/pharaoh_gold_scarab_pectoral_1330bc_refined.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: ancient Egyptian gold winged scarab pectoral with blue stone, turquoise inlay and hanging pendants
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 059. relic.scarab_amulet.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_scarab_amulet_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_scarab_amulet_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.scarab_amulet.clean`

参考图：

- `output/imagegen/storage-hunter/relic_scarab_amulet_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on ancient Egyptian gold winged scarab pectoral with blue stone, turquoise inlay and hanging pendants
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 060. relic.scarab_amulet.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_scarab_amulet_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_scarab_amulet_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.scarab_amulet.clean`

参考图：

- `output/imagegen/storage-hunter/relic_scarab_amulet_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on ancient Egyptian gold winged scarab pectoral with blue stone, turquoise inlay and hanging pendants
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 061. relic.genesis_vault.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_genesis_vault_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_genesis_vault_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/genesis_cold_storage_vault.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: compact early digital-era brushed metal cryptographic safe, brass lock and angular housing
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 062. relic.genesis_vault.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_genesis_vault_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_genesis_vault_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.genesis_vault.clean`

参考图：

- `output/imagegen/storage-hunter/relic_genesis_vault_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on compact early digital-era brushed metal cryptographic safe, brass lock and angular housing
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 063. relic.genesis_vault.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_genesis_vault_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_genesis_vault_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.genesis_vault.clean`

参考图：

- `output/imagegen/storage-hunter/relic_genesis_vault_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on compact early digital-era brushed metal cryptographic safe, brass lock and angular housing
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 064. relic.intel_4004.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_intel_4004_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_intel_4004_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/intel_4004_wafer_1971.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: early 1970s ceramic microprocessor and small silicon wafer inside a lined wooden presentation case
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 065. relic.intel_4004.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_intel_4004_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_intel_4004_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.intel_4004.clean`

参考图：

- `output/imagegen/storage-hunter/relic_intel_4004_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on early 1970s ceramic microprocessor and small silicon wafer inside a lined wooden presentation case
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 066. relic.intel_4004.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_intel_4004_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_intel_4004_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.intel_4004.clean`

参考图：

- `output/imagegen/storage-hunter/relic_intel_4004_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on early 1970s ceramic microprocessor and small silicon wafer inside a lined wooden presentation case
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 067. relic.apple_1.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_apple_1_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apple_1_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/apple_1_prototype_1976.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: 1970s handmade hobby-computer circuit board with discrete chips, capacitors and simple wooden base
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 068. relic.apple_1.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_apple_1_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apple_1_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.apple_1.clean`

参考图：

- `output/imagegen/storage-hunter/relic_apple_1_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on 1970s handmade hobby-computer circuit board with discrete chips, capacitors and simple wooden base
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 069. relic.apple_1.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_apple_1_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_apple_1_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.apple_1.clean`

参考图：

- `output/imagegen/storage-hunter/relic_apple_1_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on 1970s handmade hobby-computer circuit board with discrete chips, capacitors and simple wooden base
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 070. relic.euv_wafer.clean · 干净藏品

- 生成原图：`output/imagegen/storage-hunter/relic_euv_wafer_clean.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_euv_wafer_clean.webp`
- 游戏规格：768 × 768，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/euv_3nm_ai_wafer.webp` — shape and subject reference; replace visual finish

```text
Use case: stylized-concept
Asset type: relic cutout
Subject: modern circular semiconductor wafer, restrained iridescent micro-patterns and dark rim
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 071. relic.euv_wafer.mud · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_euv_wafer_mud.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_euv_wafer_mud.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.euv_wafer.clean`

参考图：

- `output/imagegen/storage-hunter/relic_euv_wafer_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: dry irregular cellar dirt, dust trapped in recesses, small caked deposits on modern circular semiconductor wafer, restrained iridescent micro-patterns and dark rim
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 072. relic.euv_wafer.corrosion · 藏品污垢图层

- 生成原图：`output/imagegen/storage-hunter/relic_euv_wafer_corrosion.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_relic_euv_wafer_corrosion.webp`
- 游戏规格：768 × 768，压缩后 ≤ 32 KiB。
- 依赖：`relic.euv_wafer.clean`

参考图：

- `output/imagegen/storage-hunter/relic_euv_wafer_clean.png` — approved edit target; exact geometry and pixels to preserve

```text
Use case: stylized-concept
Asset type: registered surface layer
Subject: material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold on modern circular semiconductor wafer, restrained iridescent micro-patterns and dark rim
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. Same canvas, camera, object position, scale and silhouette. No additional object copy or background. Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 073. scene.locker · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_locker.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_locker.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/storage_locker_interior_scene.jpg` — composition reference

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: dense abandoned storage bay with shelves, believable clutter and clear foreground interaction space
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 074. scene.locker_empty · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_locker_empty.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_locker_empty.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: abandoned storage bay with visibly torn empty cartons, collapsed packing material, worn tyre and bare shelving; no hidden treasure
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 075. scene.locker_replica · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_locker_replica.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_locker_replica.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: abandoned storage bay with an anonymous partially covered decorative object; visible low-quality molded plastic join and mismatched cheap finish in its exposed corner
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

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

## 077. scene.counter · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_counter.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_counter.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/appraisal_counter_bg.jpg` — composition reference

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: antique dealer counter, walnut and bottle-green velvet, quiet rear wall and empty display surface
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 078. scene.warehouse · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_warehouse.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_warehouse.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: three shuttered storage bays, believable weathered metal, empty door-number plates and shallow foreground
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 079. scene.museum · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_museum.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_museum.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: side-on museum corridor, continuous floor, empty wall bays and warm gallery lighting; no people or exhibits
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 080. scene.clubhouse · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_clubhouse.png`
- 原图规格：2048 × 1152，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_clubhouse.jpg`
- 游戏规格：1280 × 720，压缩后 ≤ 200 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: compact antique collectors clubhouse, comfortable timber interior, uncluttered central view
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 2048 x 1152 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 081. scene.cover · 场景与封面

- 生成原图：`output/imagegen/storage-hunter/scene_cover.png`
- 原图规格：3840 × 2160，PNG，sRGB，不透明 RGB
- 游戏文件：`client/assets/resources/items/generated/art_v3_scene_cover.jpg`
- 游戏规格：1920 × 1080，压缩后 ≤ 500 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/cover_keyart_bg.jpg` — composition reference

```text
Use case: stylized-concept
Asset type: environment artwork
Subject: original antique restoration key art: open storage bay, copper diving helmet, blue-white vase, silver cassette radio and restoration tools
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Constraints: Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; compose the actual title separately in the existing cover tool.
Delivery: PNG master, 3840 x 2160 pixels, sRGB, opaque RGB. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 082. character.auctioneer_dan · 人物

- 生成原图：`output/imagegen/storage-hunter/character_auctioneer_dan.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_auctioneer_dan.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_auctioneer_dan.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: friendly seasoned auctioneer, silver hair, waistcoat, confident welcoming expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 083. character.player_dennis · 人物

- 生成原图：`output/imagegen/storage-hunter/character_player_dennis.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_player_dennis.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_player_dennis.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: young adult collector, practical denim work clothes, approachable alert expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 084. character.rival_dave · 人物

- 生成原图：`output/imagegen/storage-hunter/character_rival_dave.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_rival_dave.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_rival_dave.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: middle-aged broad collector, dark work jacket, assertive competitive expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 085. character.rival_mary · 人物

- 生成原图：`output/imagegen/storage-hunter/character_rival_mary.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_rival_mary.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_rival_mary.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: adult gallery curator, elegant practical clothing, attentive analytical expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 086. character.rival_darrell · 人物

- 生成原图：`output/imagegen/storage-hunter/character_rival_darrell.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_rival_darrell.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_rival_darrell.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: outdoorsy adult collector, worn leather and cotton, playful confident expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 087. character.vip_collector · 人物

- 生成原图：`output/imagegen/storage-hunter/character_vip_collector.png`
- 原图规格：1024 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_character_vip_collector.webp`
- 游戏规格：512 × 640，压缩后 ≤ 60 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/char_vip_collector.jpg` — identity/composition reference

```text
Use case: stylized-concept
Asset type: character portrait
Subject: older private collector, tailored restrained clothing, discerning calm expression
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.
Delivery: PNG master, 1024 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 088. prop.debris_box · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_box.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_box.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: crushed taped cardboard carton, frayed edges and believable folds
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 089. prop.debris_wood · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_wood.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_wood.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: two weathered planks with nail heads and splintered ends
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 090. prop.debris_web · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_web.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_web.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: dust-laden loose canvas cover with a few irregular cobweb threads
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 091. prop.debris_parts · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_parts.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_parts.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: rusty closed steel toolbox with real hinges and handle
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 092. prop.debris_paper · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_paper.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_paper.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: bundle of aged paper with abstract non-readable marks
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 093. prop.debris_cement · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_debris_cement.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_debris_cement.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: torn cement sack and a small heap of irregular stone pieces
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 094. prop.clutter_crate · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_clutter_crate.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_clutter_crate.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: small timber slat crate, rough grain and corner fasteners
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 095. prop.clutter_tarp · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_clutter_tarp.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_clutter_tarp.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: folded dusty green canvas draped over an anonymous low form
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 096. prop.clutter_case · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_clutter_case.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_clutter_case.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: old leather instrument case with brass clasps
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 097. prop.secondary_camera · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_secondary_camera.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_secondary_camera.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: unbranded compact vintage camera, simple readable silhouette
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 098. prop.secondary_token · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_secondary_token.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_secondary_token.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: small collectible brass medallion with abstract relief, no lettering
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 099. prop.salvage · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_salvage.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_salvage.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/salvage_scrap_crate.jpg` — subject/composition reference

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: compact pile of salvageable metal, folded canvas and worn crate fragments
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 100. prop.heavy_safe · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_heavy_safe.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_heavy_safe.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/antique_heavy_safe.jpg` — subject/composition reference

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: heavy antique steel safe, brass dial, visible hinges and lock latch
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 101. prop.mystery_chest · 仓库道具

- 生成原图：`output/imagegen/storage-hunter/prop_mystery_chest.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_prop_mystery_chest.webp`
- 游戏规格：512 × 512，压缩后 ≤ 40 KiB。
- 依赖：无

参考图：

- `client/assets/resources/items/generated/antique_mystery_chest.jpg` — subject/composition reference

```text
Use case: stylized-concept
Asset type: interactive prop cutout
Subject: sealed small wooden chest, iron bands, prominent latch and lid seam
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. Keep the latch, handle and clickable mass visible.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 102. tool.sponge · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_sponge.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_sponge.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: yellow porous cleaning sponge with green scrub pad, slightly damp edge
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 103. tool.wirebrush · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_wirebrush.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_wirebrush.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: wooden-handled brass wire brush with individually readable bristles
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 104. tool.ultrasonic · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_ultrasonic.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_ultrasonic.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: compact ultrasonic cleaning nozzle, brushed steel tip and dark practical grip
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 105. tool.polish · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_polish.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_polish.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: handheld rotary polisher with soft felt wheel and dark green housing
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 106. tool.loupe · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_loupe.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_loupe.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: small brass-rimmed optical magnifier with real glass and dark handle
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 107. tool.uv · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_uv.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_uv.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: compact black ultraviolet inspection flashlight with violet lens glass
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 108. tool.kintsugi · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_kintsugi.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_kintsugi.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: fine restoration pen with gold paste, small precise nib
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 109. tool.air · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_air.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_air.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: rubber air blower with narrow nozzle for electronic restoration
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 110. tool.crowbar · 工具

- 生成原图：`output/imagegen/storage-hunter/tool_crowbar.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_tool_crowbar.webp`
- 游戏规格：256 × 256，压缩后 ≤ 24 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: tool cutout
Subject: short forged steel crowbar with curved working tip
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.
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

## 112. fx.brush_contact · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_brush_contact.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_brush_contact.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：touch, flex, scrape, shed dust, trail, release, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: close-up dry bristle-contact scrape with fine metallic dust and short uneven contact streaks
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. touch, flex, scrape, shed dust, trail, release, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 113. fx.rust_flakes · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_rust_flakes.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_rust_flakes.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：lift, split, scatter, spread, drift, fall, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: small irregular copper-brown corrosion flakes lifting and scattering, with very few tiny warm sparks
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. lift, split, scatter, spread, drift, fall, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 114. fx.mist_jet · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_mist_jet.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_mist_jet.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：begin, gather, jet, peak, spread, thin, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a short fine ultrasonic mist jet and small refractive droplets
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. begin, gather, jet, peak, spread, thin, fade, clear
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

## 116. fx.reveal · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_reveal.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_reveal.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：begin, grow, reveal, peak, scatter, settle, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a short elegant warm discovery glint, a few dust motes and a gentle light bloom
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. begin, grow, reveal, peak, scatter, settle, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 117. fx.coin · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_coin.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_coin.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`loop`；24 fps。

单格内容 / 帧顺序：front, quarter turn, edge, rear quarter, back, rear quarter, edge, front quarter

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a single unlettered brass coin rotating in place, physically coherent metal reflections
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. front, quarter turn, edge, rear quarter, back, rear quarter, edge, front quarter
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 118. fx.debris_dust · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_debris_dust.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_debris_dust.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：impact, expand, scatter, spread, settle, thin, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: small localized puff of dry warehouse dust and a few irregular fragments
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. impact, expand, scatter, spread, settle, thin, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 119. fx.uv_resin · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_uv_resin.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_uv_resin.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：dark, light, glow, bright, glow, soften, fade, dark

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: subtle irregular synthetic-resin seam fluorescing violet and green under ultraviolet inspection
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. dark, light, glow, bright, glow, soften, fade, dark
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 120. fx.kintsugi · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_kintsugi.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_kintsugi.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：start, deposit, bridge, settle, bind, brighten, cure, cured

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a thin wet gold repair seam with fine irregular ceramic edge detail
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. start, deposit, bridge, settle, bind, brighten, cure, cured
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 121. fx.air_puff · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_air_puff.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_air_puff.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：start, jet, lift, scatter, thin, settle, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a short clean air puff lifting fine dust from a contact point, without a cartoon shock ring
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. start, jet, lift, scatter, thin, settle, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 122. fx.camera_flash · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_camera_flash.png`
- 原图规格：2048 × 512，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_camera_flash.webp`
- 游戏规格：1024 × 256，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 1 行，4 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：dark, bright, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a small lens-shaped white photographic flash with brief natural bloom
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 1 rows, 4 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. dark, bright, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 512 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 123. fx.power_contact · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_power_contact.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_power_contact.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：off, charge, flicker, stabilize, on, on, on, on

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: small electronic contact indicator acquiring a restrained blue-green emissive glow
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. off, charge, flicker, stabilize, on, on, on, on
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 124. fx.scratch_decals · 表面贴花

- 生成原图：`output/imagegen/storage-hunter/fx_scratch_decals.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_scratch_decals.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：eight independent scratch variations, not temporal frames

```text
Use case: stylized-concept
Asset type: surface decal atlas
Subject: eight distinct fine surface abrasion decals, controlled pale metal scratches without a geometric pattern
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. eight independent scratch variations, not temporal frames
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 125. fx.hallmark_decals · 表面贴花

- 生成原图：`output/imagegen/storage-hunter/fx_hallmark_decals.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_hallmark_decals.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：steel, brass, copper, porcelain, jade, wood, gilded frame, circuit substrate; independent variants

```text
Use case: stylized-concept
Asset type: surface decal atlas
Subject: eight tiny recessed non-linguistic maker motifs, one per period/material, physically incised without a uniform seal shape
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. steel, brass, copper, porcelain, jade, wood, gilded frame, circuit substrate; independent variants
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 126. fx.screw_states · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_screw_states.png`
- 原图规格：2048 × 512，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_screw_states.webp`
- 游戏规格：1024 × 256，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 1 行，4 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：seated, turning, lifted, removed

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: a single small slotted steel fastener, physically consistent head and body
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 1 rows, 4 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. seated, turning, lifted, removed
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 512 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 127. fx.contact_shadow · 光影图集

- 生成原图：`output/imagegen/storage-hunter/fx_contact_shadow.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_contact_shadow.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：eight independent aspect-ratio variations from compact to wide; static variants

```text
Use case: stylized-concept
Asset type: lighting/shadow atlas
Subject: soft physically lit contact-shadow pool for a small object on warm leather, irregular penumbra and dense close contact, no visible object
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. eight independent aspect-ratio variations from compact to wide; static variants
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 128. fx.flashlight · 光影图集

- 生成原图：`output/imagegen/storage-hunter/fx_flashlight.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_flashlight.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：eight independent beam variations, stable direction and origin; static variants

```text
Use case: stylized-concept
Asset type: lighting/shadow atlas
Subject: subtle handheld inspection light cone with realistic soft falloff and a few suspended dust particles, no lamp
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. eight independent beam variations, stable direction and origin; static variants
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 129. fx.gallery_spotlight · 光影图集

- 生成原图：`output/imagegen/storage-hunter/fx_gallery_spotlight.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_gallery_spotlight.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：eight independent light variations; static variants

```text
Use case: stylized-concept
Asset type: lighting/shadow atlas
Subject: restrained warm museum light shaft with a soft elliptical pool, sparse natural airborne dust and no star shapes
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. eight independent light variations; static variants
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 130. fx.shutter_dust · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_shutter_dust.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_shutter_dust.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：start, fall, scatter, drift, settle, thin, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: fine dust shaken loose from the bottom of an old moving steel shutter
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. start, fall, scatter, drift, settle, thin, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 131. fx.gavel_impact · 特效序列帧

- 生成原图：`output/imagegen/storage-hunter/fx_gavel_impact.png`
- 原图规格：2048 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_fx_gavel_impact.webp`
- 游戏规格：1024 × 512，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 256 × 256；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`once`；24 fps。

单格内容 / 帧顺序：approach, contact, impact, spread, settle, thin, fade, clear

```text
Use case: stylized-concept
Asset type: effect atlas
Subject: small sharp localized dust impact and restrained warm highlight for a wooden auction gavel striking its block
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. approach, contact, impact, spread, settle, thin, fade, clear
Constraints: Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.
Delivery: PNG master, 2048 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 132. visitor.ochre · 游客动作

- 生成原图：`output/imagegen/storage-hunter/visitor_ochre.png`
- 原图规格：1024 × 768，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_visitor_ochre.webp`
- 游戏规格：512 × 384，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 128 × 192；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`state-driven`；8 fps。

单格内容 / 帧顺序：cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo

```text
Use case: stylized-concept
Asset type: museum visitor atlas
Subject: original adult museum visitor in ochre cotton jacket
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo
Constraints: Side/front three-quarter gallery view, feet on exactly the same baseline, identical character and scale in all cells. Both legs and arms must be plausible; readable at a displayed height of 68px. Flash uses a separate effect atlas.
Delivery: PNG master, 1024 x 768 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 133. visitor.teal · 游客动作

- 生成原图：`output/imagegen/storage-hunter/visitor_teal.png`
- 原图规格：1024 × 768，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_visitor_teal.webp`
- 游戏规格：512 × 384，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 128 × 192；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`state-driven`；8 fps。

单格内容 / 帧顺序：cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo

```text
Use case: stylized-concept
Asset type: museum visitor atlas
Subject: original adult museum visitor in muted teal coat
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo
Constraints: Side/front three-quarter gallery view, feet on exactly the same baseline, identical character and scale in all cells. Both legs and arms must be plausible; readable at a displayed height of 68px. Flash uses a separate effect atlas.
Delivery: PNG master, 1024 x 768 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 134. visitor.plum · 游客动作

- 生成原图：`output/imagegen/storage-hunter/visitor_plum.png`
- 原图规格：1024 × 768，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_visitor_plum.webp`
- 游戏规格：512 × 384，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 128 × 192；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`state-driven`；8 fps。

单格内容 / 帧顺序：cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo

```text
Use case: stylized-concept
Asset type: museum visitor atlas
Subject: original adult museum visitor in muted plum cardigan
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo
Constraints: Side/front three-quarter gallery view, feet on exactly the same baseline, identical character and scale in all cells. Both legs and arms must be plausible; readable at a displayed height of 68px. Flash uses a separate effect atlas.
Delivery: PNG master, 1024 x 768 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 135. visitor.sand · 游客动作

- 生成原图：`output/imagegen/storage-hunter/visitor_sand.png`
- 原图规格：1024 × 768，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_visitor_sand.webp`
- 游戏规格：512 × 384，压缩后 ≤ 80 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：4 列 × 2 行，8 个有效格；顺序从左到右、从上到下。

游戏单格 128 × 192；留白 8 px 包含在格子内，不能额外插入分隔列。

播放：`state-driven`；8 fps。

单格内容 / 帧顺序：cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo

```text
Use case: stylized-concept
Asset type: museum visitor atlas
Subject: original adult museum visitor in sand-colored linen jacket
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 4 columns by 2 rows, 8 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo
Constraints: Side/front three-quarter gallery view, feet on exactly the same baseline, identical character and scale in all cells. Both legs and arms must be plausible; readable at a displayed height of 68px. Flash uses a separate effect atlas.
Delivery: PNG master, 1024 x 768 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 136. setpiece.case_back · 场景分层

- 生成原图：`output/imagegen/storage-hunter/setpiece_case_back.png`
- 原图规格：1024 × 1536，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_setpiece_case_back.webp`
- 游戏规格：512 × 768，压缩后 ≤ 56 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: scene layer
Subject: walnut museum display cabinet back and plinth, empty opening
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: No baked relic, person or lettering. Display case layers must align exactly and leave the middle free for the actual relic.
Delivery: PNG master, 1024 x 1536 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 137. setpiece.case_glass · 场景分层

- 生成原图：`output/imagegen/storage-hunter/setpiece_case_glass.png`
- 原图规格：1024 × 1536，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_setpiece_case_glass.webp`
- 游戏规格：512 × 768，压缩后 ≤ 56 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: scene layer
Subject: subtle transparent museum glass front and thin brass edge reflections, empty center
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: No baked relic, person or lettering. Display case layers must align exactly and leave the middle free for the actual relic.
Delivery: PNG master, 1024 x 1536 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 138. setpiece.shutter · 场景分层

- 生成原图：`output/imagegen/storage-hunter/setpiece_shutter.png`
- 原图规格：1024 × 1536，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_setpiece_shutter.webp`
- 游戏规格：512 × 768，压缩后 ≤ 56 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: scene layer
Subject: front-facing rolled steel storage shutter, physical slats, latch and unlettered brass number plate
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Constraints: No baked relic, person or lettering. Display case layers must align exactly and leave the middle free for the actual relic.
Delivery: PNG master, 1024 x 1536 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 139. ui.icons · 界面图标

- 生成原图：`output/imagegen/storage-hunter/ui_icons.png`
- 原图规格：2048 × 1280，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_ui_icons.webp`
- 游戏规格：1024 × 640，压缩后 ≤ 96 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

图集：8 列 × 5 行，38 个有效格；顺序从左到右、从上到下。

游戏单格 128 × 128；留白 12 px 包含在格子内，不能额外插入分隔列。

播放：`variants`；静态变体，不自动播放。

单格内容 / 帧顺序：Each cell depicts this semantic item in exact order: gavel, museum, vault, ticket, flashlight, loupe, tag, crown, box, trash, lock, unlock, warning, check, sparkle, trophy, chat, coin, video, arrowLeft, refresh, globe, radar, wrench, dice, ledger, scroll, key, shield, pin, mood-confident, mood-skeptical, mood-curious, mood-folded, mood-shocked, mood-annoyed, mood-excited, mood-crowned. Unused cells are transparent.

```text
Use case: stylized-concept
Asset type: small illustrated UI icon atlas
Subject: a coherent set of small brass, enamel and leather pictograms
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Layout: 8 columns by 5 rows, 38 cells in row-major order, equal cells, stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. Each cell depicts this semantic item in exact order: gavel, museum, vault, ticket, flashlight, loupe, tag, crown, box, trash, lock, unlock, warning, check, sparkle, trophy, chat, coin, video, arrowLeft, refresh, globe, radar, wrench, dice, ledger, scroll, key, shield, pin, mood-confident, mood-skeptical, mood-curious, mood-folded, mood-shocked, mood-annoyed, mood-excited, mood-crowned. Unused cells are transparent.
Constraints: No labels, emoji glyphs or text. Simplify physical forms for recognition at 20px. No dense miniature scenes.
Delivery: PNG master, 2048 x 1280 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```

## 140. ui.emblem · 加载图标

- 生成原图：`output/imagegen/storage-hunter/ui_emblem.png`
- 原图规格：1024 × 1024，PNG，sRGB，真实 RGBA 透明
- 游戏文件：`client/assets/resources/items/generated/art_v3_ui_emblem.webp`
- 游戏规格：128 × 128，压缩后 ≤ 16 KiB。
- 依赖：无

参考图：

- 无既有参考图；后续批次沿用已完成样张的风格。

```text
Use case: stylized-concept
Asset type: loading emblem
Subject: small brass auction gavel emblem with dark wooden handle
Style: Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.
Background: genuine transparent RGBA; no floor plane or display stand. Preserve thin edges and internal openings. If the selected model cannot emit alpha, use a single flat #FF00FF key background for later extraction; never draw a checkerboard.
Delivery: PNG master, 1024 x 1024 pixels, sRGB, true RGBA transparency. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.
```
