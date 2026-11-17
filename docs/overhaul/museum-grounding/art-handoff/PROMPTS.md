# 博物馆行走帧返工：3 张

当前三套素材的上排四帧腿部姿势几乎相同，切帧也会滑行。代码已暂时让这三类游客原地观展；新图通过审核接入后，再启用行走。无需重做棕色人物、展厅背景、展柜或其他 136 张素材。

交付目录：`output/imagegen/storage-hunter-museum-walk-rework/`。只交付以下三个文件，各为 **1024×768、sRGB、RGBA PNG、4 列×2 行、每格 256×384**：

- `visitor_teal.png`
- `visitor_plum.png`
- `visitor_sand.png`

原参考图在 `output/imagegen/storage-hunter/` 同名文件，不能覆盖原件。请将参考图和对应提示词一起交给绘图 AI。先逐格检查左右腿交替，不能只看 PNG 数量、尺寸或透明通道。下排四张保留原有站立/拍照动作。

## visitor_teal.png

```text
Character to preserve: Woman with tied-back dark hair, a knee-length dark teal coat, dark trousers and dark shoes.
Reference: output/imagegen/storage-hunter/visitor_teal.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_teal.png

Edit the supplied reference sprite sheet. Preserve the character's identity, clothing, proportions, materials, camera angle, lighting and the entire lower row (idle, idle variation, camera raised, photo). Replace only the four WALK frames in the top row.

Deliver one 1024 x 768 PNG, sRGB, genuine RGBA transparency. Exactly four columns and two rows: 256 x 384 pixels per cell, row-major order. No grid lines, labels, frame numbers, text, watermark, floor, baked shadows, checkerboard or opaque background. All poses face RIGHT; the game mirrors them for leftward travel. Use the reference's slightly oblique side view consistently.

The top row MUST be a real four-pose locomotion cycle:
1. RIGHT foot forward on the floor, LEFT foot clearly behind; arms counter-swing.
2. Passing pose: RIGHT leg supports the body, LEFT knee bends and passes forward; the airborne foot clears the floor.
3. LEFT foot forward on the floor, RIGHT foot clearly behind; opposite arm swing from frame 1. Do not reuse frame 1 with only a hand or jacket change: near and far legs must exchange roles.
4. Passing pose: LEFT leg supports the body, RIGHT knee bends and passes forward; clearly distinct from frame 2.

Keep the pelvis near cell center x=128. The planted foot must meet y=314 in all four WALK cells, with no more than 2 pixels vertical variation. Keep head scale and torso height consistent; no more than 3 pixels of natural head bob. Match the reference's subject scale: head near y=82, foot near y=314, leaving ample transparent gutter. Feet and hands must never cross cell boundaries. Preserve the other row's original placement rather than resizing the entire character.

Frame-to-frame acceptance: compare the lower body alone. The leg silhouettes must show contact / passing / opposite contact / opposite passing. Four almost identical extended-stride figures are a rejection, even if the hands, wrinkles or hair change. No code, bone deformation or procedural substitute art; deliver the finished raster sheet.
```

## visitor_plum.png

```text
Character to preserve: Older woman with short grey hair, glasses, a muted plum/charcoal jacket, dark trousers and low shoes.
Reference: output/imagegen/storage-hunter/visitor_plum.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_plum.png

Edit the supplied reference sprite sheet. Preserve the character's identity, clothing, proportions, materials, camera angle, lighting and the entire lower row (idle, idle variation, camera raised, photo). Replace only the four WALK frames in the top row.

Deliver one 1024 x 768 PNG, sRGB, genuine RGBA transparency. Exactly four columns and two rows: 256 x 384 pixels per cell, row-major order. No grid lines, labels, frame numbers, text, watermark, floor, baked shadows, checkerboard or opaque background. All poses face RIGHT; the game mirrors them for leftward travel. Use the reference's slightly oblique side view consistently.

The top row MUST be a real four-pose locomotion cycle:
1. RIGHT foot forward on the floor, LEFT foot clearly behind; arms counter-swing.
2. Passing pose: RIGHT leg supports the body, LEFT knee bends and passes forward; the airborne foot clears the floor.
3. LEFT foot forward on the floor, RIGHT foot clearly behind; opposite arm swing from frame 1. Do not reuse frame 1 with only a hand or jacket change: near and far legs must exchange roles.
4. Passing pose: LEFT leg supports the body, RIGHT knee bends and passes forward; clearly distinct from frame 2.

Keep the pelvis near cell center x=128. The planted foot must meet y=314 in all four WALK cells, with no more than 2 pixels vertical variation. Keep head scale and torso height consistent; no more than 3 pixels of natural head bob. Match the reference's subject scale: head near y=82, foot near y=314, leaving ample transparent gutter. Feet and hands must never cross cell boundaries. Preserve the other row's original placement rather than resizing the entire character.

Frame-to-frame acceptance: compare the lower body alone. The leg silhouettes must show contact / passing / opposite contact / opposite passing. Four almost identical extended-stride figures are a rejection, even if the hands, wrinkles or hair change. No code, bone deformation or procedural substitute art; deliver the finished raster sheet.
```

## visitor_sand.png

```text
Character to preserve: Man with dark hair, a long sand/tan coat over dark clothing, dark trousers and dark shoes.
Reference: output/imagegen/storage-hunter/visitor_sand.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_sand.png

Edit the supplied reference sprite sheet. Preserve the character's identity, clothing, proportions, materials, camera angle, lighting and the entire lower row (idle, idle variation, camera raised, photo). Replace only the four WALK frames in the top row.

Deliver one 1024 x 768 PNG, sRGB, genuine RGBA transparency. Exactly four columns and two rows: 256 x 384 pixels per cell, row-major order. No grid lines, labels, frame numbers, text, watermark, floor, baked shadows, checkerboard or opaque background. All poses face RIGHT; the game mirrors them for leftward travel. Use the reference's slightly oblique side view consistently.

The top row MUST be a real four-pose locomotion cycle:
1. RIGHT foot forward on the floor, LEFT foot clearly behind; arms counter-swing.
2. Passing pose: RIGHT leg supports the body, LEFT knee bends and passes forward; the airborne foot clears the floor.
3. LEFT foot forward on the floor, RIGHT foot clearly behind; opposite arm swing from frame 1. Do not reuse frame 1 with only a hand or jacket change: near and far legs must exchange roles.
4. Passing pose: LEFT leg supports the body, RIGHT knee bends and passes forward; clearly distinct from frame 2.

Keep the pelvis near cell center x=128. The planted foot must meet y=314 in all four WALK cells, with no more than 2 pixels vertical variation. Keep head scale and torso height consistent; no more than 3 pixels of natural head bob. Match the reference's subject scale: head near y=82, foot near y=314, leaving ample transparent gutter. Feet and hands must never cross cell boundaries. Preserve the other row's original placement rather than resizing the entire character.

Frame-to-frame acceptance: compare the lower body alone. The leg silhouettes must show contact / passing / opposite contact / opposite passing. Four almost identical extended-stride figures are a rejection, even if the hands, wrinkles or hair change. No code, bone deformation or procedural substitute art; deliver the finished raster sheet.
```
