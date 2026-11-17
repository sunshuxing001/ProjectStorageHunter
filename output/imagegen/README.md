# 外部生成素材交付

`storage-hunter/` 保存外部 AI 交付的 PNG 母图与原始 `delivery-report.json`。2026-11-17 第四批收到 22 张更新，完整集仍为 140/140 项。第四轮未发现必须再次外包返工的问题。现已将 139 项接入游戏，封面用于提审媒体；运行时使用压缩衍生文件，母图与原始交付报告保持不变。

- 任务规格与完整提示词：[`docs/overhaul/generated-art/`](../../docs/overhaul/generated-art/START_HERE.txt)
- 游戏接入与验收：[`接入 REVIEW.md`](../../docs/overhaul/generated-art/integration-review/REVIEW.md)
- 最新静态复查结论：[`第四批 REVIEW.md`](../../docs/overhaul/generated-art/delivery-review-round4/REVIEW.md)
- 第三批历史报告：[`第三批 REVIEW.md`](../../docs/overhaul/generated-art/delivery-review-round3/REVIEW.md)
- 第三批历史返修包（本轮已复查）：[`art-review-feedback-round3.zip`](../../docs/overhaul/generated-art/delivery-review-round3/art-review-feedback-round3.zip)
- 第二批历史报告：[`第二批 REVIEW.md`](../../docs/overhaul/generated-art/delivery-review-round2/REVIEW.md)
- 第一批历史报告：[`第一批 REVIEW.md`](../../docs/overhaul/generated-art/delivery-review/REVIEW.md)

原始交付 ZIP 与已解压母图重复，因此不纳入版本控制。尺寸、透明通道与试压检查可在项目根目录运行：

```sh
python3 client/tools/audit_generated_art.py --out docs/overhaul/generated-art/delivery-review-round4
```

工具不会修改母图。ZIP 一致性检查仅在本地存在原始交付 ZIP 时执行；图像尺寸、alpha 和缺失项检查可直接使用仓库内母图。运行时映射与逐项哈希记录在 `docs/overhaul/generated-art/runtime-assets.json`；通过 `pack_generated_art.py` 更新衍生图，再按根目录计划第六节完成构建与浏览器验收。
