# 人物行走返工：更新为 4 张、每张 8 帧

2026-11-17 实录复核：棕衣人物也没有合格的左右腿交替，上一轮“3 张返工、棕衣可用”的判断撤回。此文件取代之前的四帧提示词。当前交付目录尚无新图。

交付目录仍为 `output/imagegen/storage-hunter-museum-walk-rework/`，使用新的 `_walk` 文件名，避免覆盖现有站立/拍照图集：

- `visitor_ochre_walk.png`
- `visitor_teal_walk.png`
- `visitor_plum_walk.png`
- `visitor_sand_walk.png`

规格：每张 **1024×768、sRGB、RGBA PNG、4列×2行、每格256×384**。八格全部是连续行走帧。现有站立/拍照图保留，不混入这次的行走图。把对应参考 PNG 和下面的提示词一起交给绘图 AI。

四张交付后需先播放一整轮、逐格检查支撑腿与摆动腿，再接入游戏并按支撑脚轨迹校准位移和帧速。仅验证帧号变化不算动作通过。当前游戏中的棕衣行走仍是旧图，本次没有宣称已经修好。

## visitor_ochre_walk.png

```text
Character: Man with short dark hair, an ochre/golden-brown jacket, light shirt, dark trousers and brown shoes.
Reference: output/imagegen/storage-hunter/visitor_ochre.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_ochre_walk.png

Create an eight-frame IN-PLACE walking cycle for the character in the attached reference sheet. Preserve the reference identity, face, hair, clothing, proportions, materials, lighting and right-facing slightly oblique side view. This is a new WALK-ONLY sheet; the game will retain the original idle/photo sheet separately.

Deliver one PNG, exactly 1024 x 768 pixels, sRGB, true RGBA transparency. Exactly 4 columns x 2 rows; each cell is 256 x 384 pixels. All 8 cells are WALK frames, in row-major order. No idle or camera poses. No grid lines, labels, text, watermark, floor, checkerboard, baked shadows or opaque background.

Use these eight distinct phases of ONE continuous gait:
0. Right-foot contact: right heel forward, left leg behind, left arm forward.
1. Right loading/down: weight settles onto the right foot; right knee flexes; left heel lifts and toes begin to leave the floor.
2. Right stance/left passing: right leg supports the body; left knee bends and passes the stance leg; left foot clearly clears the floor.
3. Right terminal stance/up: right heel rises; left leg swings forward and begins extending toward the next contact.
4. Left-foot contact: left heel forward, right leg behind, RIGHT arm forward. Near/far legs must exchange roles; do not redraw frame 0 with tiny clothing changes.
5. Left loading/down: weight settles onto the left foot; left knee flexes; right heel lifts.
6. Left stance/right passing: left leg supports the body; right knee bends and passes the stance leg; right foot clearly clears the floor.
7. Left terminal stance/up: left heel rises; right leg swings forward, ready to reconnect seamlessly to frame 0.

The pelvis stays near x=128 in every cell. Keep the body scale stable: head near y=82 and planted shoe sole at y=314. Ground-contact soles stay within 2 pixels of that baseline; airborne feet must rise above it. Allow only 2-4 pixels of natural pelvis/head bob. During each stance, the supporting foot travels backward relative to the centered body; during swing it bends and advances. Arms counter-swing with the legs. Keep both shoes visible, with the near leg's shading and identity consistent across the entire cycle. Do not slide the whole person across cells.

Preserve at least 12 transparent pixels at every cell boundary. Do not resize, re-center, change perspective, swap anatomy or change the face between frames. The last frame must lead into the first frame without a pose jump.

Acceptance: inspect the eight LOWER-BODY silhouettes side by side and preview them as a loop. All eight phases must read as consecutive locomotion. Frames 0 and 4 must visibly exchange the leading leg; frames 2 and 6 must exchange the supporting leg. Reject duplicated contact poses, almost identical extended-stride figures, moving wrinkles without joint motion, knee snapping, floating planted feet and a stance-to-contact jump. Return the finished raster art only.
```

## visitor_teal_walk.png

