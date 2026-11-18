# 2026-11-18 当前版本复核

> 此文记录修正前 `8fd4aff` 与当时工作区的审计快照；下列未完成项随后已着手修正，当前交付结果请读 [修正与验收记录](../museum-walk-fixes/README.md)。本目录数据和图片保留为修正前证据。

结论：**本地功能回归通过，但问题尚未全部处理完，暂不能把当前交付标记为完成。** 新八帧素材确实已接入，四类游客均会迈步；仍存在交付缺文件、停走比例跳变、步态节奏和旧验收说明不一致的问题。

检查基线为 `main` 的 `8fd4aff`，加上工作区现有的未跟踪图片。没有修改游戏运行逻辑或原始美术。下文的“通过”指本地构建、SDK stub 和 Chrome 验证，不代表 CrazyGames 人工审核或真实平台预览已经通过。

## 已通过

- JS 检查、单文件构建、完整回归全部通过，23 组回归结果见 [regression.json](regression.json)。覆盖 SDK、静音/广告回调、存档兼容、结算防重复、交互、语言和布局等。
- 当前单文件 `17,055,582` 字节，小于红线 `18,874,368`；ZIP `12,160,047` 字节。构建仍是单 HTML、仅官方 SDK 外链、Basic 模式，构建记录见 [build-manifest.json](build-manifest.json)。
- 143 张运行图片可解码，四张新 walk 图集均为八帧。新素材不再是之前遭退回的旧四帧动作，母版逐帧数据见 [assets.json](assets.json)。
- 独立实机脚本检查七个要求视口，加上 `2560×1440`，共八视口：四类游客移动及换帧、脚底与落点误差小于 1 CSS 像素、左向镜像、停下后保留朝向、换回站立/拍照图、菜单及广告等待时暂停、页面横向不溢出，全部通过且无脚本错误。见 [browser-validation.json](browser-validation.json)。该脚底测量校验的是最低可见点；不能据此认定支撑脚完全不滑动。
- 实际录制证据：[四类游客行走 GIF](actual-all-walkers.gif)、[1280×720 实机图](museum-1280x720.webp)、[八帧运行素材对照](runtime-eight-poses.webp)。转场结束后才截取静态图。
- 按验收要求重录横竖版视频，分别为 `17.598s / 1920×1080 / 8,259,133 bytes`、`17.551s / 1080×1620 / 9,254,730 bytes`。均无 `moof` 分片且视频样本表非空；哈希和媒体数据见 [media-validation.json](media-validation.json)。

当前实测 bundle SHA256：`32006a59b819876d72d40aaf4847cf219088c0930ffe30912c7a94515ccfd917`。

## 仍需处理

### 1. 高优先级：远程交付缺少新图片

代码与 manifest 已经引用四张 `art_v3_visitor_*_walk.webp`，但本轮检查时四张文件均显示为 `??`，不在 HEAD 中。它们的 PNG 源目录 `output/imagegen/storage-hunter-museum-walk-rework/` 也未跟踪。已有本地文件掩盖了这一缺口；只拉取当前远程提交的环境没有这些资源。

复现检查：

```sh
git ls-tree -r --name-only HEAD client/assets/resources/items/generated
git status --short
```

第一条结果中不存在四张新 walk WebP。构建器 [build_crazygames.py](../../../client/tools/build_crazygames.py) 的 `_encode_generated_image` 在文件不存在时直接抛出 `FileNotFoundError`；打包脚本还依赖对应 PNG 母版。

建议：提交四张 WebP 和 manifest 所指的四张 PNG；确认原图哈希与 runtime-assets 记录一致，再在独立干净检出目录重建验证。不必把重复的 `delivery/` 副本和压缩包都作为运行依赖提交。本轮仅检查，未代替素材所有者暂存这些文件。

### 2. 中优先级：站立与行走的身体比例不连续

按当前运行 WebP 的 `alpha > 32` 可见轮廓测量，以人物容器高度 `216px` 换算：

