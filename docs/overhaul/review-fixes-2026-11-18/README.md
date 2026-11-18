# CrazyGames 审核问题修复记录

日期：2026-11-18。对应[独立审核报告](../../reviews/crazygames-2026-11-18/REVIEW.md)中优先处理的六类问题。已修改游戏、重建单文件提交包，并完成本地 Chrome 验证。这里记录修复结果，不代表 CrazyGames 官方通过或真实设备验收。

## 修复结果

| 问题 | 本次修改 | 验证结果 |
| --- | --- | --- |
| 买断金额不透明（P1-01） | 按钮实时显示最终买断价；显示和扣款共用报价函数；资金不足时禁用按钮，B 键同样校验 | 三语言、竞争加价、点击/B 键、资金不足均通过；显示金额等于扣款 |
| 重开柜台重置议价（P1-02） | 为本轮藏品保存买家、基础估价、报价、耐心、轮次和成交状态；存档覆盖柜台关闭状态 | 失败、部分议价、成功报价均在重开/刷新/回大厅继续后保留；同笔结算不能重复收款 |
| 短屏操作与文字（P1-03） | 工坊缩放画布、横向工具条；升级和 Turbo 收入“更多工具与升级”；主操作至少 14px/44px；博物馆分区大按钮横向滚动；拍卖教学移至底部 | 360×540 画布为 200×200，海绵/刷子/抛光与鉴价同屏可点；三语言柜台主要动作通过点击命中检查；七尺寸三语言指标无重叠裁切 |
| SDK gameplay 事件（P1-04） | 互动议价和博物馆管理计入 gameplay；菜单、广告、最终结算停止；浏览器焦点变化只影响本地暂停/静音，不额外上报 stop | SDK 替身验证议价持续 playing、菜单停/恢复、焦点变化无多余事件；真实 Portal 待验 |
| 首载与解码（P1-05 的工程部分） | 48 张污层从 640² 压至 512²；保留完整透明注册边界；首载主动解码 97 张，其余污层按藏品加载；限制并发，移除重复清图预载，释放旧污层引用 | 单 HTML 17.06→13.81 MB；全部 143 张资源仍能解码；真实指针擦拭、旧污层快照迁移、刷新恢复通过；真机峰值内存待验 |
| 固定最优买家、误导线索（P2-01/02） | 典当偏好未认证实用品，画廊偏好艺术/工艺，VIP 偏好已认证 A/S；展示选中买家偏好和报价范围；手电提示描述当前实心货物/树脂接缝/废料；移除“看 NPC 情绪辨真伪”的提示 | 三种真实交易测试分别由典当、画廊、VIP 达成最高报价；三种仓内提示不同，门口标签明确说明封存、需要观察 |

另修复加载页语言与 SDK 语言不一致：浏览器 zh-CN、SDK en-US 时，游戏与加载标题统一为英语。

### 明确的交易规则

- **尚未尝试议价：** 可以返回继续修复，再鉴价得到新的基础估价。
- **已经提交过议价：** 本件报价与剩余耐心锁定；再修复、重开、读档均不刷新谈判机会。柜台显示“本件报价已锁定”。
- **已经选择出售或收藏：** 不能再打开鉴价入口改变处置；最终账本只结算一次。下一件藏品才开始新谈判。

报价范围以基础估价为 100%。普通实用藏品的典当最高 120%；艺术/工艺类画廊最高 128%；认证 A/S 的非艺术藏品 VIP 最高 124%，Rank 8 再加 6 个百分点。不同情境有不同最优买家，结果仍是可理解的规则判断。它解决了“VIP 在所有情境都占优”，并不代表已验证长期经济平衡或玩家留存。

## 包与性能

- 提交入口：[client/crazygames_build/index.html](../../../client/crazygames_build/index.html)，**13,809,870 bytes**（13.81 MB，约 13.17 MiB），较审核基线减少约 **19.0%**。
- ZIP：**9,697,876 bytes**；Basic 模式仍不请求广告，继续兼容 `storage-hunter.progress.v1`。
- SHA256：`9f7e23d3de1f3534370e7e746d5e84eb0966c78dc23f679e1ad3e0bb432cdcb7`。见[构建清单](build-manifest.json)。
- 首载主动解码 143→97 张；这些资源按宽×高×4 计算的 RGBA 像素体积由约 233.94→160.94 MiB。**这不是浏览器 RSS 或内存峰值**，也不含画布、编码字符串、音频及浏览器缓存。
- 保留单 HTML，因此所有编码资源仍随首包下载；按需解码降低的是启动处理与持有的图像引用。实际下载下降来自污层压缩，不能把延迟解码宣称为分包下载。
- 相同 10 Mbps / 80ms、本地无压缩 HTTP、隔离 Chrome 上下文、SDK 替身下，三次冷启动为 **11.540 / 11.533 / 11.536 秒，中位数 11.536 秒**；审核前单次为 14.405 秒。原始记录见 [visual-validation.json](visual-validation.json)，HTML 实际传输体积为 13,809,870 bytes。计时截止为 `progressReady` 且加载页标记 `done`，与原审核计时条件一致；不代表 CrazyGames CDN 或真机首载，也不是两组大样本性能对比。

## 可复查验证

- [完整回归：23 组通过](regression.json)，覆盖 Basic/Full 广告路径、收款去重、存档迁移、真实指针清理、各地区工序、全部资源和既有质量检查。
- [修复专项](validation.json)：显示/扣款一致，资金不足防护，谈判状态生命周期，三个买家有效情境，SDK 事件边界，旧污层引用释放，小屏实际点击和主按钮字号/高度。
- [指标截图](metrics/)：1280×720、1920×1080、907×510、800×450、390×844、844×390、360×540，英语/西语/中文、C/S 两种状态通过。
- [短屏工坊](workshop-360x540.png)、[短屏柜台](counter-360x540.png)、[短屏首局教学](fresh-360x540.png)、[博物馆分区](museum-360x540.png)、[保留的谈崩状态](failed-deal-retained.png)。柜台与博物馆截图通过 QA 检查点进入，不是新手自然通关记录。
- 横竖预览已按新包重新录制；[媒体检查](media-review/)与[媒体元数据](../media-validation.json)记录尺寸、时长与 MP4 样本表验证。

复现命令（项目根目录，需本地 Chrome、Python Playwright；视频录制需 macOS avconvert）：

```sh
python3 client/tools/pack_generated_art.py
python3 client/tools/check_js.py
python3 client/tools/build_crazygames.py
python3 client/tests/test_crazygames.py
python3 client/tests/review_fix_checks.py
python3 client/tools/inspect_overhaul.py --metrics-check --built --out docs/overhaul/review-fixes-2026-11-18/metrics
python3 client/tools/record_previews.py
python3 client/tools/inspect_overhaul.py --media-check --built --out docs/overhaul/review-fixes-2026-11-18/media-review
python3 client/tools/inspect_review_fixes.py
```

## 尚未由本地修复证明的事项

真实 Portal SDK/云存档、Android/iOS/App、4GB Chromebook 峰值内存、Edge/Safari、实体高刷新率和音频听感仍需对应环境验证。完整三局设备测试、陌生玩家 15–20 分钟盲测、长期经济与留存、封面 CTR 不应由本地脚本通过代替。

原报告关于前三局内容节奏、博物馆渐进陈列、封面候选和长期目标的建议属于后续产品迭代，本次没有把它们标记为已完成，也没有重新给出上线评分。