```text
Character: Woman with tied-back dark hair, a knee-length dark teal coat, dark trousers and dark shoes.
Reference: output/imagegen/storage-hunter/visitor_teal.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_teal_walk.png

Create an eight-frame IN-PLACE walking cycle for the character in the attached reference sheet. Preserve the reference identity, face, hair, clothing, proportions, materials, lighting and right-facing slightly oblique side view. This is a new WALK-ONLY sheet; the game will retain the original idle/photo sheet separately.

Deliver one PNG, exactly 1024 x 768 pixels, sRGB, true RGBA transparency. Exactly 4 columns x 2 rows; each cell is 256 x 384 pixels. All 8 cells are WALK frames, in row-major order. No idle or camera poses. No grid lines, labels, text, watermark, floor, checkerboard, baked shadows or opaque background.

Use these eight distinct phases of ONE continuous gait:
0. Right-foot contact: right heel forward, left leg behind, left arm forward.
1. Right loading/down: weight settles onto the right foot; right knee flexes; left heel lifts and toes begin to leave the floor.
2. Right stance/left passing: right leg supports the body; left knee bends and passes the stance leg; left foot clearly clears the floor.
3. Right terminal stance/up: right heel rises; left leg swings forward and begins extending toward the next contact.
4. Left-foot contact: left heel forward, right leg behind, RIGHT arm forward. Near/far legs must exchange roles; do not redraw frame 0 with tiny clothing changes.
5. Left loading/down: weight settles onto the left foot; left knee flexes; right heel lifts.
6. Left stance/right passing: left leg supports the body; right knee bends and passes the stance leg; right foot clearly clears the floor.
7. Left terminal stance/up: left heel rises; right leg swings forward, ready to reconnect seamlessly to frame 0.

The pelvis stays near x=128 in every cell. Keep the body scale stable: head near y=82 and planted shoe sole at y=314. Ground-contact soles stay within 2 pixels of that baseline; airborne feet must rise above it. Allow only 2-4 pixels of natural pelvis/head bob. During each stance, the supporting foot travels backward relative to the centered body; during swing it bends and advances. Arms counter-swing with the legs. Keep both shoes visible, with the near leg's shading and identity consistent across the entire cycle. Do not slide the whole person across cells.

Preserve at least 12 transparent pixels at every cell boundary. Do not resize, re-center, change perspective, swap anatomy or change the face between frames. The last frame must lead into the first frame without a pose jump.

Acceptance: inspect the eight LOWER-BODY silhouettes side by side and preview them as a loop. All eight phases must read as consecutive locomotion. Frames 0 and 4 must visibly exchange the leading leg; frames 2 and 6 must exchange the supporting leg. Reject duplicated contact poses, almost identical extended-stride figures, moving wrinkles without joint motion, knee snapping, floating planted feet and a stance-to-contact jump. Return the finished raster art only.
```

## visitor_plum_walk.png

```text
Character: Older woman with short grey hair, glasses, a muted plum/charcoal jacket, dark trousers and low shoes.
Reference: output/imagegen/storage-hunter/visitor_plum.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_plum_walk.png

Create an eight-frame IN-PLACE walking cycle for the character in the attached reference sheet. Preserve the reference identity, face, hair, clothing, proportions, materials, lighting and right-facing slightly oblique side view. This is a new WALK-ONLY sheet; the game will retain the original idle/photo sheet separately.

Deliver one PNG, exactly 1024 x 768 pixels, sRGB, true RGBA transparency. Exactly 4 columns x 2 rows; each cell is 256 x 384 pixels. All 8 cells are WALK frames, in row-major order. No idle or camera poses. No grid lines, labels, text, watermark, floor, checkerboard, baked shadows or opaque background.

Use these eight distinct phases of ONE continuous gait:
0. Right-foot contact: right heel forward, left leg behind, left arm forward.
1. Right loading/down: weight settles onto the right foot; right knee flexes; left heel lifts and toes begin to leave the floor.
2. Right stance/left passing: right leg supports the body; left knee bends and passes the stance leg; left foot clearly clears the floor.
3. Right terminal stance/up: right heel rises; left leg swings forward and begins extending toward the next contact.
4. Left-foot contact: left heel forward, right leg behind, RIGHT arm forward. Near/far legs must exchange roles; do not redraw frame 0 with tiny clothing changes.
5. Left loading/down: weight settles onto the left foot; left knee flexes; right heel lifts.
6. Left stance/right passing: left leg supports the body; right knee bends and passes the stance leg; right foot clearly clears the floor.
7. Left terminal stance/up: left heel rises; right leg swings forward, ready to reconnect seamlessly to frame 0.

The pelvis stays near x=128 in every cell. Keep the body scale stable: head near y=82 and planted shoe sole at y=314. Ground-contact soles stay within 2 pixels of that baseline; airborne feet must rise above it. Allow only 2-4 pixels of natural pelvis/head bob. During each stance, the supporting foot travels backward relative to the centered body; during swing it bends and advances. Arms counter-swing with the legs. Keep both shoes visible, with the near leg's shading and identity consistent across the entire cycle. Do not slide the whole person across cells.

Preserve at least 12 transparent pixels at every cell boundary. Do not resize, re-center, change perspective, swap anatomy or change the face between frames. The last frame must lead into the first frame without a pose jump.

Acceptance: inspect the eight LOWER-BODY silhouettes side by side and preview them as a loop. All eight phases must read as consecutive locomotion. Frames 0 and 4 must visibly exchange the leading leg; frames 2 and 6 must exchange the supporting leg. Reject duplicated contact poses, almost identical extended-stride figures, moving wrinkles without joint motion, knee snapping, floating planted feet and a stance-to-contact jump. Return the finished raster art only.
```

