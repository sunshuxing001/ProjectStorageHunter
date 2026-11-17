# CrazyGames 质量修订交付

本轮依据 [2026-11-17 审查](../quality-audit-2026-11-17/REVIEW.md) 修正已复现的交互与可读性问题。保持 Basic、单 HTML、v1 存档、24 件藏品、8 个街区与六处 Full 广告钩子。

## 已完成

- 快捷键过滤 Ctrl / Cmd / Alt 和按住重复事件；菜单、弹层和可编辑控件阻止竞拍误操作。菜单暂停玩法，开菜单/失焦/广告期间保险箱 QTE 暂停。
- 议价反馈由真实买家、基础价、成交额计算：画廊 +5% 不再显示 VIP +18%；谈崩显示实际 -16%。统一报价按钮，成交后锁定买家，刷新保留成交记录。声望 8 的 VIP 130% 边界改为整数比较。
- 次要导航、语言和背景音乐放入菜单；工坊扩大操作区，固定四种短工具名，补清晰用途说明；工具使用原生按钮与选中状态。
- 工坊、拍卖和柜台调整间距、字号、图片占比与主操作；关键按钮约 44px 起，短屏通过滚动完成操作。柜台层级覆盖导航，标题不再被遮住。
- 顶栏、场景边缘和弹层响应 SDK 四向安全区；短屏教学提示避开人物和出价操作。
- 擦拭路径每 8 个画布像素重采样，支持合并指针事件，消除相同轨迹因事件数量不同产生的清洁优势；泡沫播放沿用生成的帧素材。

## 验收证据

- `python3 client/tools/check_js.py`：通过。
- `python3 client/tools/build_crazygames.py`：通过，HTML **16,911,548 bytes**，ZIP **12,065,284 bytes**，单文件、Basic、内容检查通过。
- HTML SHA256：`7b62d268687a3a04c203845a3651f703f1c527b0d95c38f313734bab44e6b5e4`。
- `python3 client/tests/test_crazygames.py`：**23 项通过，exit 0**；包含原 22 项兼容回归，以及本轮缺陷回归。新 Check 23 覆盖修饰键/重复键、菜单暂停、三语言 15 种议价结果、成交锁定/刷新、真实指针采样与安全区。
- 相同路径的 12 / 60 / 144 次真实鼠标采样，泥/锈网格最大差值 **0**。这是输入采样实验，不代表实体高刷新率设备测试。
- 7 个项目视口完成布局回归，另保留原有官方尺寸用例；注入 top=32、right/left=44、bottom=24 安全区后操作区域实际避让。
- [浏览器结果](validation/browser-regression.json)、[缺陷专项测量](validation/quality-validation.json)、[构建清单](validation/build-manifest.json)。
- [修改后界面拼图](visuals/revision-sheet.jpg) 与 [28 张场景的测量结果](visuals/observations.json)。截图中的后期场景通过 QA 状态进入，不能据此推断真实通关时长或留存。

短屏测试改为滚动后确认按钮可达，同时保留触控尺寸和横向溢出断言；几何边界容许 1px 亚像素误差。菜单中的控件先打开菜单再测试，未删除原有 SDK、经济守恒或存档断言。

横竖版实机视频使用当前提交包重录，实际指针清洁，不强制完成或授予鉴定章；媒体参数见 [media-validation.json](../media-validation.json)。六张新污染层接入后的横竖视频已重录并通过时长、尺寸、非分片 MP4 检查。

## 外部图片交付

本轮收音机、铜潜水头盔、青花瓷瓶的泥层和腐蚀/矿物层共 **6 张已交付并通过素材验收**，无需重绘，已接入游戏；其他已验收资源沿用。见 [验收报告](art-review-pass1/REVIEW.md) 与 [256px 对比图](art-review-pass1/before-after-256.jpg)。

- 发给绘图 AI：[完整交接 ZIP](art-handoff-quality-pass1.zip)，包含九张定位参考、逐张英文提示词与机器清单。
- [可复制的说明及规格](art-handoff/README.md)；[全部提示词](art-handoff/ALL_PROMPTS.md)。
- 生成文件存入项目根目录 `output/imagegen/storage-hunter-quality-pass1/`。
- 全部 **1024×1024、8-bit RGBA、sRGB、真透明 PNG**；只画污染，必须与干净参考保持坐标配准。瓷器画矿物结垢，禁止金属锈；未污染部分与物体外部均透明。
- 素材清单现已指向新目录的六张已验收母图；旧母图保留。运行时六张 640×640 WebP 嵌入 sRGB 配置，Alpha 与缩放目标逐像素相同。
- 新图已嵌入最终 HTML；三件藏品在桌面和手机共六个实际指针擦拭用例通过。见 [接入报告](art-review-pass1/INTEGRATION.md) 和 [实机对比](visuals/deposit-integration-sheet.jpg)。
- 存档仅对这三件藏品升级污染层版本：旧位图由新图和原清洁网格重建，保留现金与进度；其他 21 件藏品维持既有版本。

## 仍待验证或后续优化

- 当前仍全量预解码 139 张图，首载/解码内存优化尚未实施。单 HTML 下延迟解码不会减少初始网络下载；待样板图验收后优先评估大污染层压缩与按需解码。
- 本轮是本地隔离 Chrome 和 SDK 替身验证；真实 Portal/SDK 云存档、Safari/Edge、Android/iOS/App、4GB Chromebook 与实体高刷新率输入仍需实测。
- 未上传或提交平台审核；本地验收通过不代表 CrazyGames 编辑审核通过。
