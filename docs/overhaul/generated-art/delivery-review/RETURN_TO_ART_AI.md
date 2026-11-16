# 本批素材补交与返修

本次实际收到 50 张，原交付报告仍有 90 项 missing。请继续完成附件 `missing-prompts.jsonl` 中的 90 项任务；不要把“50 张已经生成”当作全部完成。

请保留现有 24 张干净藏品母图、6 张人物及可保留的写实场景，不要为了补交而重新生成这些母图。任何表面层继续以对应已交付的干净母图为锁定基准。

优先修正以下 7 项（完整 prompt 与修订要求在 `revision-prompts.jsonl`）：

1. `relic.mechanic.mud`、`relic.mechanic.corrosion`：图层含重新画过的按钮、卡座和旋钮，叠加后重影。最终层只能包含泥锈沉积，不能保留第二份收音机结构。
2. `relic.apollo.mud`：泥垢图层新增表盘、字母、数字和刻度。只加污渍，不能改变表盘、指针、表圈与表带。
3. `relic.aztec_mask.mud`、`relic.aztec_mask.corrosion`：眼睛、脸部、金饰结构被重画，叠加后重影。只交表面沉积层，隐藏该层后必须是完全相同的干净母图。
4. `fx.polish`：改为窄条材质反光在接触范围内扫过、增强、减弱、消失的 8 帧序列，不要固定半圆形气泡边缘。
5. `scene.locker_replica`：保持普通仓库的构图，主要互动位置留给游戏中的实际藏品；只在旁侧半遮盖道具的一角表现塑料合模线与廉价反射，不放完整巨型花瓶，不写真假结论。

另请对 `scene.warehouse`、`scene.museum`、`scene.clubhouse`、`scene.cover` 做风格复查：与已保留的工作台、柜台、藏品统一到真实材质、柔和光照，减少明显漫画描边。这 4 项是视觉一致性建议，不是文件损坏或尺寸不合格。

每个表面层交付时必须附上“干净母图 / 透明表面层 / 母图+表面层”的三联对比。若只能生成完整脏物品图，另存 `_composite.png` 并标记 `needs-layer-extraction`，不能将其硬抠一部分后标成 ready。不能用程序噪声或简单图形补画未完成素材。

文件名、目录、尺寸和图集顺序沿用原交接包。保留原始 PNG 的细节，游戏压缩预算在后处理阶段通过实际试压解决，不要把 PNG 原图强行压到几十 KB。

请更新 delivery-report.json，逐项准确记录 missing、generated、needs-review、needs-layer-extraction 或 ready；交付新文件包和新增/修改清单。