## visitor_sand_walk.png

```text
Character: Man with dark hair, a long sand/tan coat over dark clothing, dark trousers and dark shoes.
Reference: output/imagegen/storage-hunter/visitor_sand.png
Output: output/imagegen/storage-hunter-museum-walk-rework/visitor_sand_walk.png

Create an eight-frame IN-PLACE walking cycle for the character in the attached reference sheet. Preserve the reference identity, face, hair, clothing, proportions, materials, lighting and right-facing slightly oblique side view. This is a new WALK-ONLY sheet; the game will retain the original idle/photo sheet separately.

Deliver one PNG, exactly 1024 x 768 pixels, sRGB, true RGBA transparency. Exactly 4 columns x 2 rows; each cell is 256 x 384 pixels. All 8 cells are WALK frames, in row-major order. No idle or camera poses. No grid lines, labels, text, watermark, floor, checkerboard, baked shadows or opaque background.

Use these eight distinct phases of ONE continuous gait:
0. Right-foot contact: right heel forward, left leg behind, left arm forward.
1. Right loading/down: weight settles onto the right foot; right knee flexes; left heel lifts and toes begin to leave the floor.
2. Right stance/left passing: right leg supports the body; left knee bends and passes the stance leg; left foot clearly clears the floor.
3. Right terminal stance/up: right heel rises; left leg swings forward and begins extending toward the next contact.
4. Left-foot contact: left heel forward, right leg behind, RIGHT arm forward. Near/far legs must exchange roles; do not redraw frame 0 with tiny clothing changes.
5. Left loading/down: weight settles onto the left foot; left knee flexes; right heel lifts.
6. Left stance/right passing: left leg supports the body; right knee bends and passes the stance leg; right foot clearly clears the floor.
7. Left terminal stance/up: left heel rises; right leg swings forward, ready to reconnect seamlessly to frame 0.

The pelvis stays near x=128 in every cell. Keep the body scale stable: head near y=82 and planted shoe sole at y=314. Ground-contact soles stay within 2 pixels of that baseline; airborne feet must rise above it. Allow only 2-4 pixels of natural pelvis/head bob. During each stance, the supporting foot travels backward relative to the centered body; during swing it bends and advances. Arms counter-swing with the legs. Keep both shoes visible, with the near leg's shading and identity consistent across the entire cycle. Do not slide the whole person across cells.

Preserve at least 12 transparent pixels at every cell boundary. Do not resize, re-center, change perspective, swap anatomy or change the face between frames. The last frame must lead into the first frame without a pose jump.

Acceptance: inspect the eight LOWER-BODY silhouettes side by side and preview them as a loop. All eight phases must read as consecutive locomotion. Frames 0 and 4 must visibly exchange the leading leg; frames 2 and 6 must exchange the supporting leg. Reject duplicated contact poses, almost identical extended-stride figures, moving wrinkles without joint motion, knee snapping, floating planted feet and a stance-to-contact jump. Return the finished raster art only.
```