| 人物 | 站立可见高度 | 行走可见高度 | 结果 |
| --- | --- | --- | --- |
| ochre / 赭色 | 124.88px | 130.50–132.75px | 起步可突然增高 5.62–7.88px |
| teal / 青色 | 130.50px | 130.50–132.75px | 有正常步态起伏，跨状态比例相对接近 |
| plum / 紫色 | 130.50px | 130.50–132.75px | 有正常步态起伏，跨状态比例相对接近 |
| sand / 沙色 | 126.00–130.50px | 130.50–132.75px | 从较低站姿切换时差值可达 6.75px，需区分姿态变化与缩放 |

数据见 [sprite-height-validation.json](sprite-height-validation.json)；[同一脚底基线的停走对比图](idle-walk-comparison.webp) 可见赭色人物头部/身体切换不连续。脚底对齐没有解决整个人物的比例差异。

建议：先校准 idle/walk 的身体、头部比例与落点。尤其赭色需要明确统一标准；若原图本身比例不一致，再提供针对该人物的局部返工要求，不必再次全套生成。不要逐帧把自然迈步造成的起伏强行拉成相同高度。

### 3. 中优先级：迈步虽生效，播放节奏和起停仍需打磨

[restoration_demo.html](../../../client/restoration_demo.html) 的 `animateMuseumVisitors` 使用 `44px/s` 普通速度、`54px/s` 推荐展品速度，循环距离 `body.offsetHeight * .385`，再据距离推进八帧。

容器高 `216px` 时，一个循环为 `83.16px`：普通速度仅约 **4.23 次姿势更新/秒**，推荐状态约 **5.20 次/秒**。普通状态单张姿势保持约 `236ms`，期间整个人物继续平移约 `10.40px`。这是姿势更新速率，不是浏览器渲染帧率。图集元数据的 `fps:8` 并没有参与这段手动选帧逻辑。

此外 `walking = moved > 0` 直接决定换图，任意动作相位都能瞬间切回站立，没有减速或收步过渡。当前代码将相位绑定距离，能避免静止后原地踏步，但不能据此声称没有支撑脚滑移。

建议：一起校准步幅、平移速度和换帧节奏；给起步/停车增加速度变化和收步相位。不要仅强制按 8fps 播放，否则可能产生新的步幅不匹配。用实际画面观察鞋底相对地面的运动，不能只断言 frame 数在变化。

### 4. 中优先级：旧专项验收与提交说明没有同步

- [museum-grounding/capture.py](../museum-grounding/capture.py) 第 59–63 行附近仍要求后三类人物完全不移动、帧号始终大于等于 4，属于上一版静止回退方案。它与当前“四类都走路”的设计冲突，不能再用作有效验收。本轮未直接执行该历史脚本，以免先覆盖旧证据再因过时断言失败；已用本目录独立脚本验证当前行为。
- [client/submission/README.md](../../../client/submission/README.md) 仍写 139 张图、旧构建和视频大小，第 65 行附近仍声称四套动作被拒、只有旧赭色行走，其余三类静止。这些结论已过时。
- 完整回归中的动画检查通过只能证明接线、移动、换图及暂停逻辑正确，不能证明步态自然。后续需要保留本轮发现的停走比例和步态节奏检查依据。

建议同步专项脚本与提交 README，并在新文档中引用本轮证据；保留历史报告时注明它们对应旧版本。

## 验证范围及后续顺序

已实际执行：

```sh
python3 client/tools/check_js.py
python3 client/tools/build_crazygames.py
python3 client/tests/test_crazygames.py
python3 client/tools/record_previews.py
python3 client/tools/inspect_overhaul.py --media-check --built --out docs/overhaul/audit-2026-11-18/media-review
python3 docs/overhaul/audit-2026-11-18/capture.py
python3 docs/overhaul/audit-2026-11-18/measure.py
```

建议收尾顺序：补齐 Git 素材交付 → 校准停走比例 → 调整步幅和起停 → 更新旧专项脚本与说明 → 干净检出后构建及完整回归。

提交说明里已有的低内存实机性能、真实 CrazyGames 账户/云存档隔离和平台预览检查，本轮仍未获得完成证据；本地测试不会把这些项目自动变成“已通过”。本轮没有重新宣称平台合规或已经提交审核。
