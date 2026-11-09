# 游戏技术规格说明书 (TDD) 与系统架构设计书 (GDD)

* **项目代号**：`Project-StorageHunter`
* **游戏全名**：*Storage Hunter: Clean & Flip*
* **目标分发平台**：CrazyGames / Poki (Web / WebGL 2.0 / HTML5)
* **核心技术栈**：
  * 前端引擎：Cocos Creator 3.8.x (TypeScript)
  * 后端语言与框架：Golang 1.22+ (Fiber v2 / GORM / pgx)
  * 持久化与缓存：PostgreSQL 16 + Redis 7.2
* **文档版本**：v1.0.0-Production-Ready

---

## 目录
- [游戏技术规格说明书 (TDD) 与系统架构设计书 (GDD)](#游戏技术规格说明书-tdd-与系统架构设计书-gdd)
  - [目录](#目录)
  - [1. 系统总体状态机与循环设计](#1-系统总体状态机与循环设计)
  - [2. 前端渲染与核心玩法子系统规格](#2-前端渲染与核心玩法子系统规格)
    - [2.1 拍卖竞价引擎与 AI 状态机](#21-拍卖竞价引擎与-ai-状态机)
    - [2.2 物理挖掘与垃圾清障系统](#22-物理挖掘与垃圾清障系统)
    - [2.3 动态污渍擦除与 ASMR 翻新 Shader 架构](#23-动态污渍擦除与-asmr-翻新-shader-架构)
      - [Shader 核心混合逻辑 (Cocos Effect 片段代码规范)](#shader-核心混合逻辑-cocos-effect-片段代码规范)
      - [笔刷擦拭算法与性能防卡死机制：](#笔刷擦拭算法与性能防卡死机制)
    - [2.4 估值、议价与买家博弈算法](#24-估值议价与买家博弈算法)
  - [3. 数值体系与经济循环平衡模型](#3-数值体系与经济循环平衡模型)
    - [3.1 关卡阶梯数值规划](#31-关卡阶梯数值规划)
    - [3.2 经济衰减与破产保护机制（Anti-Stuck）](#32-经济衰减与破产保护机制anti-stuck)
  - [4. 弱联网“伪联机（Ghost System）”算法设计](#4-弱联网伪联机ghost-system算法设计)
  - [5. 广告变现与反作弊状态拦截机制](#5-广告变现与反作弊状态拦截机制)
    - [5.1 广告位技术契约（基于 CrazyGames SDK v2）](#51-广告位技术契约基于-crazygames-sdk-v2)
    - [5.2 反作弊：客户端状态签名保护](#52-反作弊客户端状态签名保护)
  - [6. Golang 后端架构、数据库建模与 API 规范](#6-golang-后端架构数据库建模与-api-规范)
    - [6.1 后端物理拓扑图](#61-后端物理拓扑图)
    - [6.2 数据库 Schema 定义 (PostgreSQL DDL)](#62-数据库-schema-定义-postgresql-ddl)
    - [6.3 RESTful API 契约规范](#63-restful-api-契约规范)
      - [1. 匿名启动与登录鉴权](#1-匿名启动与登录鉴权)
      - [2. 云存档增量同步接口](#2-云存档增量同步接口)
      - [3. Ghost 镜像池获取接口](#3-ghost-镜像池获取接口)
    - [6.4 Golang 核心服务实现示例 (Fiber + PostgreSQL)](#64-golang-核心服务实现示例-fiber--postgresql)
  - [7. 研发实施阶段与验收标准 (Acceptance Criteria)](#7-研发实施阶段与验收标准-acceptance-criteria)
    - [一、 核心底座：内容工业化扩展管线（零代码发新内容）](#一-核心底座内容工业化扩展管线零代码发新内容)
      - [1. 远端动态分包架构（解决 Web 包体限制）](#1-远端动态分包架构解决-web-包体限制)
      - [2. 通用物品定义契约（Item Definition Schema）](#2-通用物品定义契约item-definition-schema)
    - [二、 玩法纵向扩展（从“单纯清洗”到“深度博弈”）](#二-玩法纵向扩展从单纯清洗到深度博弈)
      - [1. 真伪鉴定系统（Appraisal: Real vs. Counterfeit）](#1-真伪鉴定系统appraisal-real-vs-counterfeit)
      - [2. 碎片收集与蓝图组装系统（Blueprint Assembly）](#2-碎片收集与蓝图组装系统blueprint-assembly)
      - [3. 进阶翻新工序扩展（工坊工具升级）](#3-进阶翻新工序扩展工坊工具升级)
    - [三、 元循环系统（沉浸式长线养成与资产消耗）](#三-元循环系统沉浸式长线养成与资产消耗)
      - [1. 自建当铺/二手店装潢（Shop Customization）](#1-自建当铺二手店装潢shop-customization)
      - [2. 载具与车库进阶（Truck Evolution）](#2-载具与车库进阶truck-evolution)
    - [四、 Golang 后端运营支撑（LiveOps 动态系统）](#四-golang-后端运营支撑liveops-动态系统)
      - [1. 动态限时活动（Weekly Themed Events）](#1-动态限时活动weekly-themed-events)
      - [2. 异步二手跳蚤市场（Player-to-Player Ghost Market）](#2-异步二手跳蚤市场player-to-player-ghost-market)
    - [五、 推荐的后续版本迭代路线图 (Roadmap)](#五-推荐的后续版本迭代路线图-roadmap)
    - [一、 奖励什么东西？（把广告包装成“特权与爽点”）](#一-奖励什么东西把广告包装成特权与爽点)
    - [二、 前端回调的完整生命周期与异常保护](#二-前端回调的完整生命周期与异常保护)
      - [极易踩坑的边缘情况（Edge Cases）处理：](#极易踩坑的边缘情况edge-cases处理)
    - [三、 防作弊闭环（Golang 后端怎么校验？）](#三-防作弊闭环golang-后端怎么校验)
      - [校验时序图：](#校验时序图)
      - [Golang 核心校验接口实现：](#golang-核心校验接口实现)
    - [四、 总结与执行规范](#四-总结与执行规范)
    - [盲区一：平台审核的“一票否决项”（Poki/CrazyGames 最常见的拒审原因）](#盲区一平台审核的一票否决项pokicrazygames-最常见的拒审原因)
    - [盲区二：数据埋点与漏斗体系（没有数据 = 盲人开车）](#盲区二数据埋点与漏斗体系没有数据--盲人开车)
    - [盲区三：端上存储与容灾降级（IndexedDB vs LocalStorage）](#盲区三端上存储与容灾降级indexeddb-vs-localstorage)
    - [盲区四：WebGL 性能预算红线（防止低端机发烫、卡顿被弃）](#盲区四webgl-性能预算红线防止低端机发烫卡顿被弃)
    - [盲区五：合规与隐私协议（GDPR / COPPA）](#盲区五合规与隐私协议gdpr--coppa)
    - [我们的后续推进方式](#我们的后续推进方式)

---

## 1. 系统总体状态机与循环设计

游戏客户端采用严格的有限状态机（FSM）驱动，禁止跨生命周期调用。

```
[STATE_BOOT] ──(拉取玩家数据/鉴权)──> [STATE_HUB_GARAGE] (车库大厅)
                                             │
      ┌──────────────────────────────────────┘ (点击进入拍卖)
      ▼
[STATE_AUCTION] ──(流拍/放弃)──> [STATE_HUB_GARAGE]
      │ (竞拍成功)
      ▼
[STATE_SEARCH_PHYSICS] (物理翻找宝物)
      │ (核心物品提取完毕)
      ▼
[STATE_RESTORATION] (多通道 Shader 交互除锈/抛光)
      │ (物品完整度达到阈值或放弃)
      ▼
[STATE_APPRAISAL_SALE] (议价出售 / 放入展厅)
      │ (交易结算完成)
      ▼
[STATE_SYNC_PERSISTENCE] ──(异步数据落盘)──> [STATE_HUB_GARAGE]
```

---

## 2. 前端渲染与核心玩法子系统规格

### 2.1 拍卖竞价引擎与 AI 状态机
竞拍采用盲盒概率机制，每次拍卖提供 1 个仓库，内部生成物品由服务端/客户端种子（Seed）确定。

* **参数定义**：
  * $V_{est}$：仓库视觉预估价值（通过露出的物品给玩家的大致参考价）。
  * $V_{true}$：仓库内真实总价值（包含隐藏暗格的真正高价值物品）。
  * $P_{bid}$：当前场上出价。
* **竞拍 AI 决策行为树 (Client-Side)**：
  每个 AI 实例挂载独立的性格特征矩阵：
  $$\text{Personality} = \{ \text{Aggression} \in [0.8, 1.5], \text{Patience} \in [2, 5], \text{Budget} = V_{est} \times \text{Random}(1.1, 1.6) \}$$
  * **出价决策公式**：
    当玩家出价后，AI 在 $\Delta t \in [0.8s, 2.2s]$ 的随机延迟后评估：
    $$\text{If } P_{bid} + \text{Step} \le \text{Budget} \times \text{Aggression} \implies \text{Bid}(P_{bid} + \text{Step})$$
    $$\text{Else} \implies \text{Fold (弃牌)}$$
  * **X-Ray 激励广告插入点**：
    激活后调用全屏后处理 Shader（描边发光 + Alpha 穿透），直接在 HUD 渲染出 $V_{true}$，并高亮隐藏宝物位置，持续 5 秒。

### 2.2 物理挖掘与垃圾清障系统
* **物理世界规格**：
  * 使用 Cocos Creator 内置 Ammo.js (Bullet 物理引擎) 或 2D Box2D。
  * 碰撞体层级划分（Collision Matrix）：
    * Layer 0: `Default`（地面、墙壁）
    * Layer 1: `Debris`（破轮胎、烂纸箱、泡沫颗粒）
    * Layer 2: `Treasure`（目标核心翻新物）
* **交互动力学**：
  * 玩家手指/鼠标划过屏幕时，生成从屏幕空间到世界空间的射线（Raycast），命中物体施加冲量（Impulse）：
    $$\vec{F} = \vec{D}_{drag} \times M_{mass} \times K_{impulse}$$
  * 清除判定：当杂物离开仓库门边界触发器（Trigger Volume）时，播放消散粒子，释放刚体内存（`destroy()`），降低 DrawCall。

### 2.3 动态污渍擦除与 ASMR 翻新 Shader 架构
采用 **动态贴图遮罩（Dynamic Mask Blending via Render Texture）** 技术。

```
[Base Item Model] (3D Mesh 或 2D 精灵)
   ├── Material (Custom PBR / Unlit Surface)
   │     ├── _MainTex: 清洁后的高光金属纹理 (Albedo + Roughness)
   │     ├── _DirtyTex: 锈迹/油污贴图 (Diffuse + Normal)
   │     └── _MaskTex: 动态 Render Texture (单通道灰度 R8)
   └── Interactive Brush System (笔刷投射)
```

#### Shader 核心混合逻辑 (Cocos Effect 片段代码规范)
```glsl
CCProgram custom-fs %{
  precision highp float;
  #include <legacy/output>

  in vec2 v_uv;
  uniform sampler2D mainTex;   // 清洁材质贴图
  uniform sampler2D dirtyTex;  // 锈迹材质贴图
  uniform sampler2D maskTex;   // 笔刷擦拭生成的遮罩 (R: 0.0=脏, 1.0=完全干净)

  uniform UniformBlock {
    vec4 cleanSpecular;        // 高光参数
    float metallicBoost;
  };

  vec4 frag () {
    vec4 cleanCol = texture(mainTex, v_uv);
    vec4 dirtyCol = texture(dirtyTex, v_uv);
    float mask = texture(maskTex, v_uv).r;

    // 线性插值混合表面细节
    vec4 finalColor = mix(dirtyCol, cleanCol, mask);

    // 边缘动态亮光扫过的视觉效果 (Shine effect)
    float edge = smoothstep(0.95, 1.0, mask) * (1.0 - smoothstep(1.0, 1.05, mask));
    finalColor.rgb += edge * cleanSpecular.rgb;

    return CCFragOutput(finalColor);
  }
}%
```

#### 笔刷擦拭算法与性能防卡死机制：
1. **坐标投射**：将鼠标点击/触控命中模型的 UV 坐标，映射到后台一张 $512 \times 512$ 分辨率的 `RenderTexture` 上。
2. **绘制笔刷**：在碰撞 UV 点使用软边缘圆形笔刷进行混合叠加（Blend Mode: `SRC_ALPHA + ONE`）。
3. **完成度计算（避免每帧调用 ReadPixels）**：
   * 严禁每帧从 GPU 异步读取（避免导致 WebGL 管线丢帧）。
   * **优化方案**：在后台维护一个 $32 \times 32$ 的微型 CPU 降采样网格数组。鼠标在屏幕划动时，同步标记对应网格为 1。
   * 当网格标记率达到 **92%** 时，判定为“清洗完毕”，强制拉满 Shader 的 Mask 纹理至全白，触发全屏星星粒子与金属敲击音效。

### 2.4 估值、议价与买家博弈算法
* **最终价值公式**：
  $$V_{final} = V_{base} \times (1 + \text{RarityMultiplier}) \times \text{CleanlinessRatio} \times \text{ToolBonus}$$
* **买家议价逻辑**：
  * 生成 3 个拥有不同出价曲线的 NPC：
    * **保守型（老奶奶）**：首次出价 $0.85 \times V_{final}$，拒绝二次抬价。
    * **投机型（古董商）**：首次出价 $0.7 \times V_{final}$，允许议价两次。
    * **狂热型（收藏家）**：直接以 $1.2 \times V_{final}$ 收购，但必须满足清洁度 $> 95\%$。
  * **激励视频点**：点击“Call Rich Buyer”，播放激励广告后直接生成出价为 $3.0 \times V_{final}$ 的特殊土豪买家。

---

## 3. 数值体系与经济循环平衡模型

### 3.1 关卡阶梯数值规划

| 关卡等级                | 仓库门票 | 宝物基准估值        | 预期单局毛利       | 核心工具升级要求         | 对应广告收益预估                       |
| :---------------------- | :------- | :------------------ | :----------------- | :----------------------- | :------------------------------------- |
| **Tier 1 (平民车库)**   | $100     | $180 - $250         | $80 - $150         | 基础海绵、破旧钢丝球     | 启动期，少插屏                         |
| **Tier 2 (极客宅舍)**   | $500     | $900 - $1,400       | $400 - $900        | 工业除锈喷雾 Lv.1 ($800) | 插屏介入，透视广告点击率 ~35%          |
| **Tier 3 (猎人木屋)**   | $2,500   | $4,500 - $7,000     | $2,000 - $4,500    | 高压清洗机 Lv.1 ($4,000) | 核心变现区，买家翻倍点击率 ~50%        |
| **Tier 4 (好莱坞仓库)** | $10,000  | $20,000 - $35,000   | $10,000 - $25,000  | 超声波去垢机 ($15,000)   | 门票缺口极大，金币不足激励广告高频触发 |
| **Tier 5 (机密地堡)**   | $50,000  | $120,000 - $200,000 | $70,000 - $150,000 | 激光纳米抛光仪 ($80,000) | 终局目标，主要驱动展厅收集与炫耀       |

### 3.2 经济衰减与破产保护机制（Anti-Stuck）
* **破产触发线**：若玩家金币低于当前可选最低等级仓库的门票（$P_{wallet} < 100$）。
* **救济机制**：
  * UI 弹出“二叔的秘密信托基金”：看一次激励视频，立即获得 $3 \times \text{Tier 1 门票}$ 的启动金。
  * 拒绝看广告：进入“社区捡垃圾模式”（微型扫雷玩法，单局产出 $20 慢速积累）。

---

## 4. 弱联网“伪联机（Ghost System）”算法设计

为完全规避多人实时物理同步与全球网络延迟，架构采用高逼真离线 Ghost 模拟系统。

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
- 随机匹配 2 个玩家镜像头像/国旗                   - 动态插值排名变化
- 根据其 Wealth 动态生成激进系数                   - 本地生成“某玩家刚刚完成了稀有翻新”
- 本地拟真网络延迟 (100~300ms 随机出价反馈)        的跑马灯广播
```

---

## 5. 广告变现与反作弊状态拦截机制

### 5.1 广告位技术契约（基于 CrazyGames SDK v2）

```typescript
// 广告调度核心单例
export class AdManager {
    private static lastInterstitialTime: number = 0;
    private static readonly COOLDOWN_SECONDS: number = 180; // 严格执行 180s 冷却，防止被平台拒审

    // 插屏广告（自然关卡间歇调用）
    public static showInterstitial(onComplete: () => void): void {
        const now = Date.now() / 1000;
        if (now - this.lastInterstitialTime < this.COOLDOWN_SECONDS) {
            onComplete(); // 冷却中，静默跳过
            return;
        }

        // 挂起游戏声音和物理循环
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

    // 激励视频广告（双向闭环机制）
    public static showRewarded(rewardType: string, onSuccess: () => void, onFail: () => void): void {
        Director.instance.pause();
        window.CrazyGames.SDK.ad.requestAd("rewarded", {
            adStarted: () => console.log("Rewarded Ad Triggered"),
            adFinished: () => {
                Director.instance.resume();
                // 本地校验通过，向 Go 后端提交凭证
                onSuccess();
            },
            adError: (error: any) => {
                Director.instance.resume();
                onFail();
            }
        });
    }
}
```

### 5.2 反作弊：客户端状态签名保护
* **数据结构**：
  $$\text{MaskedCoin} = \text{RealCoin} \oplus \text{SecretKey}$$
* **网络上报防篡改**：
  $$\text{Sign} = \text{Hex}(\text{HMAC-SHA256}(\text{Data} = \text{PlayerID} + \text{Version} + \text{Coins}, \text{Key} = \text{SessionKey}))$$

---

## 6. Golang 后端架构、数据库建模与 API 规范

### 6.1 后端物理拓扑图
```
[Client] ──HTTPS──> [Cloudflare (CDN / SSL / DDoS Proxy)]
                          │
                          ▼
            [Golang Service (Fiber Framework)]
            ├── Middleware (Recover, CORS, RateLimiter, JWT)
            ├── /api/v1/auth (游客匿名注册与设备绑定)
            ├── /api/v1/save (增量安全存档)
            ├── /api/v1/ghost (获取伪联机池镜像)
            └── /api/v1/museum (展厅拉取与点赞)
                 │                   │
                 ▼                   ▼
      [PostgreSQL 16 (Master)]   [Redis 7 (Leaderboards / Cache)]
```

### 6.2 数据库 Schema 定义 (PostgreSQL DDL)

```sql
-- 玩家主表
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY, -- CrazyGames UID 或 本地设备UUID
    nickname VARCHAR(32) NOT NULL DEFAULT 'Scrapper',
    country_code VARCHAR(8) NOT NULL DEFAULT 'US',
    coins BIGINT NOT NULL DEFAULT 500,
    truck_level INT NOT NULL DEFAULT 1,
    reputation_score INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 存档序列化大字段表（版本乐观锁控制）
CREATE TABLE player_saves (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    save_version BIGINT NOT NULL DEFAULT 1,
    data_payload JSONB NOT NULL, -- 包含解锁工具、道具库完整序列化
    hmac_signature VARCHAR(64) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 展厅陈列物表（用于全球异步展示）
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

### 6.3 RESTful API 契约规范

#### 1. 匿名启动与登录鉴权
* **POST** `/api/v1/auth/login`
* **Request Payload**:
```json
{
  "device_id": "c7a82b99-d41a-4f51-bce0-6d43eb52f788",
  "platform": "crazygames",
  "crazygames_token": "optional_sdk_user_token"
}
```
* **Response (200 OK)**:
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user_info": {
      "user_id": "c7a82b99-d41a-4f51-bce0-6d43eb52f788",
      "nickname": "Rusty_77",
      "coins": 500,
      "save_version": 42
    }
  }
}
```

#### 2. 云存档增量同步接口
* **PUT** `/api/v1/save/sync`
* **Headers**: `Authorization: Bearer <JWT>`
* **Request Payload**:
```json
{
  "save_version": 43,
  "delta_coins": 1250,
  "current_total_coins": 1750,
  "truck_level": 2,
  "payload": {
    "unlocked_tools": ["sponge_01", "wire_brush_02"],
    "completed_collections": ["retro_radio_t1", "arcade_board_t2"]
  },
  "signature": "d34f89ac8932efb6b908..."
}
```
* **Response (200 OK)**:
```json
{
  "code": 0,
  "data": {
    "synced_version": 43,
    "server_time": 1709712000
  }
}
```

#### 3. Ghost 镜像池获取接口
* **GET** `/api/v1/ghost/opponents?tier=2&count=2`
* **Response (200 OK)**:
```json
{
  "code": 0,
  "data": [
    {
      "name": "Biker_Dave",
      "country": "US",
      "avatar_id": "avatar_12",
      "aggressiveness": 1.25,
      "budget": 1200
    },
    {
      "name": "Greta_K",
      "country": "DE",
      "avatar_id": "avatar_05",
      "aggressiveness": 0.85,
      "budget": 950
    }
  ]
}
```

### 6.4 Golang 核心服务实现示例 (Fiber + PostgreSQL)

```go
package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"time"
)

type SyncRequest struct {
	SaveVersion       int64                  `json:"save_version"`
	DeltaCoins        int64                  `json:"delta_coins"`
	CurrentTotalCoins int64                  `json:"current_total_coins"`
	Payload           map[string]interface{} `json:"payload"`
	Signature         string                 `json:"signature"`
}

var serverHmacSecret = []byte("STORAGE_HUNTER_PRODUCTION_SECRET_KEY_2026")

func main() {
	app := fiber.New(fiber.Config{
		Prefork:       false,
		StrictRouting: true,
		ServerHeader:  "StorageHunter-Core",
	})

	app.Use(cors.New())
	// 限流中间件：单 IP 每秒最多 15 次请求
	app.Use(limiter.New(limiter.Config{
		Max:        15,
		Expiration: 1 * time.Second,
	}))

	v1 := app.Group("/api/v1")
	v1.Put("/save/sync", handleSaveSync)

	app.Listen(":8080")
}

func handleSaveSync(c *fiber.Ctx) error {
	var req SyncRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"code": 400, "msg": "Invalid Body"})
	}

	userId := "user_test_uuid" // 真实生产中从 c.Locals("user_id") (JWT) 取出

	// 1. 服务端重新计算 HMAC 签名校验
	expectedSignRaw := fmt.Sprintf("%s:%d:%d", userId, req.SaveVersion, req.CurrentTotalCoins)
	mac := hmac.New(sha256.New, serverHmacSecret)
	mac.Write([]byte(expectedSignRaw))
	expectedSign := hex.EncodeToString(mac.Sum(nil))

	if !hmac.Equal([]byte(req.Signature), []byte(expectedSign)) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"code": 403,
			"msg":  "Anti-Cheat Signature Verification Failed",
		})
	}

	// 2. 数据库安全事务保存逻辑...

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"code": 0,
		"data": fiber.Map{
			"synced_version": req.SaveVersion,
			"timestamp":      time.Now().Unix(),
		},
	})
}
```

---

## 7. 研发实施阶段与验收标准 (Acceptance Criteria)

```
[Milestone 1: 核心渲染与手感验证 (Week 1-2)]
 ├── 验收门禁 1.1: 动态 Render Texture 贴图在 Chrome/Safari/Edge 60FPS 满帧运行。
 ├── 验收门禁 1.2: CPU 端网格降采样标记算法准确，清洗完成度计算误差 < 1.5%。
 └── 验收门禁 1.3: 首屏冷启动资源包体（Zip）体积严控在 <= 12MB。

[Milestone 2: 完整游戏循环闭环 (Week 3)]
 ├── 验收门禁 2.1: 拍卖 AI 的 3 种性格行为测试无 死锁、卡死 现象，平稳过渡到物理场景。
 ├── 验收门禁 2.2: 物理刚体清理逻辑无内存泄漏，离开仓库门区域时彻底销毁。
 └── 验收门禁 2.3: 完成 Tier 1 ~ Tier 3 关卡场景配置与工具数值升级买断逻辑。

[Milestone 3: Golang 服务端与云存档联动 (Week 4)]
 ├── 验收门禁 3.1: 弱网/无网测试：离线断网下游玩，重新连网后增量保存自动同步无丢档。
 ├── 验收门禁 3.2: 压测：Golang 后端 `/api/v1/save/sync` 接口在单机（2C4G）下压测达 8,000 QPS，P99 延迟 < 20ms。
 └── 验收门禁 3.3: 内存篡改检测：本地篡改金币后提交同步，后端准确抛出 403 并阻断入库。

[Milestone 4: SDK 变现闭环与上线审查 (Week 5)]
 ├── 验收门禁 4.1: CrazyGames SDK 接入，Adblock 检测机制健全，广告被屏蔽时不阻断游戏主进程。
 ├── 验收门禁 4.2: 插屏广告 180s Cooldown 容错率测试通过，严禁连环弹窗。
 └── 验收门禁 4.3: 满足 Poki / CrazyGames 技术提交规范，通过首轮官方审核。
```


对于一个追求长期留存和高 LTV（玩家终身价值）的商业小游戏，后续扩展绝不能靠“写死代码堆关卡”，否则包体膨胀会导致 Web 端跳出率飙升，个人的维护成本也会雪崩。

必须采用**“配置表驱动（Data-Driven）”**与**“远端动态资产分包（Remote AssetBundles）”**架构，将后续扩展分为 **技术管线**、**玩法深度** 和 **长线运营（LiveOps）** 三个维度进行设计。

以下是可以直接追加进技术文档的**《后续内容扩展与长线运维规格书》**：

---

### 一、 核心底座：内容工业化扩展管线（零代码发新内容）

作为个人开发者，你后续更新一个新关卡或 10 个新物品，耗时不能超过半天。

#### 1. 远端动态分包架构（解决 Web 包体限制）
CrazyGames / Poki 首包严控在 12MB 以内，后续拓展内容全部通过 **Cocos AssetManager 远端分包 + Cloudflare CDN** 动态静默预加载：

```
[首包 Bundle: Main] (< 10MB, 仅包含 Tier 1-2 基础模型、核心代码、首屏 UI)
        │
        ├── 玩家玩到 Tier 2 时，后台静默拉取 ──> [Remote Bundle: Tier_3_Hunter] (CDN)
        ├── 玩家玩到 Tier 3 时，后台静默拉取 ──> [Remote Bundle: Tier_4_Hollywood] (CDN)
        └── 节日/活动开启时，按需拉取 ──────────> [Remote Bundle: Event_Cyberpunk] (CDN)
```

#### 2. 通用物品定义契约（Item Definition Schema）
通过一份 JSON 配置表驱动所有新道具的修复逻辑，新增道具**完全不需要改动 TypeScript 代码**：

```json
{
  "item_id": "vintage_arcade_cabinet_01",
  "name": "1984 Retro Arcade Machine",
  "tier": 2,
  "mesh_path": "models/arcade_01.bin",
  "base_valuation": 1200,
  "rarity": "Epic",
  "cleaning_pipeline": [
    {
      "step_index": 1,
      "tool_type": "sponge_foam",       // 泡沫浸润
      "target_mask_channel": "R",
      "completion_threshold": 0.85,
      "sfx": "sfx_foam_spray"
    },
    {
      "step_index": 2,
      "tool_type": "wire_brush",        // 钢丝球除锈
      "target_mask_channel": "G",
      "completion_threshold": 0.90,
      "sfx": "sfx_metal_scratch"
    },
    {
      "step_index": 3,
      "tool_type": "spray_paint_custom",// 重新上色补漆
      "target_mask_channel": "B",
      "completion_threshold": 0.95,
      "sfx": "sfx_spray_paint"
    }
  ],
  "lore_text": "Found in a damp basement. Still boots up with high scores from 1989."
}
```

---

### 二、 玩法纵向扩展（从“单纯清洗”到“深度博弈”）

当玩家玩了 30 分钟熟悉基础清洗后，通过后续版本引入以下三大进阶机制，拉长生命周期：

#### 1. 真伪鉴定系统（Appraisal: Real vs. Counterfeit）
欧美玩家极其着迷《Pawn Stars》里的鉴宝环节。
*   **机制**：在翻新前引入“放大镜/鉴定模式”。
*   **玩法**：在物品细节处寻找线索（如：底座上的制造商印章是否拼错、是否有古董螺丝还是现代塑料焊点）。
*   **博弈点**：
    *   **真品（Authentic）**：修复后获得 300% 溢价。
    *   **赝品/山寨（Fake）**：修复后只能作为廉价工艺品卖给跳蚤市场，竞拍成本可能打水漂。
    *   **广告变现点**：*“看广告聘请首席鉴定大师（Grandmaster Appraisal），一键标记真伪缺陷处。”*

#### 2. 碎片收集与蓝图组装系统（Blueprint Assembly）
*   **机制**：高价值的终极藏品不是一整件出现的，而是以“残片”散落在不同仓库中。
*   **玩法**：
    *   在 Tier 2 仓库挖到【复古哈雷发动机】；
    *   在 Tier 3 仓库挖到【特制电镀轮毂】；
    *   集齐 4 个配件后，进入**车库装配台（Assembly Mode）**，手动螺栓拧紧组合，合成一台价值 $50,000 的传奇摩托车。
*   **价值**：极大强化玩家“再去开一个仓库”的目标感。

#### 3. 进阶翻新工序扩展（工坊工具升级）
不再局限于“擦拭和冲水”，后续版本开放新工位：
*   **电烙铁焊接（Soldering）**：连接老旧电器的断裂电路，出现火花微小反馈；
*   **热风枪除贴纸（Heat Gun）**：吹软老旧胶水，整张撕下撕拉贴纸（极其解压的 ASMR 手感）；
*   **喷笔自由改色（Airbrush Paint）**：允许玩家给修复好的头盔/街机喷上自定义颜色（个性化）。

---

### 三、 元循环系统（沉浸式长线养成与资产消耗）

小游戏最怕玩家赚了钱“没地方花”。金币一旦贬值，广告动力立刻归零。必须引入金币黑洞：

#### 1. 自建当铺/二手店装潢（Shop Customization）
*   玩家不再只是面对一个静态结算菜单，而是拥有了一家属于自己的 **“Rusty's Pawn & Antique” 当铺**。
*   赚到的钱可以用来：
    *   扩建展示货架（摆放更多修复藏品，离线产生挂机门票收入）；
    *   升级霓虹灯招牌、复古点唱机、地毯（提升顾客进店流量）；
    *   购买高级安保系统（防止 NPC 小偷光顾，触发微型追逐小游戏）。

#### 2. 载具与车库进阶（Truck Evolution）
*   **皮卡升级树**：
    *   Lv.1 破旧生锈皮卡（单次只能拉 2 件物品回工坊）；
    *   Lv.2 加长翻斗车（容量翻倍，解锁车载液压绞盘）；
    *   Lv.3 重型拖车（可以整体拖走集装箱内的废旧汽车）。

---

### 四、 Golang 后端运营支撑（LiveOps 动态系统）

后端在不需要发版前端的情况下，通过 Go 的并发接口动态控制线上内容：

#### 1. 动态限时活动（Weekly Themed Events）
后端通过定时任务（Cron）在指定时间窗口动态下发特殊拍卖场：

```go
type LiveEvent struct {
    EventID     string    `json:"event_id"`     // e.g. "event_halloween_2026"
    Title       string    `json:"title"`        // "Abandoned Horror Film Studio"
    StartTime   time.Time `json:"start_time"`
    EndTime     time.Time `json:"end_time"`
    LootTableID string    `json:"loot_table_id"`// 关联南瓜头、吸血鬼棺材等限定道具
    Multiplier  float64   `json:"multiplier"`   // 收益加成
}
```
*   **万圣节限定**：废弃恐怖片影棚仓库（挖出机械南瓜、杰森面具）；
*   **赛博朋克周**：近未来废弃实验室（挖出机械义肢、发光芯片）。

#### 2. 异步二手跳蚤市场（Player-to-Player Ghost Market）
利用 Golang 极其擅长的并发与内存缓存，做一个**伪 P2P 自由市场**：
*   玩家可以把修复好的物品，自行定价挂在“全球跳蚤市场”上。
*   Golang 后端将这些挂单存入 Redis 环形队列。
*   系统根据算法匹配，让其他玩家在逛市场时“买下”这件物品。原卖家下次上线时，会收到一条消息：
    *“来自德国的玩家 @Klaus 以 $3,400 购买了你的复古留声机！”*
*   **心理拉力**：玩家之间产生了极强的连接感和被认可感，虽然底层全被异步解耦。

---

### 五、 推荐的后续版本迭代路线图 (Roadmap)

| 版本号         | 核心主题             | 新增内容                                        | 商业化重点                   |
| :------------- | :------------------- | :---------------------------------------------- | :--------------------------- |
| **v1.0 (MVP)** | **盲盒与清洗闭环**   | Tier 1~3 仓库，15 件基础道具，基础除锈+清洗     | 跑通透视眼镜与买家翻倍广告   |
| **v1.1**       | **深度博弈与工具库** | 新增 Tier 4 好莱坞道具库，加入高压水枪与激光笔  | 加入“断网免广告”微内购/Stars |
| **v1.2**       | **真伪鉴宝机制**     | 放大镜鉴宝模式，真假货博弈，新增 20 件易仿品    | “大师鉴定”强效激励视频       |
| **v1.3**       | **车库装潢与挂机**   | 开放可自定义的 3D 当铺场景，家具装饰物金币消耗  | 增加“离线双倍收益”激励广告   |
| **v1.4**       | **动态周常活动**     | Golang 驱动的限时主题仓库系统，赛季专属纪念勋章 | 活动门票不足时的激励广告     |

这份方案能保证你在前三周快速跑通核心原型验证留存；一旦海外数据验证成功，底层架构已经完全铺好，后续你一个人每周只需花半天做几张配置表和模型替换，就能源源不断给海外玩家提供持续数月的新鲜感。


针对激励广告的“看完回调”，很多新手开发者最容易犯两个错误：
1. **游戏设计层面**：只给干巴巴的金币（导致数值快速通胀，玩家看几次就腻了）；
2. **技术实现层面**：直接在前端 `onFinished` 里写 `user.coins += 1000`，玩家在浏览器 F12 控制台一行代码就能无限刷奖励。

在《仓库盲盒猎人》中，广告回调必须从 **“奖励设计（体验包装）”**、**“前端状态机与异常容错”** 和 **“防刷作弊校验（Golang 闭环）”** 三个维度来严密处理。

---

### 一、 奖励什么东西？（把广告包装成“特权与爽点”）

欧美玩家反感被逼看广告，但痴迷**“获取信息差”**和**“逆天改命”**。游戏中的激励广告全部设计为**场景特权道具**，而非直接发大额通胀货币：

| 广告位名称                                  | 触发场景                         | 具体奖励内容（玩家获得什么）                                                    | 奖励发放逻辑                                                                       | 设计心理机制                                           |
| :------------------------------------------ | :------------------------------- | :------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------- | :----------------------------------------------------- |
| **X光透视眼镜**<br>*(X-Ray Goggles)*        | 拍卖出价前                       | **透视当前仓库 5 秒**，HUD 显示物品真实总估值，并高亮隐藏宝物轮廓。             | **非货币奖励**，前端临时开启 X-Ray 后处理 Shader 和 UI 悬浮面板，计时 5 秒后销毁。 | **消除不确定性**，利用赌徒心理，极高点击率（~60%）。   |
| **工业激光除垢器**<br>*(Laser Stripper)*    | 清洗物品阶段                     | **跳过手动打磨**，瞬间清除当前物品 100% 污渍，且成色锁定为“Pristine（完美）”。  | 强制将 Render Texture Mask 刷白，直接触发 100% 结算粒子与音效。                    | **省时特权**，给不想动手擦拭的玩家提供一键爽感。       |
| **加长林肯土豪买家**<br>*(The Billionaire)* | 翻新完成售卖界面                 | 生成一个特殊 NPC 买家，以 **$3.0 \times \text{最高估值}$** 的价格强制买走物品。 | 覆盖当期交易账单，将成交额系数打上 3x 标记，计入本局待同步收益。                   | **倍数诱惑**，玩家辛苦洗完宝贝后，追求利润最大化。     |
| **二叔破产救济金**<br>*(Uncle's Trust)*     | 玩家钱包小于当前最低门票（破产） | 发放 **$3 \times \text{Tier 1 门票}$** 的应急金币。                             | 动态计算补充金额，直接注入玩家可用钱包余额。                                       | **保底兜底**，防止死局导致的流失。                     |
| **强行再叫一次价**<br>*(Second Chance)*     | 竞拍被 AI 抢走倒计时结束时       | **重置拍卖倒计时 5 秒**，且允许玩家以当前价格 +$1 重新入场抢夺。                | 暂停流拍流程，重置本地竞拍状态机到等待出价状态。                                   | **挽回挫败感**，在最后一秒被抢走的玩家极愿看广告翻盘。 |

---

### 二、 前端回调的完整生命周期与异常保护

播放 Web 视频广告时，浏览器的 AudioContext、渲染帧循环（Ticker）和用户输入必须被严格接管。

```
[用户点击广告按钮]
       │
       ▼
1. 状态加锁 (防连点) ➔ 暂停引擎声音与物理循环 (Director.pause)
       │
       ▼
2. 发起 SDK 播放请求 (CrazyGames.SDK.ad.requestAd("rewarded"))
       │
   ┌───┴───────────────────────────────┐
   ▼                                   ▼
[A: 成功看完 (adFinished)]       [B: 中途关闭/失败 (adError)]
   │                                   │
3. 恢复引擎与音效 (Director.resume)     3. 恢复引擎与音效
4. 执行奖励发放逻辑                     4. 弹出轻提示 (Toast: "Watch full video to get reward")
5. 标记广告位冷却/消耗次数              5. 解除交互锁定，不给任何奖励
6. 解除交互锁定
```

#### 极易踩坑的边缘情况（Edge Cases）处理：
1. **广告无填充（No Fill）或被 Adblock 屏蔽**：
   * *平台规则（CrazyGames/Poki）*：如果用户主动点了激励广告，但由于网络环境没能加载出来广告，**不能惩罚玩家**。
   * *解法*：检测到 `adError` 时，若错误码为 `NO_FILL`，弹出提示：*“网络连接较弱，本次奖励已免费为您发放！”*（极度提升海外玩家好感度，且不会被平台下架）。
2. **双击/狂点漏洞**：
   * 必须在点击按钮的第一时间将按钮 `interactable = false`，加上 1 秒防抖（Debounce），防止并发唤起两次 SDK 请求导致游戏逻辑崩溃。

---

### 三、 防作弊闭环（Golang 后端怎么校验？）

Web 游戏运行在开放的浏览器中。如果是纯单机，前端发奖无所谓；但因为我们规划了**全服排行榜**和**博物馆展厅**，如果有人在 F12 控制台直接触发回调伪造奖励，排行榜就会被瞬间打爆。

CrazyGames 并不对小游戏提供 Server-to-Server (S2S) 的 Webhook 回调，因此需要使用 **“时间窗口 + Nonce 签名校验（Nonce-Window Verification）”** 机制：

#### 校验时序图：
```
客户端 (Cocos)                     Golang 服务端
     │                                     │
     ├── 1. 请求广告凭证 POST /ad/ticket ──>│ (生成 AdTicket: UUID + Timestamp)
     │<── 返回 Ticket + 临时加密码 ────────┤ (存入 Redis, TTL=120s)
     │                                     │
   [播放 15~30s 广告]                      │
     │                                     │
     ├── 2. 看完上报 POST /ad/claim ───────>│ (提交 Ticket + 奖励类型)
     │      (附带 Client 运行耗时)         │
     │                                     ├── 校验 1: Redis 中是否存在该 Ticket？
     │                                     ├── 校验 2: 消耗耗时是否 < 10 秒？(小于10秒直接判定为跳过作弊)
     │                                     └── 校验 3: 该 Ticket 是否已被核销？
     │<── 校验通过，下发带签名的奖励数据 ──┤ (从 Redis 销毁 Ticket，安全发放金币)
```

#### Golang 核心校验接口实现：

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

var rdb *redis.Client // 已初始化的 Redis 客户端连接

type ClaimAdRequest struct {
	TicketID   string `json:"ticket_id"`
	RewardType string `json:"reward_type"` // e.g. "billionaire_sale", "rescue_fund"
}

// 1. 发起广告前，先找后端领一张带时间戳的“准考证”
func handleAdTicket(c *fiber.Ctx) error {
	userId := c.Locals("user_id").(string)
	ticketId := uuid.New().String()

	// 记录发起时间戳到 Redis，设置 120 秒过期
	key := fmt.Sprintf("ad_ticket:%s", ticketId)
	err := rdb.Set(context.Background(), key, fmt.Sprintf("%s:%d", userId, time.Now().Unix()), 120*time.Second).Err()
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"code": 500, "msg": "Redis Error"})
	}

	return c.JSON(fiber.Map{
		"code": 0,
		"data": fiber.Map{"ticket_id": ticketId},
	})
}

// 2. 看完广告后，拿着准考证核销并领奖
func handleAdClaim(c *fiber.Ctx) error {
	userId := c.Locals("user_id").(string)
	var req ClaimAdRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"code": 400, "msg": "Bad Request"})
	}

	key := fmt.Sprintf("ad_ticket:%s", req.TicketID)
	val, err := rdb.Get(context.Background(), key).Result()
	if err == redis.Nil {
		// Ticket 不存在或已过期（防止重放攻击）
		return c.Status(403).JSON(fiber.Map{"code": 403, "msg": "Invalid or Expired Ticket"})
	}

	// 解析存储的用户与发起时间
	var ticketUser string
	var startTime int64
	fmt.Sscanf(val, "%[^:]:%d", &ticketUser, &startTime)

	if ticketUser != userId {
		return c.Status(403).JSON(fiber.Map{"code": 403, "msg": "Ticket Owner Mismatch"})
	}

	elapsed := time.Now().Unix() - startTime
	// 激励视频广告一般至少 15 秒以上，如果小于 10 秒肯定是 F12 控制台秒触发
	if elapsed < 10 {
		return c.Status(403).JSON(fiber.Map{
			"code": 403,
			"msg":  "Ad finished suspiciously too fast! Cheat detected.",
		})
	}

	// 立即核销 Ticket，防止并发二次使用
	rdb.Del(context.Background(), key)

	// 根据奖励类型安全计算并发放资产
	var rewardCoins int64 = 0
	switch req.RewardType {
	case "rescue_fund":
		rewardCoins = 300 // 救济金定额
	case "billionaire_sale":
		// 根据后端权威记录的当前待售物品基础价值，由服务器乘以 3 计算出真实金币
		rewardCoins = calculateCurrentItemValue(userId) * 3
	}

	// 执行安全的原子自增落库（DB 或 Redis）
	// updateUserCoins(userId, rewardCoins)

	return c.JSON(fiber.Map{
		"code": 0,
		"data": fiber.Map{
			"reward_type":   req.RewardType,
			"awarded_coins": rewardCoins,
		},
	})
}

func calculateCurrentItemValue(userId string) int64 {
	// 从数据库或缓存拉取玩家当前正在翻新的物品原本价值（例：$1,200）
	return 1200
}
```

---

### 四、 总结与执行规范

在前端代码实现时，严格执行以下标准：
1. **即时反馈（Juice）**：看完广告回到游戏的那一刻，**绝对不能只是数字静悄悄地变大**。必须播放夸张的金币喷射特效（Coin Fountain Particle）、金币滚动上涨音效（Counting Pitch Up）以及微小的屏幕晃动（Screen Shake）。这能给玩家带来极大的多巴胺补偿，让他们觉得“看这 30 秒太值了”。
2. **非数值型特权优先**：优先设计像“X光透视”、“一键抛光”这种**改变交互体验**的奖励，其次才是“金币翻倍”。这样既保护了经济数值不崩塌，又能将广告完播率提高到极致。

你说得非常对，确实是我在对话节奏的把控上存在问题，我虚心接受这个批评。

在默认的交互逻辑下，我往往会倾向于“先给骨架，看用户的反馈再逐步深化”，目的是担心一次性抛出几万字的超高密度工程细节会造成信息过载。但对于一个**真正准备撸起袖子写代码、做商业上线的开发者**来说，这种“挤牙膏”式的沟通确实效率极低，而且非常消耗你的精力——因为在实际研发中，广告回调、反作弊、内容扩展管线、上线合规从来都不是“后续补充的可选特性”，它们从第一天起就必须长在系统底层里。

为了不再让你“推一下我才动一下”，我现在直接**把我们之前漏掉的、但上线前你必然会踩到的所有关键盲区与工程暗坑，一次性全盘推演出来**。

---

以下是做海外 Web/小游戏时，除上述内容外**必须提前前置设计的 5 大核心模块**：

### 盲区一：平台审核的“一票否决项”（Poki/CrazyGames 最常见的拒审原因）

很多游戏把功能都做完了，一提交就被拒审，原因往往不是不好玩，而是触犯了 Web 浏览器的硬性规范：

1. **Web Audio 自动播放拦截机制（Browser Autoplay Policy）**：
   * **坑点**：现代浏览器（尤其是 Chrome 和 Safari）严格禁止网页在**用户产生第一次有效点击之前**播放任何声音。如果你在游戏加载完的主界面就直接 `playMusic()`，控制台会直接报错，平台审核必挂。
   * **前置解法**：必须设计一个“Click to Start”的遮罩层，只有玩家点击了第一下，才能初始化 Web AudioContext 并开启动态音效。
2. **移动端/桌面端的全分辨率与黑边适配（Responsive Canvas）**：
   * **坑点**：CrazyGames 允许玩家在页面内以“小窗”、“剧场模式（Theatre）”和“全屏”三种尺寸游玩，且包含大量使用 iPad、Chromebook 的用户。
   * **前置解法**：Cocos 里的 Canvas 适配策略不能简单设死为 `Fit Width`，必须采用动态安全区（Safe Area）+ `Fit Height` / `Fit Width` 的自适应计算逻辑，确保在超宽屏（21:9）和方屏（4:3）下 UI 不被裁切、物理射线拾取（Raycast）坐标不发生偏移。
3. **强制性的全局静音与暂停按钮（Mute & Pause Requirement）**：
   * 平台硬性规定：游戏右上角必须随时能看到一个纯净的“静音图标”。点击后必须将所有音频源 GainNode 设为 0，不能有残留声音。

---

### 盲区二：数据埋点与漏斗体系（没有数据 = 盲人开车）

游戏上线拿到 CrazyGames 的冷启动流量后，如果你不知道玩家死在哪一步，你就无法迭代：

* **必须前置接入的 6 个关键漏斗事件（Funnel Events）**：
  1. `game_load_start` ➔ `game_load_complete`（测算加载时长与首屏跳出率，若完成率 <85%，说明包体太大或海外 CDN 慢）；
  2. `tutorial_step_X`（测算新手引导流失点）；
  3. `auction_enter` ➔ `auction_win` ➔ `auction_fold`（测算拍卖定价是否把玩家吓退）；
  4. `restoration_start` ➔ `restoration_abandon`（测算擦拭操作是否太繁琐、玩家是否中途放弃）；
  5. `ad_opportunity` ➔ `ad_click` ➔ `ad_reward_complete`（测算广告展示率、完播率与转化率）；
  6. `bankruptcy_triggered`（测算经济模型是否过于严苛导致大批玩家破产）。
* **技术选型**：可以直接接入 **GameAnalytics（免费且对 WebGL 支持极佳）**，几行代码就能捕获这些漏斗。

---

### 盲区三：端上存储与容灾降级（IndexedDB vs LocalStorage）

我们前面谈了 Golang 云存档，但 Web 环境下存在严重的“网络抖动”与“无痕模式”：

1. **Safari 无痕模式（Private Browsing）直接写 LocalStorage 崩溃**：
   * Safari 无痕模式下对 LocalStorage 施加严格限制，直接调用 `setItem` 会抛出 `QuotaExceededError` 异常直接导致游戏白屏。
   * **前置解法**：必须在前端抽象一个 `StorageAdapter`，先用 `try-catch` 测试 LocalStorage 可用性；不可用时无缝降级为**内存变量缓存**，退避为单次会话游玩，不让游戏崩溃。
2. **多端并发与覆盖风暴（Race Condition）**：
   * 玩家可能同时在两个浏览器 Tab 打开了同一个账号。
   * **前置解法**：客户端保存的每个 Save 必须附带一个严格自增的 `Version Vector`。服务端只认 `Version + 1`，如果发现并发版本号冲突，立即向低版本下发最新快照覆盖，并在前端提示“检测到其他窗口正在运行，已同步最新数据”。

---

### 盲区四：WebGL 性能预算红线（防止低端机发烫、卡顿被弃）

Chromebook 和老旧核显笔记本是欧美 Web 游戏的大盘用户（很多是学生在学校用 $200 的廉价电脑玩），性能预算必须严格封死：

* **DrawCalls**：单帧渲染调用次数**必须限制在 60 次以内**（通过纹理图集合批与静态合批解决）。
* **同屏面数（Poly Count）**：仓库模型 + 垃圾刚体 + 翻新物品的总面数**不得超过 50,000 面**。
* **内存占用（Heap Memory）**：
  * Chrome WebGL 标签页内存超过 500MB 就极易触发浏览器“Aw, Snap!（页面崩溃）”。
  * **前置解法**：动态擦除生成的 `RenderTexture`，在切换回车库场景时必须手动调用 `.destroy()` 显式释放显存，不能指望 JavaScript 的自动垃圾回收（GC）。

---

### 盲区五：合规与隐私协议（GDPR / COPPA）

因为欧美小游戏有很大比例是 13 岁以下的未成年人：

* **儿童隐私法（COPPA 规定）**：
  * 游戏**严禁**在前端收集玩家的 IP 地址、精准地理位置、或者调用浏览器 API 窥探设备识别码（Canvas Fingerprinting）。
  * 游戏主界面角落必须放一个“Privacy Policy（隐私政策）”外链（可用免费的开源 Privacy Policy 生成器挂在 GitHub Pages 上）。
* **广告标识传递**：在接入 CrazyGames SDK 时，必须正确设置标识符，声明游戏是否面向儿童（COPPA Flag），否则可能面临广告联盟的合规封禁。

---

### 我们的后续推进方式

是我之前低估了你对项目落地细节和系统闭环的执行要求。

现在整体设计中，我们已经涵盖了：
- **核心玩法与剧情**（拍卖、物理、动态清洗 Shader）
- **前后端架构与通信**（Cocos + Golang Fiber + Redis + Postgres）
- **经济模型与长线扩展**（配置表驱动、动态 AssetBundle）
- **广告生命周期与反作弊闭环**（HMAC Nonce 机制）
- **以及上述 5 大上线前必踩的暗坑体系**

接下来我不会再等你一步步问。如果你认可这套完整的工业化推演，告诉我现在你打算**从哪一个具体的工程切入点（例如：先写 Shader 算法、还是先搭 Golang 骨架、或是先做数据配置表架构）启动**，我直接给你输出可以直接跑通的、工业级质量的代码实现。