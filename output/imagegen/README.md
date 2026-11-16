# 外部生成素材交付

`storage-hunter/` 保存外部 AI 交付的 PNG 母图与原始 `delivery-report.json`，目前为 50/140 项，仍缺 90 项。这些图片尚未接入游戏，不代表全部验收通过。

- 任务规格与完整提示词：[`docs/overhaul/generated-art/`](../../docs/overhaul/generated-art/START_HERE.txt)
- 检查结论：[`REVIEW.md`](../../docs/overhaul/generated-art/delivery-review/REVIEW.md)
- 返修包：[`art-review-feedback.zip`](../../docs/overhaul/generated-art/delivery-review/art-review-feedback.zip)

原始交付 ZIP 与已解压母图重复，因此不纳入版本控制。尺寸、透明通道与试压检查可在项目根目录运行：

```sh
python3 client/tools/audit_generated_art.py
```

工具不会修改母图。ZIP 一致性检查仅在本地存在原始交付 ZIP 时执行；图像尺寸、alpha 和缺失项检查可直接使用仓库内母图。游戏仍使用已通过回归检查的现有资源，后续接入新图后需重新执行根目录计划第六节的完整验收。
