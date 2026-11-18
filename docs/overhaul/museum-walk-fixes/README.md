# 博物馆游客收尾修正（2026-11-18）

已处理上轮审计的四项问题：素材未进 Git、站立/行走比例跳变、步态与起停节奏、过时验收与提交说明。本轮使用现有交付图片，未重绘、扭曲四肢或生成替代特效，不需要额外美术交付。

## 修改与实际画面

- 四类游客的八帧 PNG 母版、参考 GIF、逐帧交付数据及对应 WebP 随代码提交；压缩包和 `delivery/` 是重复副本，已明确忽略。所有源图保持原始哈希，143 张运行图片仍由原有 manifest 管理。
- 从透明轮廓读取人物高度，以行走第 0 帧与站立第 4 帧确定整张 idle/photo 图集的统一缩放。赭色人物之前站立可见高度为 `124.875px`，现在约 `131.623px`，与其行走参考 `131.625px` 对齐；不再在两张图集之间突然放大。其他角色也按各自参考校准，原有呼吸、前倾与迈步起伏保留。
- 以约 `83.16px/s` 普通巡航速度与 `83.16px` 参考循环距离匹配八帧动作；推荐展品状态巡航约 `91.48px/s`。路线会微调步幅，让人物在目的地以 passing 第 2/6 帧收步。巡航姿势更新约 8 次/秒，具体随路线长度微调；不再以 `44px/s` 慢速横移而每秒仅换约 4.2 次姿势。
- 起步加速 `180ms`、停车减速 `240ms`，短路线自动缩短加减速阶段；到达后短暂停留收步姿势 `120ms` 再站定。路线终点速度为零，菜单与广告等待会冻结路线时间、位置和相位，暂停后不会跳过动作。
- 原博物馆专项脚本已成为当前工具的兼容入口，不再断言三类游客必须原地不动。提交 README、提审模板与历史报告入口已同步。

[实际四类游客行走](actual-all-walkers.gif) · [实际起步与停车](start-stop.gif) · [起停逐帧对照](start-stop-contact-sheet.webp) · [桌面画面](museum-1280x720.webp) · [手机画面](museum-390x844.webp)

这仍是八帧图片动画，不能据此称为连续骨骼动画或绝对零足部滑移；本轮修正的是可量化的比例、播放节奏及起停问题。保留 [修正前审计](../audit-2026-11-18/README.md) 供比较。

## 验证

- JS 语法和单文件构建通过；HTML `17,059,324 bytes`，ZIP `12,161,033 bytes`，仍低于 `18,874,368 bytes` 红线，仅外链官方 SDK，保持 Basic 模式与 v1 存档兼容。
- 完整浏览器回归 23 组通过，见 [regression.json](regression.json)。
- 八视口专项通过：`1280×720`、`1920×1080`、`907×510`、`800×450`、`390×844`、`844×390`、`360×540`、`2560×1440`。四类游客均覆盖八个行走姿势，脚底误差小于 1px，站立参考高度误差小于 0.1px，终点准确、速度归零、收步相位正确、左右朝向和拍照正常、菜单/广告暂停不推进路线、无横向溢出、无脚本错误。见 [validation.json](validation.json)。
- 另验证 `0.1 / 5 / 65 / 190 / 1330px` 的双向路线，并以 `30 / 60 / 144Hz` 采样，检查位移单调、无越界、起点和终点速度为零。见 [route-validation.json](route-validation.json)。
- 最终横竖视频已重录：`17.547s / 1920×1080 / 8,327,843 bytes`、`17.565s / 1080×1620 / 8,207,107 bytes`。均为非分片 MP4，样本表有效；媒体检查工具现在直接记录 SHA256、分片数与样本数，防止后续重录遗漏元数据更新。见 [media-validation.json](media-validation.json)。

构建 SHA256：`ab786b48d6e15cb9a18e5bb729ef6c5f2945dde6ef93c7194be011e6ae214573`。

运行方式：

```sh
python3 client/tools/pack_generated_art.py
python3 client/tools/check_js.py
python3 client/tools/build_crazygames.py
python3 client/tools/record_previews.py
python3 client/tests/test_crazygames.py
python3 client/tools/check_museum_walk.py
python3 client/tools/inspect_overhaul.py --media-check --built --out docs/overhaul/museum-walk-fixes/media-review
```

独立检出构建结果记录在 [clean-checkout.json](clean-checkout.json)。本轮本地验证使用 SDK stub；真实 CrazyGames 平台预览、账户/云存档隔离及低内存实机检查仍按提交说明执行，没有把本地回归当作平台人工审核通过。
