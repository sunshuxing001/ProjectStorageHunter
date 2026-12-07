# H5 分发平台上线操作清单（Storage Hunter: Clean & Flip）

当前代码已完成多语言（`EN / ES / FR / DE / PT / 中文`）、复古拍卖行 UI 优化以及三平台独立 SDK 打包（位于 `client/dist_platforms/`）。

---

## 一、通用商店素材准备（3 家平台共用）

* **游戏名称**：`Storage Hunter: Clean & Flip`
* **英文简介**：
  > Outbid rivals in storage auctions, restore 60 relics in 2.5D, verify authenticity with X-Ray and UV tools, haggle at the counter, and build your Museum Gallery.
* **操作说明**：
  > Mouse / Touch: Drag to scrub, tap to bid, scan, and haggle.
* **美术素材**：
  * `512×512` 正方形图标（PNG / JPG）
  * `1280×720` 或 `800×600` 横版封面图（建议使用英文界面截图 + 标题）
  * `3~5` 张英文界面实机截图（拍卖行、工坊清理/紫光鉴伪、柜台砍价、博物馆展厅）

---

## 二、GamePix（50% 分成 · 无需改 ID · 最省事）

1. 注册并登录开发者后台：<https://www.gamepix.com/developers>
2. 新建游戏条目，填写标题、简介、分类及上传图标/截图。
3. 直接上传现成压缩包：`client/dist_platforms/gamepix/storage_hunter_gamepix.zip`（已内置 `gamepix.sdk.js`，无外链、无第三方 SDK）。
4. 填写 **€100 满额结算** 收款与税务信息，提交审核。

---

## 三、GameMonetize（45% 分成 · $30 即可提现 · 上线最快）

1. 注册并登录开发者后台：<https://gamemonetize.com/>
2. 点击 **Add Game** 创建游戏条目，复制后台分配的 **`Game ID`**。
3. 打开 `client/dist_platforms/gamemonetize/index.html`，将 `YOUR_GAMEMONETIZE_GAME_ID` 替换为你的真实 `Game ID`。
4. 将 `client/dist_platforms/gamemonetize/` 目录下的 `index.html`、`game.js`、`assets/`、`vendor/` 直接压缩为 `.zip`（**根目录直接包含 `index.html`**，不要多套一层文件夹，也不要打入 `README.txt`）。
5. 使用后台 **Verify Game** 工具自检 SDK 通过后提交审核，并在 Payment 绑定 **PayPal** 或 **USDT (ERC20)**。

---

## 四、GameDistribution / Azerion（33% 分成 · 欧洲渠道最广）

1. 注册并登录开发者后台：<https://gamedistribution.com/>
2. 新建游戏条目，填写元数据并上传商店图，复制后台分配的 **`gameId`**。
3. 打开 `client/dist_platforms/gamedistribution/index.html`，将 `YOUR_GAMEDISTRIBUTION_GAME_ID` 替换为你的真实 `gameId`。
4. 将 `client/dist_platforms/gamedistribution/` 目录下除 `README.txt` 外的所有文件直接压缩为 `.zip`（根目录直接包含 `index.html`）。
5. 在后台跑完插屏/激励广告 QA 自测并提交审核；在 Finance 页面补齐税务及 **PayPal (€50) / 银行电汇 (€100)** 收款信息。

---

## 五、快捷重打包命令（修改 `gameId` 或更新代码后）

```bash
python3 client/tools/build_platforms.py
```
