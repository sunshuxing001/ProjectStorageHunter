# 六张新污染层接入完成

已接入收音机、铜潜水头盔、青花瓷瓶各一张泥层和腐蚀/矿物层。清单指向 `output/imagegen/storage-hunter-quality-pass1/` 的已验收母图；原始旧图与本轮交付均保留。

- 六张运行时 WebP 为 640×640，共 606,716 bytes；嵌入 sRGB 配置，Alpha 与原坐标缩放结果逐像素相同，全部新文件字节已确认嵌入最终 HTML。见 [来源与嵌入验证](../validation/accepted-art-integration.json)。
- 这三件藏品使用 `generated-v3-quality-pass1` 表面版本。v1 存档及旧 generated-v3 位图安全迁移：保留现金和清洁网格，用新污染层恢复清理状态；当前新版本存档继续保留精确擦痕。其他 21 件藏品维持旧表面版本。
- 桌面 907×510、手机 390×844 对三件藏品共六次实际指针擦拭验收通过：污染 Alpha 减少，仍保留未擦区域，轮廓外污染为零，无运行异常。见 [实机对比](../visuals/deposit-integration-sheet.jpg) 和 [测量](../visuals/deposit-integration.json)。对比第三列使用 QA 清洁检查点，不代表自然完成耗时。
- JS 检查、单文件打包、预览重录、23 项完整浏览器回归全部 exit 0。新包 HTML 16,911,548 bytes，ZIP 12,065,284 bytes，Basic 和项目四条红线保持；[构建清单](../validation/build-manifest.json)、[完整回归](../validation/browser-regression.json)。
- 横竖版实机预览重录，时长约 17.5 秒，非分片 MP4；参数与哈希见 [媒体验证](../validation/media-validation.json)。

HTML SHA256：`7b62d268687a3a04c203845a3651f703f1c527b0d95c38f313734bab44e6b5e4`。

首载全量解码/内存优化以及真实平台和物理设备验收仍见 [质量修订交付](../README.md) 的后续事项。本轮接入未提交 CrazyGames 平台审核。
