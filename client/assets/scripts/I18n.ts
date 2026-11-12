import { sys } from 'cc';

export type Language = 'en' | 'es' | 'zh';

/**
 * 语言分类枚举 (Clearly Classified Categories)
 */
export type I18nCategory = 
    | 'hud'
    | 'warehouse'
    | 'auction'
    | 'haul'
    | 'debris'
    | 'workshop'
    | 'tool'
    | 'alert'
    | 'appraisal'
    | 'grade'
    | 'rank'
    | 'scoreboard'
    | 'multiplayer'
    | 'catalog';

export class I18n {
    private static _currentLang: Language = 'en';

    /**
     * 完整分类多语言字典（涵盖 HUD、仓库、拍卖对决、分拣开箱、工坊打磨、权威鉴定、真人秀大算账、联机协议、宝物图鉴）
     * 保证 en, es, zh 100% 对应，无缺漏
     */
    public static readonly DICTIONARY: Record<string, Record<Language, string>> = {
        // ==========================================
        // 1. HUD 顶部导航与状态栏 (hud.*)
        // ==========================================
        'hud.title': {
            en: 'STORAGE HUNTER: CLEAN & FLIP',
            es: 'CAZADORES DE SUBASTAS: LIMPIA Y VENDE',
            zh: '仓库寻宝：打磨翻新工坊'
        },
        'hud.edition': {
            en: 'Storage Wars TV Edition',
            es: 'Edición Televisiva Cazadores de Subastas',
            zh: '夺宝王真人秀版'
        },
        'hud.cash': {
            en: 'Cash:',
            es: 'Efectivo:',
            zh: '现金:'
        },
        'hud.rank': {
            en: 'Rank:',
            es: 'Rango:',
            zh: '头衔:'
        },
        'hud.sound_on': {
            en: '🔊 Sound ON',
            es: '🔊 Sonido SÍ',
            zh: '🔊 声音 开启'
        },
        'hud.sound_off': {
            en: '🔇 Sound OFF',
            es: '🔇 Sonido NO',
            zh: '🔇 声音 静音'
        },

        // ==========================================
        // 2. WAREHOUSE 仓库选择与线索 (wh.*)
        // ==========================================
        'wh.title': {
            en: 'Choose an Abandoned Storage Locker',
            es: 'Elige un Depósito Abandonado',
            zh: '选择今日拍卖的遗留仓库'
        },
        'wh.subtitle': {
            en: 'Inspect subtle clues, win the locker, and restore forgotten treasures.',
            es: 'Inspecciona pistas, gana la subasta y restaura tesoros olvidados.',
            zh: '仔细观察线索，低价拍下并开出蒙尘多年的传世孤品'
        },
        'wh.clue_door': {
            en: '🔍 Doorway Clue:',
            es: '🔍 Pista de Puerta:',
            zh: '🔍 门缝线索：'
        },
        'wh.clue_tag': {
            en: '🏷️ Locker Tag:',
            es: '🏷️ Etiqueta:',
            zh: '🏷️ 遗留标签：'
        },
        'wh.buyout_price': {
            en: 'Starting Bid',
            es: 'Oferta Inicial',
            zh: '起拍底价'
        },
        'wh.btn_xray': {
            en: '🎬 X-Ray (Watch Ad)',
            es: '🎬 Rayos X (Ver Anuncio)',
            zh: '🎬 看广告透视扫描'
        },
        'wh.btn_start_auction': {
            en: '🔨 Start Live Auction ➔',
            es: '🔨 Comenzar Subasta en Vivo ➔',
            zh: '🔨 开启现场竞拍 ➔'
        },
        'wh.bulk_scrap_preview': {
            en: '🗑️ Bulk Scrap:',
            es: '🗑️ Chatarra:',
            zh: '🗑️ 杂物清运保底:'
        },
        'wh.secondaries_preview': {
            en: '🧰 Secondary Finds (2x):',
            es: '🧰 Objetos Secundarios (2x):',
            zh: '🧰 随手二手好货(2件):'
        },
        'wh.crown_preview': {
            en: '👑 Vault Crown Relic:',
            es: '👑 Tesoro Principal:',
            zh: '👑 压轴传世重宝:'
        },
        'wh.status_locked': {
            en: '🔒 LOCKED',
            es: '🔒 BLOQUEADO',
            zh: '🔒 未解锁'
        },
        'wh.status_selected': {
            en: 'SELECTED ✅',
            es: 'SELECCIONADO ✅',
            zh: '已选中 ✅'
        },
        'wh.select_prompt': {
            en: 'Select Auction Location',
            es: 'Selecciona Ubicación de Subasta',
            zh: '选择拍卖仓库'
        },

        // ==========================================
        // 3. AUCTION 现场竞价与对手 (auction.*)
        // ==========================================
        'auction.title': {
            en: 'LIVE AUCTION DUEL',
            es: 'DUELO DE SUBASTA EN VIVO',
            zh: '现场竞拍对决'
        },
        'auction.auctioneers': {
            en: 'Hank & Clara (Auctioneers)',
            es: 'Hank y Clara (Subastadores)',
            zh: '汉克与克拉拉（金牌拍卖官搭档）'
        },
        'auction.speech_intro': {
            en: '“Door is rolling up! 30 seconds to look, keep behind the yellow line!”',
            es: '“¡La puerta está subiendo! 30 segundos para mirar, ¡detrás de la línea amarilla!”',
            zh: '“卷帘门升起！30 秒观察时间，严禁越过警戒黄线！”'
        },
        'auction.speech_bidding': {
            en: '“We have ${cur}! Who gives me ${next}? Do I hear ${next}?”',
            es: '“¡Tenemos ${cur}! ¿Quién ofrece ${next}? ¿Escucho ${next}?”',
            zh: '“现在叫到 ${cur}！谁出 ${next}？有人跟 ${next} 吗？！”'
        },
        'auction.speech_going_once': {
            en: '“Going once at ${cur} to {leader}!”',
            es: '“¡A la una por ${cur} para {leader}!”',
            zh: '“${cur} 第一次，属于 {leader}！”'
        },
        'auction.speech_going_twice': {
            en: '“Going twice at ${cur}... Last chance before the hammer!”',
            es: '“¡A las dos por ${cur}... ¡Última oportunidad antes del martillo!”',
            zh: '“${cur} 第二次……马上落槌，还有没有？！”'
        },
        'auction.speech_sold_player': {
            en: '“SOLD to Dennis for ${cur}! What a haul, you got it!”',
            es: '“¡VENDIDO a Dennis por ${cur}! ¡Vaya botín, es tuyo!”',
            zh: '“落槌！成交！${cur} 归 Dennis 所有！恭喜发财！”'
        },
        'auction.speech_sold_rival': {
            en: '“SOLD to {leader} for ${cur}! Better luck next locker!”',
            es: '“¡VENDIDO a {leader} por ${cur}! ¡Mejor suerte en el próximo!”',
            zh: '“落槌！${cur} 由 {leader} 拍下！下次仓库加油！”'
        },
        'auction.shutter_closed': {
            en: '🔒 LOCKER SHUTTER CLOSED',
            es: '🔒 PERSIANA CERRADA',
            zh: '🔒 仓库卷帘门紧锁'
        },
        'auction.shutter_rising': {
            en: '🔓 SHUTTER RISING · PEEK INSIDE!',
            es: '🔓 SUBIENDO PERSIANA · ¡OBSERVA!',
            zh: '🔓 卷帘门升起中 · 抓紧窥视内部！'
        },
        'auction.highest_bid': {
            en: 'Highest Bid:',
            es: 'Oferta Más Alta:',
            zh: '当前最高出价:'
        },
        'auction.btn_bid_low': {
            en: '🔨 Bid +$30',
            es: '🔨 Ofertar +$30',
            zh: '🔨 加价 +$30'
        },
        'auction.btn_bid_high': {
            en: '🔨 Bid +$60',
            es: '🔨 Ofertar +$60',
            zh: '🔨 加价 +$60'
        },
        'auction.btn_buyout': {
            en: '⚡ Instant Buyout',
            es: '⚡ Compra Inmediata',
            zh: '⚡ 一口价买断'
        },
        'auction.btn_pass': {
            en: 'Pass / Fold',
            es: 'Pasar / Retirarse',
            zh: '弃拍放弃'
        },
        'auction.player_name': {
            en: 'Dennis (You)',
            es: 'Dennis (Tú)',
            zh: 'Dennis (你)'
        },
        'auction.player_role': {
            en: 'High Roller',
            es: 'Gran Apostador',
            zh: '豪气夺宝客'
        },
        'auction.player_speech': {
            en: '“I\'m taking this locker home!”',
            es: '“¡Este depósito me lo llevo yo!”',
            zh: '“这个仓库谁也别想抢，我势在必得！”'
        },
        'auction.dave_name': {
            en: 'Duke \'The Shark\'',
            es: 'Duke \'El Tiburón\'',
            zh: 'Duke \'大白鲨\''
        },
        'auction.dave_role': {
            en: 'Aggressive Flipper',
            es: 'Comprador Agresivo',
            zh: '压迫型倒买手'
        },
        'auction.dave_speech': {
            en: '“BOOM! Hands off, it\'s mine!”',
            es: '“¡BOOM! ¡Fuera manos, es mío!”',
            zh: '“BOOM！别抢，这仓归我了！”'
        },
        'auction.mary_name': {
            en: 'Elena \'Curio Queen\'',
            es: 'Elena \'Reina Anticuaria\'',
            zh: 'Elena \'鉴宝女王\''
        },
        'auction.mary_role': {
            en: 'Vintage Specialist',
            es: 'Especialista Clásica',
            zh: '复古鉴赏大师'
        },
        'auction.mary_speech': {
            en: '“Look at that wood patina...”',
            es: '“Mira la pátina de esa madera...”',
            zh: '“看那老木质感，绝对有极品……”'
        },
        'auction.darrell_name': {
            en: 'Tex \'The Wildcard\'',
            es: 'Tex \'El Apostador\'',
            zh: 'Tex \'孤胆老牛仔\''
        },
        'auction.darrell_role': {
            en: 'Wildcard Veteran',
            es: 'Veterano Impredecible',
            zh: '老牌独行侠'
        },
        'auction.darrell_speech': {
            en: '“This is the WOW factor!”',
            es: '“¡Esto tiene factor WOW!”',
            zh: '“老弟，这绝对能开出惊天爆款！”'
        },

        // ==========================================
        // 4. HAUL 开箱清点与多元变现 (haul.*)
        // ==========================================
        'haul.title': {
            en: 'LOCKER HAUL: GAMBLE CRATES & PICK 1 CROWN RELIC',
            es: 'BOTÍN DEL DEPÓSITO: COFRES Y ELIGE 1 GRAN RELIQUIA',
            zh: '开箱清点：盲盒博弈与压轴重宝（木箱选 1 件送工坊）'
        },
        'haul.subtitle': {
            en: 'Locker won! Liquidate scrap, open secondary blind boxes, and pick 1 heavy crate to restore in the workshop!',
            es: '¡Depósito ganado! Liquida chatarra, abre cajas secundarias y elige 1 cofre pesado para restaurar en el taller.',
            zh: '仓库拍下！现场清运废品、现开二手盲盒与保险箱；底层重箱真假空混杂，挑出最看好的 1 口送入工坊！'
        },
        'haul.cost_spent': {
            en: 'Locker Winning Cost:',
            es: 'Costo del Depósito Ganado:',
            zh: '竞拍拿下成本:'
        },
        'haul.cash_earned': {
            en: 'Haul Cash Earned:',
            es: 'Ganancia del Botín:',
            zh: '现场累计进账:'
        },
        'haul.salvage_title': {
            en: '🗑️ Bulk Junk Scrap Liquidation',
            es: '🗑️ Liquidación de Chatarra y Residuos',
            zh: '🗑️ 杂物废品整仓清运变现'
        },
        'haul.salvage_desc': {
            en: 'Clear rotten timber, scrap wiring, and old boxes directly to industrial recycling.',
            es: 'Retira madera rota, cables viejos y cajas directamente al reciclaje industrial.',
            zh: '将碎木料、旧电线废铜、破纸箱一键清运至废品回收站变现。'
        },
        'haul.salvage_btn': {
            en: 'Recycle Scrap (+${val}) 📦',
            es: 'Reciclar Chatarra (+${val}) 📦',
            zh: '清运回收废品 (+${val}) 📦'
        },
        'haul.scrap_ad_bonus_btn': {
            en: '🎬 Watch Ad: 2x Recycler Bonus (+${val})',
            es: '🎬 Ver Anuncio: Doble Chatarra (+${val})',
            zh: '🎬 免花钱看广告: 废品双倍回收 (+${val})'
        },
        'haul.salvaged_tag': {
            en: 'Recycled (+${val}) ✅',
            es: 'Reciclado (+${val}) ✅',
            zh: '已清运变现 (+${val}) ✅'
        },
        'haul.safe_title': {
            en: '🔐 Heavy Mystery Safe / Lockbox',
            es: '🔐 Caja Fuerte Misteriosa',
            zh: '🔐 密码保险铁箱破拆抉择'
        },
        'haul.safe_desc': {
            en: 'Heavy cast-iron safe found under tarps! Choose how to crack it open:',
            es: '¡Caja fuerte pesada hallada! Elige cómo abrirla:',
            zh: '在角落发现上锁的重型保险箱！请选择破拆开箱方式：'
        },
        'haul.safe_crowbar_btn': {
            en: '🔨 Crowbar (Free · 50% Damage Risk)',
            es: '🔨 Palanca (Gratis · 50% Riesgo)',
            zh: '🔨 撬棍暴力强拆 (免费 · 50%损坏风险)'
        },
        'haul.safe_locksmith_btn': {
            en: '🔑 Locksmith (-$250 · 100% Mint)',
            es: '🔑 Cerrajero (-$250 · 100% Intacto)',
            zh: '🔑 雇佣专业开锁匠 (-$250 · 100%完好)'
        },
        'haul.safe_ad_btn': {
            en: '🎬 Watch Ad: Master Locksmith (Free · 100% Mint)',
            es: '🎬 Ver Anuncio: Cerrajero Maestro (Gratis · 100% Intacto)',
            zh: '🎬 观看广告: 召唤大师无损开锁 (免费 · 100%完好)'
        },
        'haul.safe_flip_btn': {
            en: '📦 Flip Unopened Blind Box (+${val})',
            es: '📦 Vender como Caja Sorpresa (+${val})',
            zh: '📦 当场转卖盲盒 (+${val})'
        },
        'haul.safe_opened_mint': {
            en: '✨ Safe opened cleanly! Flawless Relic Inside: {item} (+${val})',
            es: '¡Caja abierta intacta! Objeto Impecable: {item} (+${val})',
            zh: '✨ 完美无损开启！内部全品相宝物：{item} (+${val})'
        },
        'haul.safe_opened_damaged': {
            en: '⚠️ Clang! Relic was dented during forced entry: {item} (+${val})',
            es: '¡Golpe! El objeto se dañó al forzar: {item} (+${val})',
            zh: '⚠️ 喀嚓一声！暴力破拆导致内部宝物磕碰损坏：{item} (+${val})'
        },
        'haul.bailout_title': {
            en: '🚨 AUCTION GUILD EMERGENCY BAILOUT',
            es: '🚨 RESCATE DE EMERGENCIA DEL GREMIO',
            zh: '🚨 仓储拍卖公会破产紧急援助'
        },
        'haul.bailout_desc': {
            en: 'Your bankroll is running low! Watch a sponsored broadcast to receive an emergency grant of $1,500.',
            es: '¡Tus fondos son bajos! Mira una transmisión patrocinada para recibir $1,500 de ayuda.',
            zh: '您的流动资金已见底！观看赞助商广告即可立刻获得 $1,500 启动急救金，绝地翻盘！'
        },
        'haul.bailout_btn': {
            en: '🎬 Watch Ad: Claim $1,500 Cash Grant',
            es: '🎬 Ver Anuncio: Cobrar $1,500',
            zh: '🎬 观看广告: 领取 $1,500 援助资金'
        },
        'haul.secondaries_title': {
            en: '🧰 Secondary Discoveries (Everyday Collectibles)',
            es: '🧰 Descubrimientos Secundarios (Objetos Cotidianos)',
            zh: '🧰 随手翻出的二手实用小宝物'
        },
        'haul.secondaries_desc': {
            en: 'Quick cash-in items discovered among the locker clutter.',
            es: 'Artículos de dinero rápido descubiertos entre los escombros.',
            zh: '在仓库角落翻出的次要宝物，二手市场直接秒出回本！'
        },
        'haul.secondary_pawn_btn': {
            en: 'Cash In (+${val}) 💵',
            es: 'Cobrar (+${val}) 💵',
            zh: '当场变现 (+${val}) 💵'
        },
        'haul.secondary_sold_tag': {
            en: 'Sold (+${val}) ✅',
            es: 'Vendido (+${val}) ✅',
            zh: '已现金收下 (+${val}) ✅'
        },
        'haul.crown_title': {
            en: '👑 THE CROWN RELIC DILEMMA (PICK 1 TO RESTORE)',
            es: '👑 DILEMA DE LA GRAN RELIQUIA (ELIGE 1 PARA RESTAURAR)',
            zh: '👑 底层重型木箱群（真假空混杂 · 选 1 件送检打磨）'
        },
        'haul.crown_desc': {
            en: 'Buried under thick clutter. Compare patina clues, pick the best 1 heavy crate to send to ASMR restoration workshop!',
            es: 'Bajo escombros. Compara pistas de pátina y elige el mejor cofre para llevar al taller ASMR.',
            zh: '深埋在最底下。仔细比对包浆与重量线索，从多口木箱中挑出最具价值的 1 件送入工坊翻新！'
        },
        'haul.crown_hint': {
            en: 'Toss away remaining obstacles to uncover heavy crates, then pick 1 to restore!',
            es: '¡Retira los obstáculos para descubrir los cofres y elige 1 para restaurar!',
            zh: '移开覆盖杂物揭晓 2~4 口重宝木箱！仔细甄别后选定 1 件运回工坊！'
        },
        'haul.debris_remaining': {
            en: '👆 Tap debris items to toss them aside (Remaining: {n})',
            es: '👆 Toca los escombros para retirarlos (Restantes: {n})',
            zh: '👆 点击逐一移开覆盖杂物（剩余 {n} 处）'
        },
        'haul.crown_locked_hint': {
            en: '🔒 Clear all {n} debris items above first!',
            es: '🔒 ¡Primero retira los {n} escombros de arriba!',
            zh: '🔒 请先搬开上方剩余的 {n} 处杂物！'
        },
        'haul.crown_btn': {
            en: 'Transport to ASMR Restoration Bench ➔',
            es: 'Transportar al Banco de Restauración ASMR ➔',
            zh: '装车运往打磨修复工坊 ➔'
        },

        // ==========================================
        // 5. DEBRIS 杂物碎片类型 (debris.*)
        // ==========================================
        'debris.box': {
            en: '📦 Old Cardboard',
            es: '📦 Cartón Viejo',
            zh: '📦 破旧纸箱'
        },
        'debris.wood': {
            en: '🪵 Rotten Plank',
            es: '🪵 Tabla Podrida',
            zh: '🪵 腐朽木板'
        },
        'debris.web': {
            en: '🕸️ Dusty Cobweb',
            es: '🕸️ Telaraña Polvorienta',
            zh: '🕸️ 蒙尘蛛网'
        },
        'debris.parts': {
            en: '🧰 Rusty Toolbox',
            es: '🧰 Caja de Herramientas Oxidada',
            zh: '🧰 生锈零件盒'
        },
        'debris.paper': {
            en: '📜 1980s Newspaper',
            es: '📜 Periódico de los 80',
            zh: '📜 泛黄旧报纸'
        },
        'debris.cement': {
            en: '🧱 Broken Cement',
            es: '🧱 Trozo de Cemento',
            zh: '🧱 碎石水泥袋'
        },

        // ==========================================
        // 6. WORKSHOP 打磨修复工坊 (ws.* & tool.*)
        // ==========================================
        'ws.relic_archive': {
            en: 'RELIC DOSSIER',
            es: 'EXPEDIENTE DEL OBJETO',
            zh: '物品档案'
        },
        'ws.metrics_title': {
            en: 'RESTORATION CONDITION',
            es: 'ESTADO DE RESTAURACIÓN',
            zh: '翻新成色指标'
        },
        'ws.mud_clean': {
            en: 'Mud Cleared',
            es: 'Lodo Limpio',
            zh: '软泥清理'
        },
        'ws.rust_clean': {
            en: 'Rust Removed',
            es: 'Óxido Eliminado',
            zh: '深层除锈'
        },
        'ws.luster_clean': {
            en: 'Mirror Polish',
            es: 'Pulido Espejo',
            zh: '镜面抛光'
        },
        'ws.grade_est': {
            en: 'Condition Rating',
            es: 'Grado Estimado',
            zh: '当前估测品级'
        },
        'ws.tool_rack': {
            en: 'PRO TOOLBOX (STRATEGIC USE)',
            es: 'CAJA DE HERRAMIENTAS (USO ESTRATÉGICO)',
            zh: '专业工具箱（选择针对性处理）'
        },
        'ws.scrub_tip': {
            en: '🖱️ Drag pointer to scrub · Relaxing ASMR acoustic feedback',
            es: '🖱️ Arrastra para frotar · Relajante sonido ASMR físico',
            zh: '🖱️ 拖动鼠标摩擦表面 · 听取沉浸 ASMR 物理摩擦声'
        },
        'tool.sponge.name': {
            en: 'Magic Nano Sponge',
            es: 'Esponja Mágica',
            zh: '纳米魔术海绵'
        },
        'tool.sponge.desc': {
            en: 'Clears surface mud & dust · Gentle squish sound',
            es: 'Limpia lodo y polvo · Sonido suave',
            zh: '去泥垢软污 · 柔和沙沙声'
        },
        'tool.wirebrush.name': {
            en: 'Brass Wire Brush',
            es: 'Cepillo de Alambre',
            zh: '硬质铜丝钢刷'
        },
        'tool.wirebrush.desc': {
            en: 'Strips deep rust · ⚠️ Overbrushing scratches finish!',
            es: 'Quita óxido duro · ⚠️ ¡Cuidado con rayar el metal!',
            zh: '强力除硬锈 · ⚠️过度刮伤底漆'
        },
        'tool.ultrasonic.name': {
            en: 'Ultrasonic Pulse Gun',
            es: 'Pistola Ultrasónica',
            zh: '超声波剥离枪'
        },
        'tool.ultrasonic.desc': {
            en: 'Blast layers · Spark discharge buzz',
            es: 'Desprende capas · Zumbido eléctrico',
            zh: '大面积爆破 · 电火花蜂鸣'
        },
        'tool.polish.name': {
            en: 'Diamond Luster Paste',
            es: 'Pasta de Diamante',
            zh: '金刚石镜面膏'
        },
        'tool.polish.desc': {
            en: 'High-gloss buffing · Required for Grade S luster',
            es: 'Pulido fino · Necesario para Grado S',
            zh: '提亮出镜面 · 冲刺 S 级品相'
        },
        'alert.scratch': {
            en: '⚠️ WARNING: Wire brush scratching clean surface! Penalty applied!',
            es: '⚠️ ¡ADVERTENCIA: El cepillo está rayando la superficie limpia!',
            zh: '⚠️ 警告：钢刷过度磨擦，底漆产生划伤！'
        },
        'alert.discovery': {
            en: '✨ SURPRISE FIND: Genuine Maker Stamp uncovered! Value x2!',
            es: '✨ ¡DESCUBRIMIENTO: Sello de autenticidad revelado! ¡Valor x2!',
            zh: '✨ 惊喜发现：擦出罕见纯金防伪钢印！估价暴涨 +300%！'
        },
        'ws.btn_quick': {
            en: '⚡ Precision Auto-Buff (98%)',
            es: '⚡ Pulido Automático (98%)',
            zh: '⚡ 一键精密抛光 (98%)'
        },
        'ws.btn_submit': {
            en: '📜 Send to Workshop Appraisal ➔',
            es: '📜 Enviar a Tasación del Taller ➔',
            zh: '📜 送至典当行出具鉴定 ➔'
        },

        // ==========================================
        // 7. APPRAISAL 典当行专家鉴定 (cert.*, grade.*)
        // ==========================================
        'cert.title': {
            en: '🏆 WORKSHOP APPRAISAL CERTIFICATE',
            es: '🏆 CERTIFICADO OFICIAL DE TASACIÓN DEL TALLER',
            zh: '🏆 典当行权威鉴定证书'
        },
        'cert.subtitle': {
            en: 'OFFICIAL CONDITION REPORT & BUYOUT APPRAISAL',
            es: 'INFORME OFICIAL DE CONDICIÓN Y VALORACIÓN',
            zh: '官方古董修复成色与价值鉴定报告'
        },
        'cert.cleanliness': {
            en: 'Cleanliness:',
            es: 'Limpieza:',
            zh: '洁净度：'
        },
        'cert.scratches': {
            en: 'Surface Scratches:',
            es: 'Arañazos Superficiales:',
            zh: '表面伤痕：'
        },
        'cert.scratches_flawless': {
            en: '0 (Flawless)',
            es: '0 (Impecable)',
            zh: '0处（完美无瑕）'
        },
        'cert.scratches_count': {
            en: '{n} Scratches (-{pen}%)',
            es: '{n} Arañazos (-{pen}%)',
            zh: '{n}处划痕（扣除{pen}%）'
        },
        'cert.luster': {
            en: 'Mirror Luster:',
            es: 'Brillo Espejo:',
            zh: '镜面反光率：'
        },
        'cert.luster_mirror': {
            en: '{pct}% (Mirror Grade)',
            es: '{pct}% (Grado Espejo)',
            zh: '{pct}%（镜面级反光）'
        },
        'cert.stamp': {
            en: 'Maker Seal:',
            es: 'Sello de Fabricante:',
            zh: '特殊特征：'
        },
        'cert.stamp_verified': {
            en: 'Verified Authentic (+100%)',
            es: 'Autenticado (+100%)',
            zh: '已认证原厂金印 (+100%)'
        },
        'cert.stamp_none': {
            en: 'Standard Production',
            es: 'Producción Estándar',
            zh: '未发现特殊钢印'
        },
        'cert.counterfeit_title': {
            en: '⚠️ APPRAISAL WARNING: REPLICA DETECTED',
            es: '⚠️ ADVERTENCIA: RÉPLICA FALSA DETECTADA',
            zh: '⚠️ 鉴定预警：检测出仿冒山寨假货'
        },
        'cert.counterfeit_stamp': {
            en: 'FAILED AUTHENTICATION: MODERN REPLICA',
            es: 'NO AUTÉNTICO: COPIA MODERNA',
            zh: '打眼落空：现代低劣仿品'
        },
        'cert.authentic_stamp': {
            en: 'PASSED AUTHENTICATION: 100% ORIGINAL',
            es: 'AUTÉNTICO: 100% ORIGINAL',
            zh: '权威认证：百年传世真迹'
        },
        'tv.recap_loss': {
            en: 'EPISODE NET LOSS (YOU LOST MONEY)',
            es: 'PÉRDIDA NETA DEL EPISODIO',
            zh: '本集节目净亏损（严重打眼套牢）'
        },
        'tv.dave_bluff_fail': {
            en: '“DAMN IT DENNIS! You baited me into overpaying $2,800 for junk!”',
            es: '“¡MALDICIÓN DENNIS! ¡Me hiciste pagar de más por chatarra!”',
            zh: '“该死的 Dennis！你故意弃拍设局，让我掏了 $2,800 当了冤大头！”'
        },
        'tv.dave_taunt_loss': {
            en: '“HAHAHA! Dennis bought a plastic fake! Worst deal of the season!”',
            es: '“¡JAJAJA! ¡Dennis compró una copia barata! ¡El peor negocio!”',
            zh: '“哈哈哈哈！Dennis 拍了个破烂假货！本季最丢人的冤种买卖！”'
        },
        'tv.dan_consolation': {
            en: '“That\'s the auction game—sometimes you strike gold, sometimes fool\'s gold!”',
            es: '“¡Así son las subastas: a veces encuentras oro, a veces chatarra!”',
            zh: '“这就是仓储夺宝的残酷现实——有人暴富，也有人打眼血本无归！”'
        },
        'tv.bluff_reward_tag': {
            en: '🧠 Mind-Game Bait Bounty: +${val}',
            es: '🧠 Bono de Estrategia Mental: +${val}',
            zh: '🧠 心理战设局诱敌奖励: +${val}'
        },
        'tool.laser': {
            en: 'High-Power Laser Rust Cleaner',
            es: 'Láser de Desoxidación Pro',
            zh: '手持脉冲激光除锈枪'
        },
        'tool.laser_desc': {
            en: 'Pulsed laser strips heavy rust with plasma sizzle · Zero surface scratching',
            es: 'El láser vaporiza óxido sin rayar la superficie',
            zh: '等离子脉冲高温气化黑锈 · 绝不损伤金属基体'
        },
        'tool.ultrasonic_bath': {
            en: 'Ultrasonic Solvent Bath',
            es: 'Baño Ultrasónico de Precisión',
            zh: '高频超声波震荡清洗槽'
        },
        'tool.ultrasonic_desc': {
            en: 'Cavitation bubbles strip micro-grease from gears and jewels',
            es: 'Burbujas eliminan grasa microscópica de engranajes',
            zh: '微米级声波空化气泡 · 震落齿轮轴承陈年油泥'
        },
        'tool.whetstone': {
            en: 'Japanese Whetstone Sharpener',
            es: 'Piedra de Afilar Japonesa',
            zh: '极细目开刃研磨砥石'
        },
        'tool.whetstone_desc': {
            en: 'Precision honing for antique blades · Unlocks Grade S razor edge',
            es: 'Afilado artesanal para hojas históricas',
            zh: '手工研磨镜面刃口 · 唤醒冷兵器摄人寒光'
        },
        'tool.screwdriver': {
            en: 'Micro Watchmaker Screwdriver',
            es: 'Destornillador de Relojero',
            zh: '精密微型钟表起子'
        },
        'tool.screwdriver_desc': {
            en: 'Opens vintage casebacks to inspect escapement jewels',
            es: 'Abre tapas traseras para inspeccionar rubíes mecánicos',
            zh: '精细旋开防尘底盖 · 检视红宝石擒纵摆轮'
        },
        'cert.cost_label': {
            en: 'Locker Buyout Cost',
            es: 'Costo del Depósito',
            zh: '拍下买断成本'
        },
        'cert.appraised_label': {
            en: 'Appraised Valuation',
            es: 'Tasación Final',
            zh: '翻新鉴定成交价'
        },
        'cert.btn_to_recap': {
            en: '🎬 View TV Episode Profit Billboard ➔',
            es: '🎬 Ver Tablero de Ganancias del Episodio ➔',
            zh: '🎬 查看电视节目大算账记分板 ➔'
        },
        'grade.S': {
            en: 'S (Pristine Legendary Relic)',
            es: 'S (Reliquia Legendaria Prístina)',
            zh: 'S (殿堂传世孤品)'
        },
        'grade.A': {
            en: 'A (Top Tier Collector Piece)',
            es: 'A (Pieza de Colección de Élite)',
            zh: 'A (顶级收藏珍品)'
        },
        'grade.B': {
            en: 'B (Good Restored Condition)',
            es: 'B (Buena Condición Restaurada)',
            zh: 'B (优良流通成色)'
        },
        'grade.C': {
            en: 'C (Fair Scuffed Condition)',
            es: 'C (Condición Regular con Rasguños)',
            zh: 'C (普通瑕疵旧件)'
        },
        'grade.D': {
            en: 'D (Damaged Scrap Condition)',
            es: 'D (Chatarra Dañada)',
            zh: 'D (受损废品旧货)'
        },
        'rank.1': {
            en: 'Lv.1 Novice Picker',
            es: 'Niv.1 Buscador Novato',
            zh: 'Lv.1 淘金见习生'
        },
        'rank.2': {
            en: 'Lv.2 Skilled Restorer',
            es: 'Niv.2 Restaurador Hábil',
            zh: 'Lv.2 巧手翻新师'
        },
        'rank.3': {
            en: 'Lv.3 Antique Master',
            es: 'Niv.3 Maestro Anticuario',
            zh: 'Lv.3 资深鉴宝匠人'
        },
        'rank.4': {
            en: 'Lv.4 Storage Tycoon',
            es: 'Niv.4 Magnate de Subastas',
            zh: 'Lv.4 传奇古董大亨'
        },

        // ==========================================
        // 8. SCOREBOARD 真人秀大算账总榜单 (tv.*)
        // ==========================================
        'tv.recap_title': {
            en: '🎬 STORAGE WARS: EPISODE SUMMARY',
            es: '🎬 CAZADORES DE SUBASTAS: RESUMEN DEL EPISODIO',
            zh: '🎬 夺宝寻宝王：本期节目大算账'
        },
        'tv.recap_sub': {
            en: 'OFFICIAL PROFIT & LOSS RECAP BILLBOARD',
            es: 'TABLERO OFICIAL DE GANANCIAS Y PÉRDIDAS',
            zh: '官方最终盈亏总记分板'
        },
        'tv.recap_cost': {
            en: 'Auction Winning Bid (Cost)',
            es: 'Costo de Subasta Ganada',
            zh: '竞拍拿下仓库花费'
        },
        'tv.recap_salvage': {
            en: 'Bulk Scrap Liquidation',
            es: 'Liquidación de Chatarra',
            zh: '废品杂物批量回收'
        },
        'tv.recap_secondaries': {
            en: 'Secondary Collectibles Haul',
            es: 'Botín de Objetos Secundarios',
            zh: '次要二手宝物总售出'
        },
        'tv.recap_jackpot': {
            en: 'Restored Masterpiece Valuation',
            es: 'Valoración de la Obra Maestra',
            zh: '压轴重宝翻新售价'
        },
        'tv.recap_net': {
            en: 'TOTAL EPISODE NET PROFIT',
            es: 'BENEFICIO NETO DEL EPISODIO',
            zh: '本期节目录制净利润'
        },
        'tv.recap_double_btn': {
            en: '🎬 Sponsor Boost (Double Crown Payout x2)',
            es: '🎬 Impulso de Patrocinador (Duplica x2)',
            zh: '🎬 赞助商特级背书（压轴收益翻倍 x2）'
        },
        'tv.recap_double_claimed': {
            en: '✨ Sponsor Bonus Applied (2x Crown Payout)',
            es: '✨ Bono de Patrocinador Aplicado (2x)',
            zh: '✨ 赞助商特级背书已生效（收益已翻倍）'
        },
        'tv.recap_claim_btn': {
            en: '💰 Collect All Profits & Back to Tour',
            es: '💰 Cobrar Ganancias y Continuar Gira',
            zh: '💰 结算收益存入钱包 · 继续巡回'
        },

        // ==========================================
        // 9. MULTIPLAYER 联机对战状态 (tv.mode_* & pvp.*)
        // ==========================================
        'tv.mode_career': {
            en: '📺 Solo Career Tour',
            es: '📺 Gira en Solitario',
            zh: '📺 单人夺宝巡回赛'
        },
        'tv.mode_pvp': {
            en: '🌐 Online PvP (Multiplayer Ready)',
            es: '🌐 PvP En Línea (Listo para Multijugador)',
            zh: '🌐 多人实时对战（联机引擎已就绪）'
        },
        'tv.pvp_hint': {
            en: 'Multiplayer auction engine is active! WebSocket hooks ready for 4-player live bidding battles.',
            es: '¡Motor multijugador activo! Ganchos WebSocket listos para subastas en vivo de 4 jugadores.',
            zh: '多人竞拍对战引擎已就绪！WebSocket 接口支持 4 人实时同屏叫价落槌！'
        },
        'pvp.title': {
            en: 'Online PvP Live Bidding',
            es: 'Subastas en Vivo PvP en Línea',
            zh: '多人实时在线叫价对战'
        },
        'pvp.protocol_ver': {
            en: 'Protocol Version:',
            es: 'Versión del Protocolo:',
            zh: '协议版本：'
        },
        'pvp.ping': {
            en: 'Real-time Ping:',
            es: 'Latencia en Tiempo Real:',
            zh: '网络延迟：'
        },
        'pvp.match_pool': {
            en: 'Matching Pool:',
            es: 'Grupo de Emparejamiento:',
            zh: '匹配池：'
        },
        'pvp.adapter_status': {
            en: 'Adapter Status:',
            es: 'Estado del Adaptador:',
            zh: '适配器状态：'
        },
        'pvp.btn_close': {
            en: 'Got it, Play with TV AI Rivals!',
            es: '¡Entendido, jugar con rivales IA!',
            zh: '明白，先与真人秀 AI 对手过招！'
        },

        // ==========================================
        // 10. CATALOG 30件宝物图鉴检索 (cat.*)
        // ==========================================
        'cat.title': {
            en: '🏺 STORAGE HUNTER: 30 VAULT RELICS MASTER SHOWCASE',
            es: '🏺 CAZADORES DE SUBASTAS: CATÁLOGO DE 30 RELIQUIAS',
            zh: '🏺 仓库寻宝王：30件传世宝物全图鉴'
        },
        'cat.badge': {
            en: '30 MASTER RELICS',
            es: '30 RELIQUIAS MAESTRAS',
            zh: '30 件传世珍宝'
        },
        'cat.all': {
            en: '🔥 All (30)',
            es: '🔥 Todas (30)',
            zh: '🔥 全部 (30)'
        },
        'cat.tech': {
            en: '📻 Vintage Tech',
            es: '📻 Tecnología Clásica',
            zh: '📻 复古数码'
        },
        'cat.militaria': {
            en: '⚔️ Militaria',
            es: '⚔️ Militar y Armas',
            zh: '⚔️ 军武冷兵'
        },
        'cat.horology': {
            en: '⏱️ Horology & Gems',
            es: '⏱️ Relojería y Joyas',
            zh: '⏱️ 珠宝名表'
        },
        'cat.machinery': {
            en: '⚙️ Industrial',
            es: '⚙️ Maquinaria Industrial',
            zh: '⚙️ 工业机械'
        },
        'cat.pop': {
            en: '👾 Pop & Toys',
            es: '👾 Juguetes y Pop',
            zh: '👾 潮玩街机'
        },
        'cat.slider_title': {
            en: '🧽 ASMR Restoration & Peeling Inspector',
            es: '🧽 Inspector de Restauración y Pulido ASMR',
            zh: '🧽 ASMR 打磨剥离与成色检查器'
        },
        'cat.slider_step0': {
            en: '0% Caked Mud',
            es: '0% Lodo Espeso',
            zh: '0% 泥污厚裹'
        },
        'cat.slider_step35': {
            en: '35% Mud Cleared',
            es: '35% Lodo Limpio',
            zh: '35% 软泥剥离'
        },
        'cat.slider_step75': {
            en: '75% Rust Stripped + Seal Found',
            es: '75% Óxido Eliminado + Sello',
            zh: '75% 除锈露金印'
        },
        'cat.slider_step100': {
            en: '100% S-Grade Mirror Polish ✨',
            es: '100% Pulido Espejo Grado S ✨',
            zh: '100% S级镜面高光 ✨'
        },
        'cat.label_clue': {
            en: 'Estimated Locker Clue',
            es: 'Pista del Depósito',
            zh: '预估开箱线索'
        },
        'cat.label_proof': {
            en: 'Maker Proof Mark',
            es: 'Sello de Fabricante',
            zh: '原厂防伪钢印'
        },
        'cat.label_grade': {
            en: 'Restored Grade Rating',
            es: 'Grado Restaurado',
            zh: '翻新成色等级'
        },
        'cat.appraised_val': {
            en: 'Appraised Valuation',
            es: 'Tasación Final',
            zh: '翻新鉴定估价'
        }
    };

    public static init(): void {
        let lang: Language = 'en';
        try {
            const browserLang = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language.toLowerCase() : '';
            if (browserLang.startsWith('es')) {
                lang = 'es';
            } else if (browserLang.startsWith('zh')) {
                lang = 'zh';
            } else {
                lang = 'en';
            }
        } catch (e) {
            lang = 'en';
        }
        I18n._currentLang = lang;
    }

    public static get currentLang(): Language {
        return I18n._currentLang;
    }

    public static setLanguage(lang: Language): void {
        I18n._currentLang = lang;
    }

    public static t(key: string, params?: Record<string, string | number>): string {
        const dict = I18n.DICTIONARY[key];
        let str = (dict && dict[I18n._currentLang]) || (dict && dict.en) || key;
        if (params) {
            for (const k in params) {
                str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(params[k]));
            }
        }
        return str;
    }

    /**
     * 获取指定分类下的所有键值对，用于批量更新指定面板或模态框
     */
    public static getCategoryMap(category: I18nCategory): Record<string, string> {
        const prefix = category + '.';
        const res: Record<string, string> = {};
        for (const key in I18n.DICTIONARY) {
            if (key.startsWith(prefix)) {
                res[key] = I18n.t(key);
            }
        }
        return res;
    }
}
