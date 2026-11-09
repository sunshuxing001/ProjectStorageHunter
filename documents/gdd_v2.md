# 游戏技术规格说明书 (TDD) 与系统架构设计书 (GDD)

* **项目代号**：`Project-StorageHunter`
* **游戏全名**：*Storage Hunter: Clean & Flip*
* **版本号**：v1.1.0-AI-Enhanced (2.5D Isometric Pipeline)
* **目标分发平台**：CrazyGames / Poki (Web / WebGL 2.0 / HTML5)
* **核心技术栈**：
  * 前端渲染：Cocos Creator 3.8.x (TypeScript / 2.5D Dynamic Shader / 2D Box2D)
  * 美术管线：AI 双层同构渲染管线 (Midjourney / SD / ComfyUI + rembg 批处理)
  * 后端服务：Golang 1.22+ (Fiber v2 / GORM / pgx)
  * 存储架构：PostgreSQL 16 + Redis 7.2

---

## 目录
- [游戏技术规格说明书 (TDD) 与系统架构设计书 (GDD)](#游戏技术规格说明书-tdd-与系统架构设计书-gdd)
  - [目录](#目录)
  - [1. 系统总体状态机与生命周期设计](#1-系统总体状态机与生命周期设计)
  - [2. 前端渲染与核心玩法子系统规格 (2.5D 架构)](#2-前端渲染与核心玩法子系统规格-25d-架构)
    - [2.1 拍卖竞价引擎与 AI 状态机](#21-拍卖竞价引擎与-ai-状态机)
    - [2.2 2.5D 分层剥离与物理清障系统](#22-25d-分层剥离与物理清障系统)
    - [2.3 双层贴图对齐与 ASMR 动态擦除 Shader](#23-双层贴图对齐与-asmr-动态擦除-shader)
      - [Cocos Effect 2D 片段着色器规范 (custom-clean-2d.effect)](#cocos-effect-2d-片段着色器规范-custom-clean-2deffect)
      - [笔刷擦拭算法与性能防卡死机制：](#笔刷擦拭算法与性能防卡死机制)
    - [2.4 估值、议价与买家博弈算法](#24-估值议价与买家博弈算法)
  - [3. AI 美术资产工业化标准与生产规约](#3-ai-美术资产工业化标准与生产规约)
    - [3.1 双层同构资产生成协议 (Clean vs Dirty)](#31-双层同构资产生成协议-clean-vs-dirty)
      - [Step 1: 生成清洁版底图 (Clean Master)](#step-1-生成清洁版底图-clean-master)
      - [Step 2: 图生图生成像素级对齐污垢层 (Dirty Overlay)](#step-2-图生图生成像素级对齐污垢层-dirty-overlay)
    - [3.2 风格一致性控制与“防 AI 劣质感”红线](#32-风格一致性控制与防-ai-劣质感红线)
    - [3.3 自动化批处理资产管线](#33-自动化批处理资产管线)
  - [4. 数值体系与经济循环平衡模型](#4-数值体系与经济循环平衡模型)
    - [4.1 关卡阶梯数值规划](#41-关卡阶梯数值规划)
    - [4.2 经济衰减与破产保护机制（Anti-Stuck）](#42-经济衰减与破产保护机制anti-stuck)
  - [5. 弱联网“伪联机（Ghost System）”算法设计](#5-弱联网伪联机ghost-system算法设计)
  - [6. 广告变现与反作弊状态拦截机制](#6-广告变现与反作弊状态拦截机制)
    - [6.1 广告位技术契约（基于 CrazyGames SDK v2）](#61-广告位技术契约基于-crazygames-sdk-v2)
    - [6.2 客户端内存混淆与防篡改机制](#62-客户端内存混淆与防篡改机制)
  - [7. Golang 后端架构、数据库建模与 API 规范](#7-golang-后端架构数据库建模与-api-规范)
    - [7.1 后端物理拓扑图](#71-后端物理拓扑图)
    - [7.2 数据库 Schema 定义 (PostgreSQL DDL)](#72-数据库-schema-定义-postgresql-ddl)
    - [7.3 Golang 广告防刷核销核心实现 (Nonce-Window Pattern)](#73-golang-广告防刷核销核心实现-nonce-window-pattern)
  - [8. 研发实施阶段与验收标准 (Acceptance Criteria)](#8-研发实施阶段与验收标准-acceptance-criteria)

---

## 1. 系统总体状态机与生命周期设计

游戏客户端采用严格的有限状态机（FSM）驱动，生命周期完全受控：

```
[STATE_BOOT] ──(鉴权/拉取快照)──> [STATE_HUB_GARAGE] (车库大厅)
                                         │
     ┌───────────────────────────────────┘ (点击开启拍卖)
     ▼
[STATE_AUCTION] ──(流拍/主动放弃)──> [STATE_HUB_GARAGE]
     │ (竞拍获胜)
     ▼
[STATE_SEARCH_PEELING] (2.5D 分层拖拽剥离杂物)
     │ (核心宝物露头拾取)
     ▼
[STATE_RESTORATION] (双纹理 Mask 混合擦拭 / ASMR 交互)
     │ (完成度 >= 92% 或手动提前结算)
     ▼
[STATE_APPRAISAL_SALE] (买家议价售出 / 摆入展厅)
     │ (完成交易)
     ▼
[STATE_SYNC_PERSISTENCE] ──(HMAC-SHA256 异步落盘)──> [STATE_HUB_GARAGE]
```

---

## 2. 前端渲染与核心玩法子系统规格 (2.5D 架构)

### 2.1 拍卖竞价引擎与 AI 状态机
* **参数模型**：
  * $V_{est}$：仓库视觉预估价值（通过露出的物品给玩家的大致参考价）。
  * $V_{true}$：仓库内真实总价值（隐藏于杂物层下方的底层真实物品价值）。
  * $P_{bid}$：当前场上出价。
* **竞拍 AI 决策行为树 (Client-Side)**：
  每个 AI 挂载个性矩阵：$\text{Personality} = \{ \text{Aggression} \in [0.8, 1.5], \text{Patience} \in [2, 5], \text{Budget} = V_{est} \times \text{Random}(1.1, 1.6) \}$
  * 当出价更新后，AI 在 $\Delta t \in [0.8s, 2.2s]$ 随机延迟后决策：
    $$\text{If } P_{bid} + \text{Step} \le \text{Budget} \times \text{Aggression} \implies \text{Bid}(P_{bid} + \text{Step})$$
    $$\text{Else} \implies \text{Fold (弃牌)}$$
  * **X-Ray 激励广告点**：触发后，直接在 HUD 渲染出 $V_{true}$，并使顶层遮挡杂物半透明发光 5 秒。

### 2.2 2.5D 分层剥离与物理清障系统
为避免 3D 物理在 WebGL 端的高开销，采用 **2.5D 深度分层物理（Layered Peeling）**。

```
[Camera (Orthographic 2.5D View)]
    │
    ├── Layer 3: [Debris Top] (破旧棉被、废轮胎、碎纸箱 - 挂载 2D RigidBody)
    ├── Layer 2: [Debris Middle] (铁桶、烂木板、塑料筐 - 挂载 2D RigidBody)
    ├── Layer 1: [Target Relic] (目标翻新宝物 - 静态触发器 Trigger)
    └── Layer 0: [Warehouse Floor] (仓库斜视角静态底图)
```

* **交互物理规约**：
  * 使用 Cocos Creator 内置 Box2D (2D 物理系统)。
  * 玩家手指/鼠标划过表层杂物时，生成 2D 拖拽关节（MouseJoint）或施加线性冲量（Linear Impulse）：
    $$\vec{F} = \Delta \vec{P}_{drag} \times M_{mass} \times K_{impulse}$$
  * 当杂物被甩出屏幕边界感应区（Boundary Trigger）时，触发碎屑粒子，彻底调用 `node.destroy()` 释放节点显存。
  * 当顶层遮挡杂物被清除至露出宝物面积达 80% 时，宝物播放金色高光轮廓呼吸动画，点击后摄像机平滑推进进入翻新工坊（FOV 放大平移）。

### 2.3 双层贴图对齐与 ASMR 动态擦除 Shader
完全抛弃高风险的 3D UV 渲染，采用 **2D 像素同构双纹理混合 Shader**。

```
[Restoration Canvas (2D)]
   ├── Texture A (mainTex): AI 生成的高精极致干净贴图 (RGBA8888)
   ├── Texture B (dirtyTex): AI 严格像素对齐生成的生锈污垢贴图 (RGBA8888)
   └── Texture C (maskTex): 动态实时渲染的 Render Texture (单通道 R8 笔刷遮罩)
```

#### Cocos Effect 2D 片段着色器规范 (custom-clean-2d.effect)
```glsl
CCProgram sprite-fs %{
  precision highp float;
  #include <legacy/output>
  #include <builtin/internal/sprite-texture>

  in vec2 v_uv0;
  uniform sampler2D mainTex;   // 清洁状态贴图 (Clean Base)
  uniform sampler2D dirtyTex;  // 脏污状态贴图 (Dirty Overlay)
  uniform sampler2D maskTex;   // 笔刷渲染遮罩 (RenderTexture: R 通道 0.0=脏, 1.0=干净)

  uniform UniformConstants {
    vec4 shineColor;           // 抛光高光颜色 (HDR Golden)
    float shineIntensity;      // 高光强度
  };

  vec4 frag () {
    vec4 cleanColor = texture(mainTex, v_uv0);
    vec4 dirtyColor = texture(dirtyTex, v_uv0);
    float mask = texture(maskTex, v_uv0).r;

    // 核心双层像素线性混合
    vec4 finalColor = mix(dirtyColor, cleanColor, mask);

    // 沿擦除边缘产生动态扫光高亮 (Edge Highlight)
    float edge = smoothstep(0.85, 0.98, mask) * (1.0 - smoothstep(0.98, 1.0, mask));
    finalColor.rgb += edge * shineColor.rgb * shineIntensity;

    // 保留原始透明度通道 (保证道具边缘完全透明)
    finalColor.a = cleanColor.a;

    return CCFragOutput(finalColor);
  }
}%
```

#### 笔刷擦拭算法与性能防卡死机制：
1. **输入映射**：将触控点转换到道具 Sprite 的本地坐标系，标准化为 $[0, 1]$ 的 UV 坐标。
2. **离屏绘制**：在后台 $512 \times 512$ 的 `RenderTexture` 上使用模糊软笔刷绘制白色圆斑。
3. **低开销完成度统计**：
   * 严禁每帧使用 `readPixels()` 读取 GPU 显存。
   * **优化方案**：在 CPU 端映射一个 $16 \times 16$（共 256 格）的轻量布尔网格，根据鼠标划过的 UV 坐标同步标记对应网格为 `true`。
   * 当网格有效覆盖率突破 **92%** 时，判定擦洗完成，触发全屏光效并自动将 Mask 设为纯白。

### 2.4 估值、议价与买家博弈算法
* **最终价值公式**：
  $$V_{final} = V_{base} \times (1 + \text{RarityMultiplier}) \times \text{CleanlinessRatio} \times \text{ToolBonus}$$
* **买家议价机制**：
  * 3 名 AI 买家根据性格轮流出价（保守型 0.85x、投机型 0.7x 允许抬价、狂热型 1.2x）。
  * 激励视频特权买家：“Call Billionaire Buyer”，强制以 $3.0 \times V_{final}$ 收购。

---

## 3. AI 美术资产工业化标准与生产规约

为确保单人开发者能快速量产资产，且规避“AI 塑料味（AI Slop）”，所有道具必须遵循本生成协议。

### 3.1 双层同构资产生成协议 (Clean vs Dirty)
每个道具必须成对生成：**一张底物图（Clean）** 与 **一张完全像素对齐的污垢图（Dirty）**。

#### Step 1: 生成清洁版底图 (Clean Master)
* **Prompt 模板**：
  ```
  isometric 1980s retro {ITEM_NAME}, stylized 3D render, Pixar style, high quality clay material, warm cozy lighting from top-left 45 degree, ultra clean surface, vibrant colors, white solid background, studio product shot, 8k, no text, no decals, sharp focus --ar 1:1 --stylize 250
  ```

#### Step 2: 图生图生成像素级对齐污垢层 (Dirty Overlay)
* 将 Step 1 生成的高清图输入 Img2Img 模式（Denoising 强度固定在 **0.38 ~ 0.45**，保留几何边缘与轮廓不变）。
* **Prompt 模板**：
  ```
  heavily weathered, thick dried mud stains, rough iron rust, deep scratches, covered in cobwebs and grease, dusty surface, identical silhouette, identical perspective, identical lighting angle, no text --ar 1:1
  ```

### 3.2 风格一致性控制与“防 AI 劣质感”红线
开发人员在筛选生成素材时，必须执行三项一票否决制：
1. **透视锁定（Strict Isometric）**：所有资产必须严格保持 45 度俯视斜视角，禁止纯正面或平视透视。
2. **纯粹几何去文字（Zero Text Hallucination）**：Prompt 中必须携带 `no text, no letters, no typography`。若 AI 产生模糊仿造文字，必须在导图前在 Photoshop/Figma 中手动涂抹清理。
3. **固定光源（Global Illumination Rule）**：所有资产的光源一律设定为**左上方 45 度暖光打光**，确保所有物品堆在同一个仓库场景中时光影绝不出戏。

### 3.3 自动化批处理资产管线
生成图像后，由本地 Python 脚本自动流水线化处理：
```
[AI 生成原始图 (1024x1024 PNG)]
              │
              ▼
    [Python 自动处理脚本]
    1. rembg 库智能抠除白色背景，提取透明 Alpha 通道
    2. 对齐裁剪 (Auto-Crop) 至物体有效边界并保留 5% 边距
    3. 双线性降采样压缩为 512x512 (Web 优化尺寸)
    4. 自动生成 TinyPNG WebP 格式
              │
              ▼
[Cocos Creator 资源库: /assets/remote_bundle/tier_x/]
```

---

## 4. 数值体系与经济循环平衡模型

### 4.1 关卡阶梯数值规划

| 关卡等级                | 仓库门票 | 宝物基准估值        | 预期单局毛利       | 核心工具升级要求         | 对应广告收益预估                       |
| :---------------------- | :------- | :------------------ | :----------------- | :----------------------- | :------------------------------------- |
| **Tier 1 (平民车库)**   | $100     | $180 - $250         | $80 - $150         | 基础海绵、破旧钢丝球     | 启动期，少插屏                         |
| **Tier 2 (极客宅舍)**   | $500     | $900 - $1,400       | $400 - $900        | 工业除锈喷雾 Lv.1 ($800) | 插屏介入，透视广告点击率 ~35%          |
| **Tier 3 (猎人木屋)**   | $2,500   | $4,500 - $7,000     | $2,000 - $4,500    | 高压清洗机 Lv.1 ($4,000) | 核心变现区，买家翻倍点击率 ~50%        |
| **Tier 4 (好莱坞仓库)** | $10,000  | $20,000 - $35,000   | $10,000 - $25,000  | 超声波去垢机 ($15,000)   | 门票缺口极大，金币不足激励广告高频触发 |
| **Tier 5 (机密地堡)**   | $50,000  | $120,000 - $200,000 | $70,000 - $150,000 | 激光纳米抛光仪 ($80,000) | 终局目标，主要驱动展厅收集与炫耀       |

### 4.2 经济衰减与破产保护机制（Anti-Stuck）
* **破产触发线**：若玩家金币低于当前可选最低等级仓库的门票（$P_{wallet} < 100$）。
* **救济机制**：
  * UI 弹出“二叔的秘密信托基金”：看一次激励视频，立即获得 $3 \times \text{Tier 1 门票}$ 的启动金。
  * 拒绝看广告：进入“社区捡垃圾模式”（微型扫雷玩法，单局产出 $20 慢速积累）。

---

## 5. 弱联网“伪联机（Ghost System）”算法设计

为彻底规避网络延迟及多人物理状态同步的开销，采用**离线真实镜像（Ghost Simulation）**机制。

```
               [Golang 后端 (Ghost Producer)]
                             │
            定期从 PostgreSQL 活跃玩家库导出
            提取 Profile: {UUID, Name, Country, Avatar, Wealth}
                             │
                             ▼
                 [Redis ZSET / Hash 缓存池]
                             │
                             │ (客户端登录时批量下发 50 个真实玩家镜像)
                             ▼
               [客户端 Ghost 仿真执行器]
   ┌─────────────────────────┴─────────────────────────┐
   ▼                                                   ▼
[拍卖场模拟]                                       [全服排行榜模拟]
- 随机匹配 2 个真实玩家镜像头像/国旗               - 动态插值排名变化
- 根据其 Wealth 动态生成激进系数                   - 本地生成“某玩家刚刚完成了稀有翻新”
- 本地拟真网络延迟 (100~300ms 随机出价反馈)        的跑马灯广播
```

---

## 6. 广告变现与反作弊状态拦截机制

### 6.1 广告位技术契约（基于 CrazyGames SDK v2）

```typescript
export class AdManager {
    private static lastInterstitialTime: number = 0;
    private static readonly COOLDOWN_SECONDS: number = 180; // 严格执行 180s 冷却，防止被平台拒审

    public static showInterstitial(onComplete: () => void): void {
        const now = Date.now() / 1000;
        if (now - this.lastInterstitialTime < this.COOLDOWN_SECONDS) {
            onComplete();
            return;
        }

        Director.instance.pause();
        window.CrazyGames.SDK.ad.requestAd("midgame", {
            adStarted: () => console.log("Ad Started"),
            adFinished: () => {
                this.lastInterstitialTime = Date.now() / 1000;
                Director.instance.resume();
                onComplete();
            },
            adError: (error: any) => {
                Director.instance.resume();
                onComplete();
            }
        });
    }

    public static showRewarded(rewardType: string, onSuccess: () => void, onFail: () => void): void {
        Director.instance.pause();
        window.CrazyGames.SDK.ad.requestAd("rewarded", {
            adStarted: () => console.log("Rewarded Ad Triggered"),
            adFinished: () => {
                Director.instance.resume();
                onSuccess();
            },
            adError: (error: any) => {
                Director.instance.resume();
                // 若由于无广告填充导致错误，按合规要求仍发放保底奖励
                if (error && error.code === "NO_FILL") {
                    onSuccess();
                } else {
                    onFail();
                }
            }
        });
    }
}
```

### 6.2 客户端内存混淆与防篡改机制
* **内存数据防护**：
  $$\text{MaskedCoin} = \text{RealCoin} \oplus \text{SecretKey}$$
* **网络上报签名保护**：
  $$\text{Sign} = \text{Hex}(\text{HMAC-SHA256}(\text{Data} = \text{PlayerID} + \text{Version} + \text{Coins}, \text{Key} = \text{SessionKey}))$$

---

## 7. Golang 后端架构、数据库建模与 API 规范

### 7.1 后端物理拓扑图
```
[Client (WebGL 2.5D)] ──HTTPS──> [Cloudflare (CDN / SSL / WAF)]
                                       │
                                       ▼
                         [Golang Service (Fiber Framework)]
                         ├── Middleware (Recover, CORS, RateLimiter, JWT)
                         ├── /api/v1/auth (游客匿名注册与设备绑定)
                         ├── /api/v1/save (增量安全存档与版本锁)
                         ├── /api/v1/ad (时间窗口 Nonce 核销防刷)
                         └── /api/v1/ghost (获取伪联机池镜像)
                              │                   │
                              ▼                   ▼
                   [PostgreSQL 16 (Master)]   [Redis 7 (Leaderboards / Cache)]
```

### 7.2 数据库 Schema 定义 (PostgreSQL DDL)

```sql
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    nickname VARCHAR(32) NOT NULL DEFAULT 'Scrapper',
    country_code VARCHAR(8) NOT NULL DEFAULT 'US',
    coins BIGINT NOT NULL DEFAULT 500,
    truck_level INT NOT NULL DEFAULT 1,
    reputation_score INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE player_saves (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    save_version BIGINT NOT NULL DEFAULT 1,
    data_payload JSONB NOT NULL,
    hmac_signature VARCHAR(64) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE museum_items (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    item_id VARCHAR(64) NOT NULL,
    cleanliness_ratio NUMERIC(5, 2) NOT NULL,
    likes_count BIGINT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_coins ON users(coins DESC);
CREATE INDEX idx_museum_likes ON museum_items(likes_count DESC);
```

### 7.3 Golang 广告防刷核销核心实现 (Nonce-Window Pattern)

```go
package main

import (
	"context"
	"fmt"
	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"time"
)

var rdb *redis.Client

type ClaimAdRequest struct {
	TicketID   string `json:"ticket_id"`
	RewardType string `json:"reward_type"`
}

// 1. 发起广告前生成带时间戳的一次性 Ticket
func HandleAdTicket(c *fiber.Ctx) error {
	userId := c.Locals("user_id").(string)
	ticketId := uuid.New().String()

	key := fmt.Sprintf("ad_ticket:%s", ticketId)
	// 记录到 Redis，限制 120 秒内必须核销
	err := rdb.Set(context.Background(), key, fmt.Sprintf("%s:%d", userId, time.Now().Unix()), 120*time.Second).Err()
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"code": 500, "msg": "Redis Error"})
	}

	return c.JSON(fiber.Map{
		"code": 0,
		"data": fiber.Map{"ticket_id": ticketId},
	})
}

// 2. 看完广告后提交核销，严格校验耗时防 F12 作弊
func HandleAdClaim(c *fiber.Ctx) error {
	userId := c.Locals("user_id").(string)
	var req ClaimAdRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"code": 400, "msg": "Bad Request"})
	}

	key := fmt.Sprintf("ad_ticket:%s", req.TicketID)
	val, err := rdb.Get(context.Background(), key).Result()
	if err == redis.Nil {
		return c.Status(403).JSON(fiber.Map{"code": 403, "msg": "Invalid or Expired Ticket"})
	}

	var ticketUser string
	var startTime int64
	fmt.Sscanf(val, "%[^:]:%d", &ticketUser, &startTime)

	if ticketUser != userId {
		return c.Status(403).JSON(fiber.Map{"code": 403, "msg": "Ticket Owner Mismatch"})
	}

	// 耗时校验：激励广告时长正常在 15-30s，消耗耗时小于 10 秒直接判定为作弊
	elapsed := time.Now().Unix() - startTime
	if elapsed < 10 {
		return c.Status(403).JSON(fiber.Map{"code": 403, "msg": "Abnormal Ad Duration Detected"})
	}

	// 立即销毁凭证，防止重放攻击
	rdb.Del(context.Background(), key)

	// 根据发奖类型由服务端权威发放
	var rewardCoins int64 = 0
	switch req.RewardType {
	case "rescue_fund":
		rewardCoins = 300
	case "billionaire_sale":
		rewardCoins = 3600 // 3x 权威基准计算
	}

	return c.JSON(fiber.Map{
		"code": 0,
		"data": fiber.Map{
			"reward_type":   req.RewardType,
			"awarded_coins": rewardCoins,
		},
	})
}
```

---

## 8. 研发实施阶段与验收标准 (Acceptance Criteria)

开发过程必须严格按照 4 个迭代 Milestone 推进，通过技术门禁后方可进入下一阶段：

```
[Milestone 1: 2.5D 双层 Shader 与 ASMR 触感 (Week 1)]
 ├── 验收门禁 1.1: 512x512 动态双层 Shader 在 Chrome 模拟 4x CPU 降速下稳定 60FPS。
 ├── 验收门禁 1.2: CPU 端 16x16 降采样完成度计算误差 < 1.0%，无 GPU readPixels 卡顿。
 └── 验收门禁 1.3: 首包资源严格限制在 <= 8MB (依赖 2D WebP 极致压缩)。

[Milestone 2: 完整闭环与 AI 资产流水线 (Week 2)]
 ├── 验收门禁 2.1: 成功通过 AI 批处理流水线量产 15 套 2.5D 双层资产，画风统一无漂移。
 ├── 验收门禁 2.2: 2D Box2D 刚体分层拖拽剥离无穿模、离开屏幕边界时准确 destroy。
 └── 验收门禁 2.3: 完成 Tier 1 ~ Tier 3 关卡数值闭环，破产救济与激励视频完全打通。

[Milestone 3: Golang 弱联网与防刷校验 (Week 3)]
 ├── 验收门禁 3.1: 模拟前端 F12 恶意秒回调，Go 后端在耗时 < 10s 时 100% 拦截并返回 403。
 ├── 验收门禁 3.2: 浏览器断网/无痕模式下游戏不报异常，LocalStorage 优雅降级为内存运行。
 └── 验收门禁 3.3: 单节点压测 `/api/v1/save/sync` 接口 QPS 达到 10,000+，P99 延迟 < 15ms。

[Milestone 4: 平台接入与 SDK 合规审计 (Week 4)]
 ├── 验收门禁 4.1: Web Audio 自动播放拦截机制完备，必须有用户手势触发才能发声。
 ├── 验收门禁 4.2: 严格遵守 180s 插屏冷却；全屏/剧场/小窗全分辨率 Canvas 响应式无黑边拉伸。
 └── 验收门禁 4.3: 提交 CrazyGames 官方评审通道，首轮技术审查通过。
```
