// Trilingual UI dictionary (EN / ES / ZH) — zero emojis, zero IP terms.
export const I18N_LANGS = ['en', 'es', 'zh'];

export const I18N_STRINGS = {
  'app.title': { en: 'STORAGE HUNTER', es: 'STORAGE HUNTER', zh: '仓库猎人：翻新博弈' },
  'app.subtitle': { en: 'BID · RESTORE · FLIP', es: 'PUJA · RESTAURA · VENDE', zh: '盲拍 · 洗护 · 鉴伪' },
  'app.loading': { en: 'Opening storage vault...', es: 'Abriendo almacén...', zh: '正在拉开仓库卷帘门...' },
  'hud.cash': { en: 'Cash', es: 'Efectivo', zh: '现金' },
  'hud.rank': { en: 'Lv.{lv}', es: 'Nv.{lv}', zh: '声望 Lv.{lv}' },
  'hud.rank_up': { en: 'RANK UP! Lv.{lv} · {title}', es: '¡SUBIDA DE RANGO! Nv.{lv} · {title}', zh: '声望晋升！Lv.{lv} · {title}' },
  'hud.shop': { en: 'Shop', es: 'Tienda', zh: '店铺升级' },
  'hud.contracts': { en: 'Contracts', es: 'Encargos', zh: '悬赏委托' },
  'hud.gallery': { en: 'Gallery', es: 'Galería', zh: '私人展馆' },
  'hud.menu': { en: 'Menu', es: 'Menú', zh: '菜单' },
  'menu.lang': { en: 'Language', es: 'Idioma', zh: '语言切换' },
  'menu.bgm': { en: 'Background Music', es: 'Música de Fondo', zh: '背景音乐' },
  'menu.on': { en: 'ON', es: 'SÍ', zh: '开' },
  'menu.off': { en: 'OFF', es: 'NO', zh: '关' },
  'menu.tutorial': { en: 'Replay Guide', es: 'Repetir Guía', zh: '重看引导' },
  'menu.reset': { en: 'Reset Career', es: 'Reiniciar Carrera', zh: '重置存档' },
  'menu.reset_confirm': { en: 'Click Again to Reset', es: 'Pulsa Otra Vez', zh: '再点一次确认重置' },
  'menu.reset_hint': { en: 'Clears cash, gallery & upgrades. Click Reset again within 5s.', es: 'Borra dinero, galería y mejoras. Pulsa otra vez en 5s.', zh: '将清空现金、展馆与升级，5 秒内再点一次确认。' },
  'common.per_lot': { en: '/lot', es: '/lote', zh: '/场' },

  // Chapters & Ranks
  'rank.1': { en: 'Yard Picker', es: 'Buscador Novel', zh: '车库新人' },
  'rank.2': { en: 'Port Scout', es: 'Ojeador Portuario', zh: '港口买手' },
  'rank.3': { en: 'Vault Broker', es: 'Corredor de Bóvedas', zh: '密室经纪' },
  'rank.4': { en: 'Relic Specialist', es: 'Especialista en Reliquias', zh: '古玩行家' },
  'rank.5': { en: 'Master Restorer', es: 'Maestro Restaurador', zh: '修复大师' },
  'rank.6': { en: 'Curator Patron', es: 'Mecenas de Galería', zh: '展馆名流' },
  'rank.7': { en: 'Global Syndicate', es: 'Sindicato Global', zh: '跨国大亨' },
  'rank.8': { en: 'Heritage Legend', es: 'Leyenda del Patrimonio', zh: '传世传奇' },
  'rank.9': { en: 'Royal Appraiser', es: 'Tasador Real', zh: '皇家特聘鉴宝官' },
  'rank.10': { en: 'Freeport Sovereign', es: 'Soberano de Bóvedas', zh: '自由港巨擘' },
  'rank.11': { en: 'Grand Archivist', es: 'Gran Archivista', zh: '世纪大档案长' },
  'rank.12': { en: 'Eternal Mythmaker', es: 'Forjador de Mitos', zh: '不朽传奇宗师' },

  // Act 1: Auction & Mutators & Vendetta
  'act1.chapter_switcher': { en: '{unlocked}/{total} Yards', es: '{unlocked}/{total} Salas', zh: '已解锁 {unlocked}/{total}' },
  'act1.chapter_prev': { en: 'Previous yard', es: 'Sala anterior', zh: '上一章' },
  'act1.chapter_next': { en: 'Next yard', es: 'Siguiente sala', zh: '下一章' },
  'act1.chapter_lock': { en: 'Need Lv.{rank} or {gal} Gallery', es: 'Req. Nv.{rank} o {gal} en Galería', zh: '需声望 Lv.{rank} 或展馆 {gal} 件' },
  'act1.lot_badge': { en: 'UNIT #{num}', es: 'LOTE #{num}', zh: '盲仓 #{num}' },
  'act1.vendetta_badge': { en: 'Grudge x{n}', es: 'Rivalidad x{n}', zh: '宿敌寻仇 x{n}' },
  'act1.rebate_notice': { en: 'Blackout Vault rebate: +${amt} credited!', es: '¡Reembolso del 12% por apagón: +${amt}!', zh: '断电暗仓优惠！立返 12% 拍费 +${amt}！' },
  'act1.double_haul_note': { en: 'Bonus Crate: {item} (+${amt})', es: 'Caja Extra: {item} (+${amt})', zh: '连环附赠：{item} (+${amt})' },
  'act1.contract_strip': { en: 'Active Contract: {title} ({cur}/{tgt})', es: 'Encargo Activo: {title} ({cur}/{tgt})', zh: '当前委托：{title} ({cur}/{tgt})' },
  'act1.contract_none': { en: 'All VIP contracts claimed · Open Contracts to draw more', es: 'Encargos cobrados · Abre Encargos para nuevos', zh: '悬赏已结算 · 点击右上角领取新单' },
  'act1.reserve': { en: 'Opening Reserve', es: 'Precio Base', zh: '起拍底价' },
  'act1.highest': { en: 'Current Bid', es: 'Puja Actual', zh: '当前最高价' },
  'act1.leader_none': { en: 'No Bids Yet', es: 'Sin Pujas', zh: '待举牌' },
  'act1.leader_you': { en: 'You Lead', es: 'Tú Lideras', zh: '你正在领拍' },
  'act1.tag_lead': { en: 'LEADING', es: 'LIDERA', zh: '领拍中' },
  'act1.tag_sweat': { en: 'SWEATING', es: 'NERVIOSO', zh: '冒汗诈唬' },
  'act1.tag_skeptic': { en: 'DOUBTFUL', es: 'ESCÉPTICO', zh: '存疑退拍' },
  'act1.tag_fold': { en: 'FOLDED', es: 'PASÓ', zh: '已弃拍' },
  'act1.flashlight_hint': { en: 'Sweep the flashlight and hold 0.9s on markers to inspect', es: 'Barre con la linterna y mantén 0.9s en los marcadores', zh: '移动手电筒并悬停 0.9 秒探查三个标记点' },
  'act1.clues_found': { en: 'Clues: {n}/3', es: 'Pistas: {n}/3', zh: '已探线索: {n}/3' },
  'act1.scan_cash': { en: 'X-Ray Probe (-${cost})', es: 'Escáner (-${cost})', zh: '结构扫描 (-${cost})' },
  'act1.scan_ad': { en: 'Free X-Ray Scan', es: 'Escáner Gratis', zh: '广告免费扫描' },
  'act1.scan_done': { en: 'Probe Active', es: 'Escaneado', zh: '已扫描' },
  'act1.btn_bid1': { en: 'Open Bid (${amt})', es: 'Pujar (${amt})', zh: '举牌开拍 (${amt})' },
  'act1.btn_step1': { en: 'Bid +${step} (${amt})', es: 'Subir +${step} (${amt})', zh: '加价 +${step} (${amt})' },
  'act1.btn_step2': { en: 'Jump +${step} (${amt})', es: 'Subir +${step} (${amt})', zh: '强压 +${step} (${amt})' },
  'act1.btn_buyout': { en: 'Buyout · ${amt}', es: 'Compra · ${amt}', zh: '买断 · ${amt}' },
  'act1.btn_pass': { en: 'Pass / Fold', es: 'Pasar', zh: '弃拍坑对手' },
  'act1.next_unit': { en: 'Roll Next Shutter', es: 'Siguiente Lote', zh: '换下一间仓库' },
  'act1.status_wait': { en: 'WAIT', es: 'ESPERA', zh: '待开拍' },
  'act1.auctioneer_intro': { en: '"Sweep the beam, read your rivals, then call your bid."', es: '"Ilumina el interior, lee a tus rivales y puja."', zh: '“先用手电摸清线索、盯紧对手表情，再决定出价！”' },
  'act1.auctioneer_sold_you': { en: '"Hammer down at ${amt}! Unit belongs to you!"', es: '"¡Vendido por ${amt}! ¡El lote es tuyo!"', zh: '“落槌成交！${amt} 拿下这间仓库！”' },
  'act1.auctioneer_sold_rival': { en: '"Sold to {name} for ${amt}!"', es: '"¡Vendido a {name} por ${amt}!"', zh: '“${amt} 成交，归 {name} 所有！”' },
  'act1.bluff_trap_title': { en: 'BLUFF TRAP SPRUNG!', es: '¡CAYÓ EN LA TRAMPA!', zh: '漂亮！成功反杀设局坑惨对手！' },
  'act1.bluff_trap_body': { en: '{name} overpaid for a dud locker! Smart-fold bounty +${bonus}.', es: '¡{name} pagó de más por un lote sospechoso! Bono por pasar: +${bonus}.', zh: '{name} 高价接盘了问题仓！你凭老道眼力赚取止损赏金 +${bonus}。' },
  'act1.rival_won_body': { en: '{name} won the room. Roll up the next shutter.', es: '{name} se llevó el lote. Vamos con la siguiente persiana.', zh: '{name} 截胡拿下了这间仓，准备开下一扇卷帘门吧。' },
  'act1.tarp_title': { en: 'UNIT WON · CLEAR ALL 3 CONTAINERS', es: 'LOTE GANADO · ABRE LOS 3 CONTENEDORES', zh: '竞拍胜利 · 整仓 3 件货品归你所有' },
  'act1.tarp_won_sub': { en: 'Crack open the crate, tarp & case to cash out side finds and haul the main relic.', es: 'Abre la caja, la lona y el maletín para cobrar los extras y llevar la pieza principal al taller.', zh: '掀开帆布与两侧箱柜：副件杂物当场变现，核心主藏品送往工坊精修。' },
  'act1.tarp_btn': { en: 'Open All & Haul Finds', es: 'Abrir Todo y Recoger', zh: '开启整仓并收入工坊' },
  'act1.haul_crate': { en: 'Left Crate · Cashed', es: 'Caja · Cobrado', zh: '左木箱 · 当场变现' },
  'act1.haul_main': { en: 'Main Relic · Workshop', es: 'Pieza · Al Taller', zh: '主藏品 · 送往工坊' },
  'act1.haul_case': { en: 'Right Case · Cashed', es: 'Maletín · Cobrado', zh: '右皮箱 · 当场变现' },
  'act1.haul_bonus': { en: 'Double Haul · Cashed', es: 'Doble Botín · Cobrado', zh: '连环附赠 · 当场变现' },
  'act1.daily_tag': { en: 'DAILY 2X', es: 'DIARIO 2X', zh: '今日双倍' },
  'act1.tarp_empty_title': { en: 'Empty Unit · Scrap Only', es: 'Lote Vacío · Solo Chatarra', zh: '惨遭空仓 · 仅余废旧杂物' },
  'act1.tarp_empty_body': { en: 'No main relic inside. Sold off the loose scrap for +${scrap}.', es: 'No había reliquia principal. Vendiste la chatarra por +${scrap}.', zh: '帆布下没有主件珍宝，仅清运废品回收变现 +${scrap}。' },
  'act1.btn_empty_refund_ad': { en: 'Ad: Claim 80% Locker Insurance (+${amt})', es: 'Anuncio: Reclamar 80% de Seguro (+${amt})', zh: '看广告申请仓管退赔 (+${amt})' },
  'act1.empty_refund_done': { en: 'Insurance payout +${amt} credited!', es: '¡Reembolso del seguro (+${amt}) acreditado!', zh: '仓管退赔款 +${amt} 已到账！' },
  'act1.tarp_found_scrap': { en: 'Side Scrap +${scrap} collected!', es: '¡Chatarra extra +${scrap}!', zh: '顺带清运杂物变现 +${scrap}！' },
  'act1.to_workshop': { en: 'Take to Workshop Bench', es: 'Llevar al Taller', zh: '搬上工坊修复台' },
  'act1.variance.standard': { en: 'Standard Lot', es: 'Lote Estándar', zh: '常规成色' },
  'act1.variance.sleeper': { en: 'Sleeper Find (1.65x)', es: 'Joya Oculta (1.65x)', zh: '罕见捡漏 (1.65x)' },
  'act1.variance.mythic': { en: 'Mythic Jackpot (2.8x)', es: 'Tesoro Mítico (2.8x)', zh: '传世大漏 (2.8x)' },

  // Rivals
  'rival.joe.name': { en: 'Scrapper Joe', es: 'Joe Chatarra', zh: '废铁老乔' },
  'rival.joe.role': { en: 'Scrap Value Hawk', es: 'Tasador de Chatarra', zh: '废品底价标尺' },
  'rival.elena.name': { en: 'Curator Elena', es: 'Curadora Elena', zh: '毒眼伊莲娜' },
  'rival.elena.role': { en: 'Antique Specialist', es: 'Experta en Arte', zh: '学院派鉴宝师' },
  'rival.tex.name': { en: 'Wildcard Tex', es: 'Tex el Audaz', zh: '德州狂徒泰克斯' },
  'rival.tex.role': { en: 'Bluff & Pressure', es: 'Farolero', zh: '高风险诈唬王' },

  // Act 2: Workshop
  'act2.phase_clean': { en: '1. Clean Layers', es: '1. Limpiar Capas', zh: '1. 去泥除垢' },
  'act2.phase_surgery': { en: '2. Micro-Surgery', es: '2. Microcirugía', zh: '2. 材质微手术' },
  'act2.phase_verify': { en: '3. Field Guide & Stamp', es: '3. Peritaje y Sello', zh: '3. 鉴伪盖章' },
  'act2.grime': { en: 'Surface Grime', es: 'Suciedad', zh: '表层泥垢' },
  'act2.patina': { en: 'Aged Patina', es: 'Pátina', zh: '深层氧化' },
  'act2.polish': { en: 'Mirror Luster', es: 'Brillo', zh: '镜面光泽' },
  'act2.scratches': { en: 'Scratches: {n}', es: 'Arañazos: {n}', zh: '表面划伤: {n}' },
  'act2.btn_repair_ad': { en: 'Ad: Fix Scratches', es: 'Anuncio: Quitar Arañazos', zh: '广告无痕修复' },
  'act2.repair_ad_done': { en: 'Flawless buff complete! Scratches cleared & polish at 100%!', es: '¡Pulido impecable! Arañazos eliminados y brillo al 100%.', zh: '大师无痕精修完成！划伤清零且光泽拉满 100%！' },
  'act2.tool_sponge': { en: 'Wet Sponge', es: 'Esponja', zh: '湿润海绵' },
  'act2.tool_sponge_sub': { en: 'Clears outer grime', es: 'Quita la suciedad exterior', zh: '软化去除表层泥尘' },
  'act2.tool_polish': { en: 'Buff Wheel', es: 'Pulidora', zh: '抛光绒轮' },
  'act2.tool_polish_sub': { en: 'Restores gleam', es: 'Saca brillo', zh: '擦亮镜面光泽' },
  'act2.tool_loupe': { en: '2.5x Loupe', es: 'Lupa 2.5x', zh: '2.5x 放大镜' },
  'act2.tool_uv': { en: 'UV Lamp', es: 'Luz UV', zh: 'UV 紫光灯' },
  'act2.tool_surgery': { en: 'Precision', es: 'Precisión', zh: '专属精修' },
  'act2.scratch_warn': { en: 'Too rough! Clear grime with the Sponge first!', es: '¡Demasiado brusco! Limpia la suciedad con la esponja primero.', zh: '下重手了！请先用海绵去泥再深层清理！' },
  'act2.polish_dirty_warn': { en: 'Clean off surface grime and patina first before using the Buff Wheel!', es: '¡Limpia primero la suciedad y la pátina antes de usar la pulidora!', zh: '请先清除表面污垢与锈层，再用抛光绒轮打磨出光！' },
  'act2.auto_finish': { en: '95% reached — Master Finish!', es: '95% alcanzado — ¡Acabado Maestro!', zh: '清洁突破 95% — 触发大师收尾扫光！' },
  'act2.polish_finish': { en: 'Mirror luster 100%! Showroom gleam achieved!', es: '¡Brillo espejo al 100%! Acabado de vitrina.', zh: '镜面光泽达成 100%！藏品焕发博物馆级宝光！' },
  'act2.surgery_locked': { en: 'Clean 85%+ to unlock Micro-Surgery', es: 'Limpia al 85%+ para desbloquear microcirugía', zh: '总体清洁达 85% 解锁材质专属微手术' },
  'act2.surgery_done': { en: 'Micro-Surgery Complete!', es: '¡Microcirugía completa!', zh: '专属精修工序完美达成！' },
  'act2.surgery_mech_hint': { en: 'Oil the 3 seized pivots, then test the mechanism', es: 'Lubrica los 3 pivotes trabados y prueba el mecanismo', zh: '点油润滑 3 处锈死轴承，随后测试机械运转' },
  'act2.surgery_mech_btn': { en: 'Test Mechanism', es: 'Probar Mecanismo', zh: '拨动发条/机构测试' },
  'act2.surgery_cer_hint': { en: 'Trace the lit gold seam smoothly from point 1 to the end', es: 'Traza la grieta dorada con suavidad de inicio a fin', zh: '用金缮笔从 1 号亮点顺着裂纹连贯描合' },
  'act2.surgery_can_hint': { en: 'Wipe the 3 yellowed varnish zones with the solvent swab', es: 'Retira el barniz amarillento en las 3 zonas con el hisopo', zh: '用溶剂棉签拭去 3 处泛黄老清漆，还原真彩' },
  'act2.surgery_ele_hint': { en: 'Solder the 2 oxidized pads, then flip the Power Switch', es: 'Suelda los 2 contactos oxidados y enciende el equipo', zh: '补焊 2 处氧化接点，然后推上实体电源开关' },
  'act2.surgery_ele_btn': { en: 'Power On Device', es: 'Encender Equipo', zh: '推上实体电源开关' },
  'act2.guide_title': { en: 'Appraiser Field Guide', es: 'Guía del Tasador', zh: '行家鉴伪手札' },
  'act2.guide_toggle': { en: 'Field Guide', es: 'Guía', zh: '翻看鉴伪手札' },
  'act2.inspect_prompt': { en: 'Clean the mark area & inspect with Loupe/UV', es: 'Limpia la zona marcada y revísala con Lupa o UV', zh: '擦净高亮区并切放大镜/紫光灯悬停查验暗记' },
  'act2.inspect_dirty_warn': { en: 'Mark obscured by grime — scrub clean with the Sponge first!', es: '¡Marca cubierta de suciedad! Límpiala con la esponja primero.', zh: '泥垢遮挡了暗记，请先用湿润海绵擦净此处！' },
  'act2.inspect_real': { en: 'Observed: {mark}', es: 'Observado: {mark}', zh: '镜下特征：{mark}' },
  'act2.inspect_fake': { en: 'Observed Flaw: {flaw}', es: 'Fallo visto: {flaw}', zh: '发现破绽：{flaw}' },
  'act2.affix_discovered': { en: 'Provenance: {label}', es: 'Procedencia: {label}', zh: '身世词条：{label}' },
  'act2.cache_found_banner': { en: 'HIDDEN COMPARTMENT FOUND: {title} (+${amt})', es: 'COMPARTIMENTO OCULTO: {title} (+${amt})', zh: '发现暗格惊喜：{title} (+${amt})' },
  'act2.stamp_real': { en: 'Stamp Genuine', es: 'Sellar Auténtico', zh: '盖真品章' },
  'act2.stamp_fake': { en: 'Stamp Replica', es: 'Sellar Réplica', zh: '盖仿品章' },
  'act2.stamp_hint_pending': {
    en: 'Inspect with Loupe/UV first: honest Replica pays a safe rebate +65 XP; faking Genuine risks heavy fines!',
    es: 'Inspecciona con Lupa o UV antes de sellar: Réplica honesta da reembolso y +65 XP; fingir Auténtico arriesga multas.',
    zh: '先用放大镜/UV验伪再盖章：如实盖仿品章稳拿回血补贴+65声望；假货硬盖真品章穿帮将重罚！'
  },
  'act2.stamp_hint_genuine': {
    en: 'Authenticity confirmed! Stamp Genuine for full value or Gallery display.',
    es: '¡Autenticidad confirmada! Sella Auténtico para valor total o exponer en Galería.',
    zh: '已验明为真品！盖【真品章】可高价议价或收入展馆每场吃分红。'
  },
  'act2.stamp_hint_counterfeit': {
    en: 'Forgery spotted! Stamp Replica for a safe rebate +65 XP, or bluff Genuine for big cash; get caught and pay a steep fine.',
    es: '¡Falsificación detectada! Sella Réplica (+65 XP y pago seguro) o arriésgate como Auténtico: si te pillan, multa grave.',
    zh: '已验出仿品破绽！盖【仿品章】稳拿回血价+65声望；硬盖【真品章】可赌高价，但被识破将倒扣巨额罚金！'
  },
  'act2.go_counter': { en: 'Take to Front Counter', es: 'Ir al Mostrador', zh: '端上当铺交易柜台' },

  // Act 3: Counter & Gallery
  'act3.title': { en: 'FRONT SHOP COUNTER', es: 'MOSTRADOR DE TIENDA', zh: '前店柜台 · 筹码博弈' },
  'act3.mood_cold': { en: 'Skeptical', es: 'Escéptico', zh: '兴趣冷淡' },
  'act3.mood_curious': { en: 'Interested', es: 'Interesado', zh: '正在观望' },
  'act3.mood_eager': { en: 'Eager', es: 'Entusiasmado', zh: '渴望拿下' },
  'act3.mood_maxed': { en: 'Hooked!', es: '¡Convencido!', zh: '志在必得！' },
  'act3.mood_walked': { en: 'Walked Out', es: 'Se Marchó', zh: '拂袖离店' },
  'act3.current_offer': { en: 'Buyer Offer', es: 'Oferta Actual', zh: '当前买家出价' },
  'act3.margin_paid': { en: 'Cost ${cost} · Est. Net {sign}${net}', es: 'Coste ${cost} · Neto {sign}${net}', zh: '拍价 ${cost} · 预计盈亏 {sign}${net}' },
  'act3.patience': { en: 'Patience', es: 'Paciencia', zh: '剩余耐心' },
  'act3.chips_title': { en: 'Play Bargaining Chips', es: 'Jugar Fichas de Valor', zh: '打出修复卖点筹码（提升出价与热情）' },
  'act3.chips_limit_title': { en: 'Play Bargaining Chips ({used}/{max} Slots)', es: 'Jugar Fichas ({used}/{max} Ranuras)', zh: '打出修复卖点筹码（槽位 {used}/{max}）' },
  'act3.buyer_match': { en: 'Preferred', es: 'Afinidad', zh: '偏好契合' },
  'act3.chip_fav_hint': { en: 'Buyer Favorite (+25% Match)', es: 'Favorito (+25% Afinidad)', zh: '契合买家口味 (+25% 暴击)' },
  'act3.chips_max_reached': { en: 'Max {max} chips played for this deal!', es: '¡Máximo de {max} fichas jugadas!', zh: '本单最多打出 {max} 张卖点筹码！' },
  'act3.chip_clean': { en: 'Mirror Clean', es: 'Limpieza Espejo', zh: '镜面精洗' },
  'act3.chip_surgery': { en: 'Masterwork', es: 'Obra Maestra', zh: '绝活精修' },
  'act3.chip_provenance': { en: 'Certified Mark', es: 'Sello Verificado', zh: '真品封签' },
  'act3.chip_synergy': { en: 'Shop Prestige', es: 'Prestigio Local', zh: '名店溢价' },
  'act3.chip_affix': { en: 'Provenance Story', es: 'Historia Única', zh: '稀缺身世词条' },
  'act3.chip_cache': { en: 'Secret Cache Proof', es: 'Prueba Secreta', zh: '夹层实物佐证' },
  'act3.btn_steady': { en: 'Steady Ask (+12%)', es: 'Pedir +12%', zh: '稳健抬价 (+12%)' },
  'act3.btn_bold': { en: 'Bold Push (+26%)', es: 'Presionar +26%', zh: '强硬叫价 (+26%)' },
  'act3.btn_sell': { en: 'Accept & Sell (${amt})', es: 'Vender (${amt})', zh: '成交收款 (${amt})' },
  'act3.btn_keep': { en: 'Display in Gallery (+${royalty}/lot)', es: 'Exponer (+${royalty}/lote)', zh: '收入后墙展柜 (+${royalty}/场)' },
  'act3.btn_keep_fake_blocked': { en: 'Fake — Sell Only', es: 'Falso — Solo venta', zh: '仿品无法入柜' },
  'act3.btn_keep_replica_blocked': { en: 'Replica — Sell Only', es: 'Réplica — Solo venta', zh: '仿品仅可售出' },
  'act3.keep_success_featured': { en: 'Displayed in Gallery & placed on a Front Showcase Pedestal (+50% royalties)!', es: '¡Exhibido en la Galería y destacado en un pedestal (+50% ingresos)!', zh: '已收入后墙展柜并自动摆上前店特展台（门票分红 +50%）！' },
  'act3.keep_success_gallery': { en: 'Enshrined in Private Gallery! Open Gallery to manage your 3 Showcase Pedestals.', es: '¡Guardado en la Galería Privada! Ábrela para gestionar los 3 pedestales.', zh: '已收入后墙私家典藏馆！打开私人展馆可调整前店 3 座特展台。' },
  'act3.keep_updated_gallery': { en: 'Gallery display upgraded with your new restoration record!', es: '¡Registro de la Galería actualizado con esta nueva restauración!', zh: '已用本次修复成果更新展柜中的藏品纪录！' },
  'act3.keep_rejected_fake': { en: 'Gallery Curator rejected it: hidden counterfeit detected! Sell it at the counter instead.', es: 'El curador detectó una falsificación oculta. ¡Véndela en el mostrador!', zh: '展馆复核未通过：检测到这是隐蔽仿品，无法收入展柜！请在柜台直接售出。' },
  'act3.keep_rejected_replica': { en: 'Replicas cannot enter the Private Gallery — sell it at the counter for an honest rebate!', es: 'Las réplicas no entran en la Galería. ¡Véndela en el mostrador!', zh: '现代仿品无法收入典藏展柜，请在柜台直接卖给买家！' },
  'act3.recap_open_gallery': { en: 'View in Gallery', es: 'Ver en Galería', zh: '查看展柜' },
  'act3.btn_curator_ad': { en: 'Ad: Call VIP Curator (+25%)', es: 'Anuncio: Llamar Curador VIP (+25%)', zh: '看广告请总馆长加价 (+25%)' },
  'act3.btn_rescue_ad': { en: 'Ad: Win Back {name} (+2 Patience)', es: 'Anuncio: Traer de Vuelta a {name} (+2 Paciencia)', zh: '看广告请行会公关挽回 {name}（恢复 2 点耐心）' },
  'act3.rescue_success': { en: '{name} returned to the counter for another look!', es: '¡{name} volvió al mostrador para negociar!', zh: '{name} 被行会公关请回柜台继续谈价！' },
  'act3.btn_waive_fine_ad': { en: 'Ad: Legal Shield (Refund +${fine} & +45 XP)', es: 'Anuncio: Escudo Legal (Reembolso +${fine} y +45 XP)', zh: '看广告启用行会律师担保（退回罚金 +${fine} 并恢复 45 声望）' },
  'act3.fraud_waived_note': { en: 'Guild Legal Shield covered the fine & protected your reputation!', es: '¡El Escudo Legal cubrió la multa y protegió tu reputación!', zh: '行会律师已摆平索赔，罚金全额退回且声望无损！' },
  'act3.goal_upgrade_ready': { en: 'Upgrade Ready: You can afford {target}! Open Shop.', es: '¡Mejora lista! Ya puedes comprar {target} en la Tienda.', zh: '下阶段目标已就绪：现金已够升级【{target}】，可点顶部店铺强化！' },
  'act3.goal_upgrade_left': { en: 'Next Upgrade ({target}): ${left} more to go ({pct}%)', es: 'Siguiente mejora ({target}): faltan ${left} ({pct}%)', zh: '距离升级【{target}】仅差 ${left}（进度 {pct}%）' },
  'act3.goal_chapter_left': { en: 'Next Chapter ({name}): {left} more Gallery relics or Lv.{rank}', es: 'Siguiente Capítulo ({name}): faltan {left} reliquias o Nv.{rank}', zh: '距离解锁新章节【{name}】还需典藏 {left} 件真品（或升至 Lv.{rank}）' },
  'act3.fraud_caught': { en: 'FRAUD DETECTED! {name} spotted the forgery and fined you -{fine} (-45 XP)!', es: '¡FRAUDE DETECTADO! {name} descubrió la falsificación y te multó con -{fine} (-45 XP).', zh: '当场穿帮！{name} 识破假章，货品拒收并倒扣罚金 -{fine}、声望 -45！' },
  'act3.fraud_bluff_win': { en: 'Bluff succeeded! {name} bought it as genuine!', es: '¡Farol exitoso! ¡{name} pagó el precio completo!', zh: '瞒天过海成功！{name} 没看出破绽照单全收！' },
  'act3.honest_replica_win': { en: 'Honest Replica certified! Guild rebate included & +65 Bonus XP.', es: '¡Réplica declarada con honestidad! Bono del gremio incluido y +65 XP.', zh: '诚信鉴伪获赞！已按道具回收回血结算，并额外奖励 +65 声望！' },
  'act3.pushback': { en: 'Too steep! {name} narrowed their eyes.', es: '¡Muy caro! {name} frunce el ceño.', zh: '叫价太狠！{name} 皱起了眉头。' },
  'act3.walkout': { en: '{name} walked out! Try another buyer or display it in your gallery.', es: '{name} se marchó. Prueba con otro comprador o expón la pieza.', zh: '{name} 甩袖走人了！请换位买家再谈或留馆展出。' },
  'act3.recap_title': { en: 'EPISODE LEDGER', es: 'BALANCE DEL LOTE', zh: '本单盈亏结算' },
  'act3.recap_cost': { en: 'Auction Cost', es: 'Coste Subasta', zh: '拍仓成本' },
  'act3.recap_scrap': { en: 'Scrap + Bounties', es: 'Chatarra y Primas', zh: '废品与设局赏金' },
  'act3.recap_sale': { en: 'Counter Sale', es: 'Venta en Mostrador', zh: '柜台成交' },
  'act3.recap_royalty': { en: 'Gallery Royalties', es: 'Entradas Galería', zh: '展馆门票分成' },
  'act3.recap_commission': { en: 'Contract Bonus', es: 'Prima Encargo', zh: '委托悬赏结算' },
  'act3.recap_net': { en: 'Net Profit', es: 'Beneficio Neto', zh: '本单净利' },
  'act3.recap_next': { en: 'Next Auction Unit', es: 'Siguiente Subasta', zh: '返回前场开启下一拍' },

  // Buyers
  'buyer.marcus.name': { en: 'Marcus Cole', es: 'Marcus Cole', zh: '马库斯 · 道具商' },
  'buyer.marcus.tag': { en: 'Props, Replicas & Practical Gear', es: 'Atrezzo, Réplicas y Equipo', zh: '专收实用器具与诚实仿品' },
  'buyer.victoria.name': { en: 'Victoria Laurent', es: 'Victoria Laurent', zh: '维多利亚 · 画廊主' },
  'buyer.victoria.tag': { en: 'Fine Art, Jade & Ceramics', es: 'Arte, Jade y Cerámica', zh: '高价收书画陶瓷 · 极易识破假章' },
  'buyer.arthur.name': { en: 'Arthur Vance', es: 'Arthur Vance', zh: '亚瑟 · 科技大亨' },
  'buyer.arthur.tag': { en: 'Watches, Optics & Tech', es: 'Relojes, Óptica y Tecnología', zh: '重金收精密机械与老电子' },
  'buyer.helena.name': { en: 'Dr. Helena Sato', es: 'Dra. Helena Sato', zh: '佐藤博士 · 策展人' },
  'buyer.helena.tag': { en: 'A/S Certified Masterworks', es: 'Obras Maestras A/S', zh: '只爱 S/A 级真品 · 溢价天花板' },
  'buyer.raven.name': { en: 'The Raven Broker', es: 'El Cuervo', zh: '鸦先生 · 暗线经纪' },
  'buyer.raven.tag': { en: 'Grey Market · No Questions Asked', es: 'Mercado Gris · Sin Preguntas', zh: '黑市暗线渠道 · 专收灰色来历狠货' },

  // Buyer Hero Stage Quotes
  'buyer.marcus.line_cold': { en: '"Rough shape, friend. Clean it up right or my cash stays put."', es: '"Mal estado, amigo. Déjalo impecable o guardo mi dinero."', zh: '“品相一般啊老兄，拿不出实打实的洗护水准我可不加价。”' },
  'buyer.marcus.line_curious': { en: '"Solid everyday hardware. Got a hidden compartment or clean polish?"', es: '"Buena pieza práctica. ¿Trae compartimento oculto o buen pulido?"', zh: '“挺扎实的老物件，要是有镜面精洗或者暗格发现还能再谈。”' },
  'buyer.marcus.line_eager': { en: '"Now that moves fast on set! Give me one clean closing number."', es: '"¡Eso se vende rápido en rodaje! Dame una buena cifra final."', zh: '“这成色上道具行转手极快！给个痛快价咱们成交！”' },
  'buyer.marcus.line_maxed': { en: '"Top dollar right there. Sign before my prop truck leaves!"', es: '"Es mi tope máximo, ¡cerremos antes de que salga el camión!"', zh: '“这已经是我的底仓极限价了，再加我真得去收下一家了！”' },
  'buyer.marcus.line_walked': { en: '"Too rich for props. Good luck elsewhere."', es: '"Demasiado caro para atrezzo. Suerte fuera."', zh: '“当道具收太贵了，不奉陪啦。”' },

  'buyer.victoria.line_cold': { en: '"Gallery clients inspect every inch. Prove its pedigree to me."', es: '"Mis clientes revisan cada detalle. Demuéstrame su pedigrí."', zh: '“画廊老主顾挑剔得很，让我看到它的出身与光泽再说话。”' },
  'buyer.victoria.line_curious': { en: '"Lovely restoration texture. Tell me the story behind this piece."', es: '"Hermosa textura restaurada. Cuéntame la historia de esta pieza."', zh: '“修复质感不错，这件器物背后有什么身世故事吗？”' },
  'buyer.victoria.line_eager': { en: '"What presence! It belongs in a velvet display case."', es: '"¡Qué presencia! Merece una vitrina de terciopelo."', zh: '“绝佳的展陈气韵！它就该摆在我画廊的丝绒展柜里！”' },
  'buyer.victoria.line_maxed': { en: '"My final offer is on the table. Don\'t push your luck."', es: '"Mi última oferta está sobre la mesa. No tientes a la suerte."', zh: '“画廊预算已经顶到天花板了，见好就收吧。”' },
  'buyer.victoria.line_walked': { en: '"Unacceptable terms. My gallery acquires with dignity."', es: '"Condiciones inaceptables. Mi galería compra con criterio."', zh: '“恕难从命，画廊收货讲究体面与分寸。”' },

  'buyer.arthur.line_cold': { en: '"Dead hardware is just a paperweight. Show me real craftsmanship."', es: '"Si no funciona, es chatarra. Muéstrame precisión de verdad."', zh: '“不带精密微调的老家伙就是废铁，得看真功夫。”' },
  'buyer.arthur.line_curious': { en: '"Clean dial and crisp tolerances. Does the inner mechanism hold up?"', es: '"Esfera limpia y buenos ajustes. ¿Responde el mecanismo?"', zh: '“盘面挺干净，内部机芯和原厂标牌经得起查验吗？”' },
  'buyer.arthur.line_eager': { en: '"Brilliant engineering! I\'ll wire the funds as soon as you say yes."', es: '"¡Ingeniería brillante! Transfiero fondos en cuanto aceptes."', zh: '“绝妙的工业美学！你点头我就立刻转款！”' },
  'buyer.arthur.line_maxed': { en: '"Every cog is priced in. Take this check while it stands."', es: '"Cada engranaje está pagado. Toma este cheque ahora."', zh: '“每一颗齿轮的溢价我都算足了，别犹豫了。”' },
  'buyer.arthur.line_walked': { en: '"Way overpriced. I\'ll source one elsewhere."', es: '"Demasiado caro. Buscaré otro ejemplar."', zh: '“溢价太离谱，我去别的港口看货。”' },

  'buyer.helena.line_cold': { en: '"Only A or S grade certified originals earn my private fund."', es: '"Solo originales certificados A o S entran en mi fondo."', zh: '“我只看重 A/S 级精修且印证无误的真品。”' },
  'buyer.helena.line_curious': { en: '"Impressive provenance. Let\'s inspect your restoration."', es: '"Buena documentación. Revisemos tu restauración."', zh: '“考据相当严谨，继续亮出你的修复依据吧。”' },
  'buyer.helena.line_eager': { en: '"Museum-grade conservation. Our foundation will pay top dollar."', es: '"¡Conservación de museo! Nuestra fundación pagará lo máximo."', zh: '“博物馆级的抢救性修复！基金会将给你最高规格报价！”' },
  'buyer.helena.line_maxed': { en: '"That\'s the foundation\'s ceiling. Not a cent beyond appraisal."', es: '"Es el techo de la fundación, ni un centavo más."', zh: '“这是基金会授权的最高上限，绝不再退让半分。”' },
  'buyer.helena.line_walked': { en: '"Negotiation over. Integrity requires restraint."', es: '"Negociación terminada. El rigor exige límites."', zh: '“谈判结束，专业操守不允许无底线妥协。”' },

  'buyer.raven.line_cold': { en: '"Clean records bore me. Got anything with a shadow or secret inside?"', es: '"Los papeles limpios aburren. ¿Hay algún secreto o sombra?"', zh: '“太循规蹈矩可没意思，有暗格或灰色来历才叫狠货。”' },
  'buyer.raven.line_curious': { en: '"Now you have my attention. Slip the juicy details across the baize."', es: '"Tienes mi atención. Pasa los detalles discretos por el tapete."', zh: '“有点意思了……把夹层和来历悄悄递过来。”' },
  'buyer.raven.line_eager': { en: '"My private client loves pieces nobody else dares catalog. Deal?"', es: '"Mi cliente adora piezas sin registro público. ¿Trato?"', zh: '“我的神秘买家最爱这种见不得光的稀罕货，开个价？”' },
  'buyer.raven.line_maxed': { en: '"Cash envelope is thick enough. Take it before the lights come on."', es: '"El sobre ya pesa bastante. Tómalo antes de que amanezca."', zh: '“信封里的现金够厚了，见好就拿走吧。”' },
  'buyer.raven.line_walked': { en: '"Too much heat for my taste. I\'m out."', es: '"Demasiada atención para mi gusto. Me esfumo."', zh: '“风声太紧、要价太高，咱们后会有期。”' },

  // Gallery, Showcase, Contracts & Shop Modals
  'modal.gallery_title': { en: 'PRIVATE SHOP GALLERY ({n}/{max})', es: 'GALERÍA PRIVADA ({n}/{max})', zh: '后墙私家典藏馆 ({n}/{max})' },
  'modal.gallery_sub': { en: 'Complete 6-piece wings for +25% bonus royalties & curate 3 Showcase Pedestals.', es: 'Completa salas de 6 piezas (+25% ingresos) y destaca 3 pedestales.', zh: '每集齐 6 件套展区全馆门票 +25%；策展台精选 3 件套另有额外联动加成！' },
  'modal.wing_set_bonus': { en: '+25% SET', es: '+25% SALA', zh: '+25% 全套' },
  'modal.contract_reward': { en: '+${cash} · +{seals} Seals', es: '+${cash} · +{seals} Sellos', zh: '+${cash} · +{seals} 印章' },
  'modal.showcase_title': { en: 'CURATED FRONT SHOWCASE (3 PEDESTALS)', es: 'EXPOSICIÓN DESTACADA (3 PEDESTALES)', zh: '前店策展核心台（至多挂出 3 件联动增幅）' },
  'modal.showcase_sub': { en: 'Featured items earn +50% royalties. Match 2+ from the same wing/material for +10% to +16% counter prices!', es: 'Piezas destacadas: +50% entradas. Combina 2+ de igual sala o material: +10% a +16% en ventas.', zh: '登台藏品门票立涨 50%；集齐同材料或同厅主题，前店卖价再涨 +10%～+16%！' },
  'modal.showcase_empty': { en: 'Empty Pedestal', es: 'Pedestal Vacío', zh: '空置特展台' },
  'modal.showcase_empty_click': { en: 'Click to place relic', es: 'Pulsa para exhibir', zh: '点击摆入藏品' },
  'modal.showcase_empty_hint': { en: 'Display genuine relics at Counter', es: 'Exhibe piezas en Mostrador', zh: '前店柜台选「收入后墙展柜」' },
  'modal.showcase_placed_toast': { en: 'Placed {title} on Front Showcase Pedestal (+50% royalties)!', es: '¡{title} colocado en el pedestal (+50% ingresos)!', zh: '已将「{title}」摆上前店特展台（门票 +50%）！' },
  'modal.showcase_need_relic_toast': { en: 'No spare gallery relics yet — choose "Display in Gallery" at the Front Counter after restoring a genuine piece.', es: 'Sin piezas disponibles aún: elige "Exponer" en el Mostrador con una reliquia auténtica.', zh: '暂无可摆入的空闲藏品：修复真品后，在前店柜台点击「收入后墙展柜」即可收藏！' },
  'modal.showcase_add': { en: 'Feature', es: 'Destacar', zh: '置入特展台' },
  'modal.showcase_remove': { en: 'Unfeature', es: 'Retirar', zh: '撤下特展台' },
  'modal.showcase_synergy_active': { en: 'Synergy Active: {desc}', es: 'Sinergia Activa: {desc}', zh: '主题策展联动生效：{desc}' },
  'modal.gallery_sell': { en: 'Consign (+${amt})', es: 'Vender (+${amt})', zh: '寄售变现 (+${amt})' },
  'modal.ticket_vault_label': { en: 'Visitor Ticket Box: +${amt} accumulated', es: 'Taquilla de Visitantes: +${amt} acumulados', zh: '展馆售票箱已攒门票赏金：+${amt}' },
  'modal.ticket_claim_1x': { en: 'Claim +${amt}', es: 'Cobrar +${amt}', zh: '直接领取 +${amt}' },
  'modal.ticket_claim_2x_ad': { en: 'Ad: Claim 2x (+${amt})', es: 'Anuncio: Cobrar 2x (+${amt})', zh: '看广告双倍入账 (+${amt})' },
  'modal.shop_title': { en: 'WORKSHOP & STOREFRONT UPGRADES', es: 'MEJORAS DE TALLER Y TIENDA', zh: '工坊器械与前店装修升级' },
  'modal.tool_tier': { en: 'Tool Precision Lv.{lv}/6', es: 'Precisión de Herramientas Nv.{lv}/6', zh: '修复工具精度 Lv.{lv}/6' },
  'modal.tool_desc': { en: 'Wider scrub radius, faster cleaning & stronger scratch protection.', es: 'Mayor radio, limpieza más rápida y mejor protección contra arañazos.', zh: '扩大笔刷半径、加快清洁速度并提升防划伤容错。' },
  'modal.shop_tier': { en: 'Shop Prestige Lv.{lv}/6', es: 'Prestigio de la Tienda Nv.{lv}/6', zh: '店铺装潢档次 Lv.{lv}/6' },
  'modal.shop_desc': { en: 'Raises all buyer ceilings, gallery royalties & buyer patience.', es: 'Aumenta los límites de oferta, los ingresos de galería y la paciencia.', zh: '永久提高所有买家最高预算、展馆门票分红与谈判耐心。' },
  'modal.contracts_title': { en: 'GUILD CONTRACTS & CHARTER', es: 'ENCARGOS Y PATENTE DE GREMIO', zh: '行会定向委托与宗师特许状' },
  'modal.contracts_inspector': { en: 'Inspector Lin · Appraiser Guild Dispatch', es: 'Inspector Lin · Gremio de Tasadores', zh: '林督察 · 古玩行会特别调度站' },
  'modal.contracts_seals': { en: 'Guild Seals: {n}', es: 'Sellos de Gremio: {n}', zh: '行会特许印章：{n} 枚' },
  'modal.contract_refresh': { en: 'Swap Contract (-${cost})', es: 'Cambiar (-${cost})', zh: '刷新委托 (-${cost})' },
  'modal.contract_refresh_ad': { en: 'Ad: Free Swap', es: 'Anuncio: Cambio Gratis', zh: '看广告免费换' },
  'modal.contract_complete': { en: 'CONTRACT FULFILLED: {title} (+${cash}, +{seals} Seals)', es: 'ENCARGO CUMPLIDO: {title} (+${cash}, +{seals} Sellos)', zh: '悬赏达成：{title}（赏金 +${cash} · 印章 +{seals}）' },
  'modal.alignment_title': { en: 'Guild Standing', es: 'Reputación en el Gremio', zh: '正统与暗线声望倾向' },
  'modal.alignment_orthodox': { en: 'Orthodox Guild +{n}', es: 'Gremio Ortodoxo +{n}', zh: '正统百年行会 +{n}' },
  'modal.alignment_syndicate': { en: 'Shadow Syndicate +{n}', es: 'Sindicato Gris +{n}', zh: '暗线地下名流 +{n}' },
  'modal.prestige_title': { en: 'Master Guild Charter (Tier {tier})', es: 'Patente Maestra del Gremio (Nivel {tier})', zh: '行会大师特许状（当前 Tier {tier}）' },
  'modal.prestige_desc': { en: 'Permanently boosts all shop appraisals by +18% per tier and elevates your vault to Master Guild status.', es: 'Aumenta permanentemente todas las tasaciones en un +18% por nivel y eleva tu bóveda al rango Maestro.', zh: '每签约一级，永久提升全店所有藏品估值 +18%，彰显行会宗师级金库威望。' },
  'modal.prestige_btn': { en: 'Sign Charter (-${cost})', es: 'Firmar Patente (-${cost})', zh: '签约特许 (-${cost})' },
  'modal.upgrade_btn': { en: 'Upgrade (${cost})', es: 'Mejorar (${cost})', zh: '花费 ${cost} 升级' },
  'modal.maxed': { en: 'MAX LEVEL', es: 'NIVEL MÁX', zh: '已满级' },
  'modal.close': { en: 'Close', es: 'Cerrar', zh: '关闭' },
  'bailout.title': { en: 'GUILD EMERGENCY CREDIT', es: 'CRÉDITO DE EMERGENCIA', zh: '行会应急周转金' },
  'bailout.body': { en: 'Cash is below the lowest locker reserve. Claim a guild advance to stay in business.', es: 'Tu efectivo es bajo. Reclama un adelanto para seguir pujando.', zh: '你手头现金已不足以入场任何一间仓库，行会为你发放免息周转金！' },
  'bailout.btn': { en: 'Claim +$450 Advance', es: 'Reclamar +$450', zh: '领取 +$450 应急周转金' },
  'bailout.btn_ad': { en: 'Ad: VIP Guild Backing (+$1,600)', es: 'Anuncio: Respaldo VIP (+$1,600)', zh: '看广告领行会重金注资 (+$1,600)' },

  // Coach
  'coach.1': { en: 'Step 1/3 · Sweep the flashlight across the 3 markers, then tap Open Bid!', es: 'Paso 1/3 · ¡Explora los 3 puntos con la linterna y puja!', zh: '引导 1/3 · 用手电筒照亮仓库内线索，点击下方【举牌开拍】！' },
  'coach.2': { en: 'Step 2/3 · Scrub grime with Sponge, complete surgery, then inspect & Stamp!', es: 'Paso 2/3 · ¡Limpia el objeto, haz la cirugía, revisa con lupa y sella!', zh: '引导 2/3 · 用海绵洗净、完成精修后，拿放大镜查验并亲手盖章！' },
  'coach.3': { en: 'Step 3/3 · Play your Chips, push the offer & Sell or Display!', es: 'Paso 3/3 · ¡Juega tus fichas, negocia el precio y vende o expón!', zh: '引导 3/3 · 打出你的修复筹码抬高报价，成交收款或留馆吃门票！' },
  'coach.skip': { en: 'Skip', es: 'Omitir', zh: '跳过' }
};

let currentLang = 'en';

export function detectInitialLang(sdkLocale = null) {
  try {
    const saved = localStorage.getItem('storage-hunter.v2.lang');
    if (saved && I18N_LANGS.includes(saved)) return saved;
  } catch (_) {}
  const rawLocale =
    typeof sdkLocale === 'string' && sdkLocale.trim()
      ? sdkLocale
      : typeof navigator !== 'undefined' && navigator.language
        ? navigator.language
        : 'en';
  const nav = rawLocale.toLowerCase();
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('es')) return 'es';
  return 'en';
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = I18N_LANGS.includes(lang) ? lang : 'en';
  try {
    localStorage.setItem('storage-hunter.v2.lang', currentLang);
  } catch (_) {}
  return currentLang;
}

export function pickText(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[currentLang] || obj.en || '';
}

export function t(key, vars = {}) {
  const entry = I18N_STRINGS[key];
  let str = entry ? (entry[currentLang] || entry.en) : key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}
