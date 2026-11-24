// Trilingual UI dictionary (EN / ES / ZH) — zero emojis, zero IP terms.
export const I18N_LANGS = ['en', 'es', 'zh'];

export const I18N_STRINGS = {
  'app.title': { en: 'STORAGE HUNTER', es: 'STORAGE HUNTER', zh: '仓库猎人' },
  'app.subtitle': { en: 'BID · RESTORE · FLIP', es: 'PUJA · RESTAURA · VENDE', zh: '盲拍 · 修复 · 倒卖' },
  'app.loading': { en: 'Opening storage vault...', es: 'Abriendo almacén...', zh: '正在拉开卷帘门...' },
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
  'rank.8': { en: 'Heritage Legend', es: 'Leyenda del Patrimonio', zh: '传世名家' },
  'rank.9': { en: 'Royal Appraiser', es: 'Tasador Real', zh: '皇家鉴宝官' },
  'rank.10': { en: 'Freeport Sovereign', es: 'Soberano de Bóvedas', zh: '自由港大亨' },
  'rank.11': { en: 'Grand Archivist', es: 'Gran Archivista', zh: '首席馆长' },
  'rank.12': { en: 'Eternal Mythmaker', es: 'Forjador de Mitos', zh: '传奇藏家' },

  // Act 1: Auction & Mutators & Vendetta
  'act1.chapter_switcher': { en: '{unlocked}/{total} Yards', es: '{unlocked}/{total} Salas', zh: '已解锁 {unlocked}/{total}' },
  'act1.chapter_switcher_new': { en: '{unlocked}/{total} Yards · New!', es: '{unlocked}/{total} Salas · ¡Nueva!', zh: '已解锁 {unlocked}/{total} · 可进新仓' },
  'act1.chapter_unlocked_toast': { en: 'New yard unlocked: {name}! Click > above to enter.', es: '¡Nueva sala desbloqueada: {name}! Pulsa > arriba.', zh: '新拍场「{name}」已开放，点上方 > 可直接切换' },
  'act1.chapter_prev': { en: 'Previous yard', es: 'Sala anterior', zh: '上一章' },
  'act1.chapter_next': { en: 'Next yard', es: 'Siguiente sala', zh: '下一章' },
  'act1.chapter_lock': { en: 'Need Lv.{rank} or {gal} Gallery', es: 'Req. Nv.{rank} o {gal} en Galería', zh: '需声望 Lv.{rank} 或展馆 {gal} 件' },
  'act1.lot_badge': { en: 'UNIT #{num}', es: 'LOTE #{num}', zh: '盲仓 #{num}' },
  'act1.heat_hot_pill': { en: 'HOT TABLE', es: 'MESA CALIENTE', zh: '热门高局' },
  'act1.heat_hot_tip': { en: 'Your hot streak drew elite bidders — tougher table, richer sleeper jackpots!', es: 'Tu racha atrajo rivales fuertes: mesa exigente y mejores joyas ocultas.', zh: '你最近手气太旺，强手都盯过来了，大漏概率也更高' },
  'act1.vendetta_badge': { en: 'Grudge x{n}', es: 'Rivalidad x{n}', zh: '宿敌寻仇 x{n}' },
  'act1.rebate_notice': { en: 'Blackout Vault rebate: +${amt} credited!', es: '¡Reembolso del 12% por apagón: +${amt}!', zh: '断电暗仓返现：拍费立返 12% (+${amt})' },
  'act1.double_haul_note': { en: 'Bonus Crate: {item} (+${amt})', es: 'Caja Extra: {item} (+${amt})', zh: '连环附赠：{item} (+${amt})' },
  'act1.contract_strip': { en: 'Active Contract: {title} ({cur}/{tgt})', es: 'Encargo Activo: {title} ({cur}/{tgt})', zh: '当前委托：{title} ({cur}/{tgt})' },
  'act1.contract_none': { en: 'All VIP contracts claimed · Open Contracts to draw more', es: 'Encargos cobrados · Abre Encargos para nuevos', zh: '悬赏已结算 · 点击右上角领取新单' },
  'act1.reserve': { en: 'Opening Reserve', es: 'Precio Base', zh: '起拍底价' },
  'act1.highest': { en: 'Current Bid', es: 'Puja Actual', zh: '当前最高价' },
  'act1.leader_none': { en: 'No Bids Yet', es: 'Sin Pujas', zh: '待举牌' },
  'act1.leader_you': { en: 'You Lead', es: 'Tú Lideras', zh: '你正在领拍' },
  'act1.tag_lead': { en: 'LEADING', es: 'LIDERA', zh: '领拍中' },
  'act1.tag_sweat': { en: 'FIRED UP', es: 'AGRESIVO', zh: '疯狂压价' },
  'act1.tag_lurk': { en: 'LURKING', es: 'ACECHA', zh: '暗中观望' },
  'act1.tag_snipe': { en: 'SNIPER!', es: '¡EMBOSCADA!', zh: '压哨偷拍' },
  'act1.tag_hype': { en: 'HYPED!', es: '¡EUFÓRICO!', zh: '上头跟拍' },
  'act1.tag_whale': { en: 'DEEP POCKET', es: 'MAGNATE', zh: '重金硬刚' },
  'act1.tag_skeptic': { en: 'DOUBTFUL', es: 'ESCÉPTICO', zh: '存疑退拍' },
  'act1.tag_fold': { en: 'FOLDED', es: 'PASÓ', zh: '已弃拍' },
  'act1.sold_stamp': { en: 'SOLD!', es: '¡VENDIDO!', zh: '成交！' },
  'act1.paddle_out': { en: 'OUT', es: 'FUERA', zh: '弃拍' },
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
  'act1.auctioneer_intro': { en: '"Sweep the beam, read your rivals, then call your bid."', es: '"Ilumina el interior, lee a tus rivales y puja."', zh: '“先拿手电筒扫一遍，看清线索和对手脸色再举牌。”' },
  'act1.auctioneer_sold_you': { en: '"Hammer down at ${amt}! Unit belongs to you!"', es: '"¡Vendido por ${amt}! ¡El lote es tuyo!"', zh: '“落槌，${amt} 归你了。”' },
  'act1.auctioneer_sold_rival': { en: '"Sold to {name} for ${amt}!"', es: '"¡Vendido a {name} por ${amt}!"', zh: '“${amt} 成交，归 {name}。”' },
  'act1.bluff_trap_title': { en: 'BLUFF TRAP SPRUNG!', es: '¡CAYÓ EN LA TRAMPA!', zh: '反杀成功！对手接盘了' },
  'act1.bluff_trap_body': { en: '{name} overpaid for a dud locker! Smart-fold bounty +${bonus}.', es: '¡{name} pagó de más por un lote sospechoso! Bono por pasar: +${bonus}.', zh: '{name} 高价接了这间问题仓，你稳拿止损赏金 +${bonus}。' },
  'act1.rival_won_body': { en: '{name} won the room. Roll up the next shutter.', es: '{name} se llevó el lote. Vamos con la siguiente persiana.', zh: '{name} 拍走了这间仓，准备开下一扇门吧。' },
  'act1.lost_total_val': { en: 'Unit Est. Value', es: 'Valor Est. del Lote', zh: '本仓总估价' },
  'act1.lost_kind_real': { en: 'Genuine', es: 'Auténtico', zh: '真品' },
  'act1.lost_kind_fake': { en: 'Counterfeit', es: 'Falsificación', zh: '仿品' },
  'act1.lost_kind_empty': { en: 'Empty Junk', es: 'Lote Vacío', zh: '空仓废品' },
  'act1.lost_empty_item': { en: 'Loose scrap only', es: 'Solo chatarra suelta', zh: '仅余零散杂物' },
  'act1.lost_rival_gain': { en: 'Rival est. +${amt}', es: 'Rival gana +${amt}', zh: '对手预计净赚 +${amt}' },
  'act1.lost_rival_loss': { en: 'Rival lost -${amt}', es: 'Rival pierde -${amt}', zh: '对手血亏 -${amt}' },
  'act1.tarp_title': { en: 'UNIT WON · CLEAR ALL 3 CONTAINERS', es: 'LOTE GANADO · ABRE LOS 3 CONTENEDORES', zh: '拍下成功 · 整仓开箱' },
  'act1.tarp_won_sub': { en: 'Crack open the crate, tarp & case to cash out side finds and haul the main relic.', es: 'Abre la caja, la lona y el maletín para cobrar los extras y llevar la pieza principal al taller.', zh: '两侧箱子直接变现，中间的主藏品带回工坊收拾。' },
  'act1.tarp_btn': { en: 'Open All & Haul Finds', es: 'Abrir Todo y Recoger', zh: '开箱清点并送去工坊' },
  'act1.haul_crate': { en: 'Left Crate · Cashed', es: 'Caja · Cobrado', zh: '左木箱 · 已变现' },
  'act1.haul_main': { en: 'Main Relic · Workshop', es: 'Pieza · Al Taller', zh: '主藏品 · 去工坊' },
  'act1.haul_case': { en: 'Right Case · Cashed', es: 'Maletín · Cobrado', zh: '右皮箱 · 已变现' },
  'act1.haul_bonus': { en: 'Double Haul · Cashed', es: 'Doble Botín · Cobrado', zh: '双倍附赠 · 已变现' },
  'act1.daily_tag': { en: 'DAILY 2X', es: 'DIARIO 2X', zh: '今日双倍' },
  'act1.tarp_empty_title': { en: 'Empty Unit · Scrap Only', es: 'Lote Vacío · Solo Chatarra', zh: '空仓 · 只有杂物' },
  'act1.tarp_empty_body': { en: 'No main relic inside. Sold off the loose scrap for +${scrap}.', es: 'No había reliquia principal. Vendiste la chatarra por +${scrap}.', zh: '帆布下面没主件，清出来的零散杂物卖了 +${scrap}。' },
  'act1.btn_empty_refund_ad': { en: 'Ad: Claim 80% Locker Insurance (+${amt})', es: 'Anuncio: Reclamar 80% de Seguro (+${amt})', zh: '看广告领仓管退赔 (+${amt})' },
  'act1.empty_refund_done': { en: 'Insurance payout +${amt} credited!', es: '¡Reembolso del seguro (+${amt}) acreditado!', zh: '退赔款 +${amt} 已到账' },
  'act1.tarp_found_scrap': { en: 'Side Scrap +${scrap} collected!', es: '¡Chatarra extra +${scrap}!', zh: '清出杂物变现 +${scrap}' },
  'act1.to_workshop': { en: 'Take to Workshop Bench', es: 'Llevar al Taller', zh: '搬上修复台' },
  'act1.variance.standard': { en: 'Standard Lot', es: 'Lote Estándar', zh: '常规成色' },
  'act1.variance.sleeper': { en: 'Sleeper Find (1.65x)', es: 'Joya Oculta (1.65x)', zh: '罕见捡漏 (1.65x)' },
  'act1.variance.mythic': { en: 'Mythic Jackpot (2.8x)', es: 'Tesoro Mítico (2.8x)', zh: '传世大漏 (2.8x)' },

  // Rivals
  'rival.joe.name': { en: 'Scrapper Joe', es: 'Joe Chatarra', zh: '废铁老乔' },
  'rival.joe.role': { en: 'Scrap Value Hawk', es: 'Tasador de Chatarra', zh: '估重老手' },
  'rival.elena.name': { en: 'Curator Elena', es: 'Curadora Elena', zh: '毒眼伊莲娜' },
  'rival.elena.role': { en: 'Antique Specialist', es: 'Experta en Arte', zh: '学院派鉴宝师' },
  'rival.tex.name': { en: 'Wildcard Tex', es: 'Tex el Audaz', zh: '德州狂徒' },
  'rival.tex.role': { en: 'High-Roller Pressure', es: 'Jugador Agresivo', zh: '高压赌徒' },
  'rival.baron.name': { en: 'Baron Vance', es: 'Barón Vance', zh: '礼帽范斯' },
  'rival.baron.role': { en: 'Deep-Pocket Whale', es: 'Magnate Paciente', zh: '慢热大鳄' },
  'rival.viper.name': { en: 'Sniper Vex', es: 'Cazadora Vex', zh: '毒蛇薇克斯' },
  'rival.viper.role': { en: 'Buzzer-Beater Sniper', es: 'Emboscada al Límite', zh: '压哨狙击手' },
  'rival.milo.name': { en: 'Hype Milo', es: 'Milo el Impulsivo', zh: '主播迈洛' },
  'rival.milo.role': { en: 'FOMO Hype Chaser', es: 'Cazador Impulsivo', zh: '跟风探宝客' },

  // Act 2: Workshop
  'act2.phase_clean': { en: '1. Clean Layers', es: '1. Limpiar Capas', zh: '1. 去泥除垢' },
  'act2.phase_surgery': { en: '2. Micro-Surgery', es: '2. Microcirugía', zh: '2. 材质微手术' },
  'act2.phase_verify': { en: '3. Field Guide & Stamp', es: '3. Peritaje y Sello', zh: '3. 鉴伪盖章' },
  'act2.grime': { en: 'Surface Grime', es: 'Suciedad', zh: '表层泥垢' },
  'act2.patina': { en: 'Aged Patina', es: 'Pátina', zh: '深层氧化' },
  'act2.polish': { en: 'Mirror Luster', es: 'Brillo', zh: '镜面光泽' },
  'act2.scratches': { en: 'Scratches: {n}', es: 'Arañazos: {n}', zh: '表面划伤: {n}' },
  'act2.btn_repair_ad': { en: 'Ad: Fix Scratches', es: 'Anuncio: Quitar Arañazos', zh: '广告无痕修复' },
  'act2.repair_ad_done': { en: 'Scratches cleared and polish restored to 100%.', es: 'Arañazos eliminados y brillo al 100%.', zh: '划痕已修平，光泽拉满 100%' },
  'act2.tool_sponge': { en: 'Wet Sponge', es: 'Esponja', zh: '湿润海绵' },
  'act2.tool_sponge_sub': { en: 'Clears outer grime', es: 'Quita la suciedad exterior', zh: '擦掉外层泥灰' },
  'act2.tool_polish': { en: 'Buff Wheel', es: 'Pulidora', zh: '抛光绒轮' },
  'act2.tool_polish_sub': { en: 'Restores gleam', es: 'Saca brillo', zh: '打磨出光泽' },
  'act2.tool_loupe': { en: '2.5x Loupe', es: 'Lupa 2.5x', zh: '2.5x 放大镜' },
  'act2.tool_uv': { en: 'UV Lamp', es: 'Luz UV', zh: 'UV 紫光灯' },
  'act2.tool_surgery': { en: 'Precision', es: 'Precisión', zh: '专属精修' },
  'act2.scratch_warn': { en: 'Too rough! Clear grime with the Sponge first!', es: '¡Demasiado brusco! Limpia la suciedad con la esponja primero.', zh: '下重手了，先用湿海绵把外层泥垢擦掉' },
  'act2.polish_dirty_warn': { en: 'Clean off surface grime and patina first before using the Buff Wheel!', es: '¡Limpia primero la suciedad y la pátina antes de usar la pulidora!', zh: '先清理表面污垢和锈层，再上抛光绒轮' },
  'act2.auto_finish': { en: '95% clean — finishing up!', es: '¡95% limpio — toque final!', zh: '清洁达 95%，自动收尾' },
  'act2.polish_finish': { en: 'Mirror luster 100% — showroom ready!', es: 'Brillo espejo al 100%: listo para vitrina.', zh: '抛光拉满，成色如新！' },
  'act2.surgery_locked': { en: 'Clean 85%+ to unlock Micro-Surgery', es: 'Limpia al 85%+ para desbloquear microcirugía', zh: '清洁到 85% 解锁专属精修' },
  'act2.surgery_done': { en: 'Micro-Surgery Complete!', es: '¡Microcirugía completa!', zh: '精修完成！' },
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
    en: 'Check with Loupe/UV first: honest Replica earns a safe rebate +65 XP; faking Genuine risks a steep fine.',
    es: 'Inspecciona con Lupa o UV antes de sellar: Réplica honesta da reembolso y +65 XP; fingir Auténtico arriesga multas.',
    zh: '先用放大镜或紫光灯验真假：如实盖仿品章稳拿补贴 +65 声望；假货硬盖真品章被识破会罚款。'
  },
  'act2.stamp_hint_genuine': {
    en: 'Authenticity confirmed! Stamp Genuine for full value or Gallery display.',
    es: '¡Autenticidad confirmada! Sella Auténtico para valor total o exponer en Galería.',
    zh: '确认真品！盖真品章可卖高价，也能收入展馆吃门票。'
  },
  'act2.stamp_hint_counterfeit': {
    en: 'Forgery spotted! Stamp Replica for a safe rebate +65 XP, or bluff Genuine for big cash; get caught and pay a steep fine.',
    es: '¡Falsificación detectada! Sella Réplica (+65 XP y pago seguro) o arriésgate como Auténtico: si te pillan, multa grave.',
    zh: '查出是仿品：盖仿品章稳拿回血补贴 +65 声望；硬盖真品章可赌一把，穿帮会重罚。'
  },
  'act2.go_counter': { en: 'Take to Front Counter', es: 'Ir al Mostrador', zh: '拿去柜台卖' },
  'act2.starter_tag': { en: 'Attic Heirloom · Free', es: 'Reliquia Inicial', zh: '阁楼旧藏 · 免费起手' },
  'act2.next_step_scrub': { en: 'Drag to Clean', es: 'Frota para limpiar', zh: '拖动擦拭' },

  // Act 3: Counter & Gallery
  'act3.title': { en: 'FRONT SHOP COUNTER', es: 'MOSTRADOR DE TIENDA', zh: '前店柜台' },
  'act3.mood_cold': { en: 'Skeptical', es: 'Escéptico', zh: '兴致不高' },
  'act3.mood_curious': { en: 'Interested', es: 'Interesado', zh: '有点兴趣' },
  'act3.mood_eager': { en: 'Eager', es: 'Entusiasmado', zh: '很想拿下' },
  'act3.mood_maxed': { en: 'Hooked!', es: '¡Convencido!', zh: '非买不可！' },
  'act3.mood_walked': { en: 'Walked Out', es: 'Se Marchó', zh: '直接走了' },
  'act3.current_offer': { en: 'Buyer Offer', es: 'Oferta Actual', zh: '买家当前出价' },
  'act3.margin_paid': { en: 'Cost ${cost} · Est. Net {sign}${net}', es: 'Coste ${cost} · Neto {sign}${net}', zh: '拍价 ${cost} · 预计净赚 {sign}${net}' },
  'act3.patience': { en: 'Patience', es: 'Paciencia', zh: '剩余耐心' },
  'act3.chips_title': { en: 'Play Bargaining Chips', es: 'Jugar Fichas de Valor', zh: '亮出修复卖点' },
  'act3.chips_limit_title': { en: 'Play Bargaining Chips ({used}/{max} Slots)', es: 'Jugar Fichas ({used}/{max} Ranuras)', zh: '亮出修复卖点 ({used}/{max})' },
  'act3.buyer_match': { en: 'Preferred', es: 'Afinidad', zh: '正中下怀' },
  'act3.chip_fav_hint': { en: 'Buyer Favorite (+25% Match)', es: 'Favorito (+25% Afinidad)', zh: '买家偏爱 (+25%)' },
  'act3.chips_max_reached': { en: 'Max {max} chips played for this deal!', es: '¡Máximo de {max} fichas jugadas!', zh: '这单最多亮 {max} 张卖点' },
  'act3.chip_clean': { en: 'Mirror Clean', es: 'Limpieza Espejo', zh: '擦得透亮' },
  'act3.chip_surgery': { en: 'Masterwork', es: 'Obra Maestra', zh: '精修到位' },
  'act3.chip_provenance': { en: 'Certified Mark', es: 'Sello Verificado', zh: '原厂暗记' },
  'act3.chip_synergy': { en: 'Shop Prestige', es: 'Prestigio Local', zh: '老店招牌' },
  'act3.chip_affix': { en: 'Provenance Story', es: 'Historia Única', zh: '来历可考' },
  'act3.chip_cache': { en: 'Secret Cache Proof', es: 'Prueba Secreta', zh: '暗格佐证' },
  'act3.btn_steady': { en: 'Steady Ask (+12%)', es: 'Pedir +12%', zh: '温和加价 (+12%)' },
  'act3.btn_bold': { en: 'Bold Push (+26%)', es: 'Presionar +26%', zh: '狠压一口 (+26%)' },
  'act3.btn_sell': { en: 'Accept & Sell (${amt})', es: 'Vender (${amt})', zh: '成交卖掉 (${amt})' },
  'act3.btn_keep': { en: 'Display in Gallery (+${royalty}/lot)', es: 'Exponer (+${royalty}/lote)', zh: '收入展馆 (+${royalty}/场)' },
  'act3.btn_keep_fake_blocked': { en: 'Fake — Sell Only', es: 'Falso — Solo venta', zh: '仿品不能入馆' },
  'act3.btn_keep_replica_blocked': { en: 'Replica — Sell Only', es: 'Réplica — Solo venta', zh: '仿品仅可售出' },
  'act3.keep_success_featured': { en: 'Displayed in Gallery & placed on a Front Showcase Pedestal (+50% royalties)!', es: '¡Exhibido en la Galería y destacado en un pedestal (+50% ingresos)!', zh: '已收入展馆并摆上前店特展台（门票 +50%）' },
  'act3.keep_success_gallery': { en: 'Enshrined in Private Gallery! Open Gallery to manage your 3 Showcase Pedestals.', es: '¡Guardado en la Galería Privada! Ábrela para gestionar los 3 pedestales.', zh: '已收入私家展馆，点顶部展馆可调整特展台。' },
  'act3.keep_updated_gallery': { en: 'Gallery display upgraded with your new restoration record!', es: '¡Registro de la Galería actualizado con esta nueva restauración!', zh: '展馆藏品纪录已更新' },
  'act3.keep_rejected_fake': { en: 'Gallery Curator rejected it: hidden counterfeit detected! Sell it at the counter instead.', es: 'El curador detectó una falsificación oculta. ¡Véndela en el mostrador!', zh: '复核查出是假货，不能入馆，直接拿去柜台卖吧。' },
  'act3.keep_rejected_replica': { en: 'Replicas cannot enter the Private Gallery — sell it at the counter for an honest rebate!', es: 'Las réplicas no entran en la Galería. ¡Véndela en el mostrador!', zh: '仿品不能入馆，直接在柜台卖给买家吧。' },
  'act3.recap_open_gallery': { en: 'View in Gallery', es: 'Ver en Galería', zh: '去展馆看看' },
  'act3.btn_curator_ad': { en: 'Ad: Call VIP Curator (+25%)', es: 'Anuncio: Llamar Curador VIP (+25%)', zh: '看广告请总馆长抬价 (+25%)' },
  'act3.btn_rescue_ad': { en: 'Ad: Win Back {name} (+2 Patience)', es: 'Anuncio: Traer de Vuelta a {name} (+2 Paciencia)', zh: '看广告把 {name} 请回来 (+2 耐心)' },
  'act3.rescue_success': { en: '{name} returned to the counter for another look!', es: '¡{name} volvió al mostrador para negociar!', zh: '{name} 回店再聊了几句' },
  'act3.btn_waive_fine_ad': { en: 'Ad: Legal Shield (Refund +${fine} & +45 XP)', es: 'Anuncio: Escudo Legal (Reembolso +${fine} y +45 XP)', zh: '看广告请行会保下罚金 (+${fine} 并恢复 45 声望)' },
  'act3.fraud_waived_note': { en: 'Guild Legal Shield covered the fine & protected your reputation!', es: '¡El Escudo Legal cubrió la multa y protegió tu reputación!', zh: '行会出面兜了底，罚金退回、声望没掉。' },
  'act3.goal_upgrade_ready': { en: 'Upgrade Ready: You can afford {target}! Open Shop.', es: '¡Mejora lista! Ya puedes comprar {target} en la Tienda.', zh: '钱够升级「{target}」了，去店铺看看吧' },
  'act3.goal_upgrade_left': { en: 'Next Upgrade ({target}): ${left} more to go ({pct}%)', es: 'Siguiente mejora ({target}): faltan ${left} ({pct}%)', zh: '离升级「{target}」还差 ${left}（{pct}%）' },
  'act3.goal_chapter_left': { en: 'Next Chapter ({name}): {left} more Gallery relics or Lv.{rank}', es: 'Siguiente Capítulo ({name}): faltan {left} reliquias o Nv.{rank}', zh: '离解锁「{name}」还差 {left} 件展馆真品（或 Lv.{rank}）' },
  'act3.fraud_caught': { en: 'FRAUD DETECTED! {name} spotted the forgery and fined you -{fine} (-45 XP)!', es: '¡FRAUDE DETECTADO! {name} descubrió la falsificación y te multó con -{fine} (-45 XP).', zh: '穿帮了！{name} 看出了假章，拒收并罚款 -{fine}（声望 -45）。' },
  'act3.fraud_bluff_win': { en: 'Bluff succeeded! {name} bought it as genuine!', es: '¡Farol exitoso! ¡{name} pagó el precio completo!', zh: '蒙混过关！{name} 当成真品买下了。' },
  'act3.honest_replica_win': { en: 'Honest Replica certified! Guild rebate included & +65 Bonus XP.', es: '¡Réplica declarada con honestidad! Bono del gremio incluido y +65 XP.', zh: '如实标注仿品，已按道具价结算并奖励 +65 声望。' },
  'act3.pushback': { en: 'Too steep! {name} narrowed their eyes.', es: '¡Muy caro! {name} frunce el ceño.', zh: '开太高了，{name} 明显有点犹豫。' },
  'act3.walkout': { en: '{name} walked out! Try another buyer or display it in your gallery.', es: '{name} se marchó. Prueba con otro comprador o expón la pieza.', zh: '{name} 直接走了，换位买家谈吧。' },
  'act3.recap_title': { en: 'EPISODE LEDGER', es: 'BALANCE DEL LOTE', zh: '本单盈亏结算' },
  'act3.recap_cost': { en: 'Auction Cost', es: 'Coste Subasta', zh: '拍仓成本' },
  'act3.recap_scrap': { en: 'Scrap + Bounties', es: 'Chatarra y Primas', zh: '废品与设局赏金' },
  'act3.recap_sale': { en: 'Counter Sale', es: 'Venta en Mostrador', zh: '柜台成交' },
  'act3.recap_royalty': { en: 'Gallery Royalties', es: 'Entradas Galería', zh: '展馆门票分成' },
  'act3.recap_commission': { en: 'Contract Bonus', es: 'Prima Encargo', zh: '委托悬赏结算' },
  'act3.recap_net': { en: 'Net Profit', es: 'Beneficio Neto', zh: '本单净利' },
  'act3.recap_next': { en: 'Next Auction Unit', es: 'Siguiente Subasta', zh: '返回前场开启下一拍' },
  'act3.starter_next': { en: 'Open First Storage Locker', es: 'Abrir Primer Trastero', zh: '开启首间盲拍仓库' },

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
  'buyer.marcus.line_cold': { en: '"Rough shape, friend. Clean it up right or my cash stays put."', es: '"Mal estado, amigo. Déjalo impecable o guardo mi dinero."', zh: '“成色太糙了老兄，没收拾利索我可不开价。”' },
  'buyer.marcus.line_curious': { en: '"Solid everyday hardware. Got a hidden compartment or clean polish?"', es: '"Buena pieza práctica. ¿Trae compartimento oculto o buen pulido?"', zh: '“底子挺结实，抛亮一点或者有夹层的话，价钱好商量。”' },
  'buyer.marcus.line_eager': { en: '"Now that moves fast on set! Give me one clean closing number."', es: '"¡Eso se vende rápido en rodaje! Dame una buena cifra final."', zh: '“片场就缺这种成色！报个痛快价，我直接装车。”' },
  'buyer.marcus.line_maxed': { en: '"Top dollar right there. Sign before my prop truck leaves!"', es: '"Es mi tope máximo, ¡cerremos antes de que salga el camión!"', zh: '“到顶了老兄，再高我拉回去就赚不回油钱了。”' },
  'buyer.marcus.line_walked': { en: '"Too rich for props. Good luck elsewhere."', es: '"Demasiado caro para atrezzo. Suerte fuera."', zh: '“当道具太贵，我换一家转转。”' },

  'buyer.victoria.line_cold': { en: '"Gallery clients inspect every inch. Prove its pedigree to me."', es: '"Mis clientes revisan cada detalle. Demuéstrame su pedigrí."', zh: '“我的客人挑得很，品相和来历都得拿得出手。”' },
  'buyer.victoria.line_curious': { en: '"Lovely restoration texture. Tell me the story behind this piece."', es: '"Hermosa textura restaurada. Cuéntame la historia de esta pieza."', zh: '“修得挺细腻。这件东西背后有来头吗？”' },
  'buyer.victoria.line_eager': { en: '"What presence! It belongs in a velvet display case."', es: '"¡Qué presencia! Merece una vitrina de terciopelo."', zh: '“真难得，摆进我橱窗里肯定压得住场。”' },
  'buyer.victoria.line_maxed': { en: '"My final offer is on the table. Don\'t push your luck."', es: '"Mi última oferta está sobre la mesa. No tientes a la suerte."', zh: '“这是我能给的最高价了，别太贪心。”' },
  'buyer.victoria.line_walked': { en: '"Unacceptable terms. My gallery acquires with dignity."', es: '"Condiciones inaceptables. Mi galería compra con criterio."', zh: '“太离谱了，这单我不接。”' },

  'buyer.arthur.line_cold': { en: '"Dead hardware is just a paperweight. Show me real craftsmanship."', es: '"Si no funciona, es chatarra. Muéstrame precisión de verdad."', zh: '“只剩壳子可没意思，得让我看看里头的真功夫。”' },
  'buyer.arthur.line_curious': { en: '"Clean dial and crisp tolerances. Does the inner mechanism hold up?"', es: '"Esfera limpia y buenos ajustes. ¿Responde el mecanismo?"', zh: '“外表收拾得不错，机芯和原厂标牌都靠谱吗？”' },
  'buyer.arthur.line_eager': { en: '"Brilliant engineering! I\'ll wire the funds as soon as you say yes."', es: '"¡Ingeniería brillante! Transfiero fondos en cuanto aceptes."', zh: '“这状态真少见！你点头我就直接转账。”' },
  'buyer.arthur.line_maxed': { en: '"Every cog is priced in. Take this check while it stands."', es: '"Cada engranaje está pagado. Toma este cheque ahora."', zh: '“值多少我都算清楚了，就这口价，收不收？”' },
  'buyer.arthur.line_walked': { en: '"Way overpriced. I\'ll source one elsewhere."', es: '"Demasiado caro. Buscaré otro ejemplar."', zh: '“太贵了，我去别处找。”' },

  'buyer.helena.line_cold': { en: '"Only A or S grade certified originals earn my private fund."', es: '"Solo originales certificados A o S entran en mi fondo."', zh: '“基金会只收 A 级以上的真品。”' },
  'buyer.helena.line_curious': { en: '"Impressive provenance. Let\'s inspect your restoration."', es: '"Buena documentación. Revisemos tu restauración."', zh: '“来历对得上，再让我看看修复细节。”' },
  'buyer.helena.line_eager': { en: '"Museum-grade conservation. Our foundation will pay top dollar."', es: '"¡Conservación de museo! Nuestra fundación pagará lo máximo."', zh: '“水准够进馆了，我们愿意按最高档估价收。”' },
  'buyer.helena.line_maxed': { en: '"That\'s the foundation\'s ceiling. Not a cent beyond appraisal."', es: '"Es el techo de la fundación, ni un centavo más."', zh: '“基金会批的预算就到这儿，一分加不了了。”' },
  'buyer.helena.line_walked': { en: '"Negotiation over. Integrity requires restraint."', es: '"Negociación terminada. El rigor exige límites."', zh: '“谈不拢就算了，下次再看。”' },

  'buyer.raven.line_cold': { en: '"Clean records bore me. Got anything with a shadow or secret inside?"', es: '"Los papeles limpios aburren. ¿Hay algún secreto o sombra?"', zh: '“太干净的货没意思，有没有带点秘密的？”' },
  'buyer.raven.line_curious': { en: '"Now you have my attention. Slip the juicy details across the baize."', es: '"Tienes mi atención. Pasa los detalles discretos por el tapete."', zh: '“有点意思……来历和暗格细说说。”' },
  'buyer.raven.line_eager': { en: '"My private client loves pieces nobody else dares catalog. Deal?"', es: '"Mi cliente adora piezas sin registro público. ¿Trato?"', zh: '“我那位客户最爱这种见不得光的好东西，开个价？”' },
  'buyer.raven.line_maxed': { en: '"Cash envelope is thick enough. Take it before the lights come on."', es: '"El sobre ya pesa bastante. Tómalo antes de que amanezca."', zh: '“信封已经够厚了，见好就收吧。”' },
  'buyer.raven.line_walked': { en: '"Too much heat for my taste. I\'m out."', es: '"Demasiada atención para mi gusto. Me esfumo."', zh: '“风声太紧、价也太高，后会有期。”' },

  // Gallery, Showcase, Contracts & Shop Modals
  'modal.gallery_title': { en: 'PRIVATE SHOP GALLERY ({n}/{max})', es: 'GALERÍA PRIVADA ({n}/{max})', zh: '私家典藏馆 ({n}/{max})' },
  'modal.gallery_sub': { en: 'Complete 6-piece wings for +25% bonus royalties & curate 3 Showcase Pedestals.', es: 'Completa salas de 6 piezas (+25% ingresos) y destaca 3 pedestales.', zh: '每集齐 6 件套门票 +25%，特展台 3 件同主题另有卖价加成' },
  'modal.wing_set_bonus': { en: '+25% SET', es: '+25% SALA', zh: '+25% 全套' },
  'modal.contract_reward': { en: '+${cash} · +{seals} Seals', es: '+${cash} · +{seals} Sellos', zh: '+${cash} · +{seals} 印章' },
  'modal.showcase_title': { en: 'CURATED FRONT SHOWCASE (3 PEDESTALS)', es: 'EXPOSICIÓN DESTACADA (3 PEDESTALES)', zh: '前店特展台（3 席）' },
  'modal.showcase_sub': { en: 'Featured items earn +50% royalties. Match 2+ from the same wing/material for +10% to +16% counter prices!', es: 'Piezas destacadas: +50% entradas. Combina 2+ de igual sala o material: +10% a +16% en ventas.', zh: '摆上展台门票 +50%；同展区或同材质凑齐 2 件以上，前店卖价再涨 10%～16%' },
  'modal.showcase_empty': { en: 'Empty Pedestal', es: 'Pedestal Vacío', zh: '空置特展台' },
  'modal.showcase_empty_click': { en: 'Click to place relic', es: 'Pulsa para exhibir', zh: '点这里摆入藏品' },
  'modal.showcase_empty_hint': { en: 'Display genuine relics at Counter', es: 'Exhibe piezas en Mostrador', zh: '柜台选「收入展馆」即可摆台' },
  'modal.showcase_placed_toast': { en: 'Placed {title} on Front Showcase Pedestal (+50% royalties)!', es: '¡{title} colocado en el pedestal (+50% ingresos)!', zh: '「{title}」已摆上前店特展台（门票 +50%）' },
  'modal.showcase_need_relic_toast': { en: 'No spare gallery relics yet — choose "Display in Gallery" at the Front Counter after restoring a genuine piece.', es: 'Sin piezas disponibles aún: elige "Exponer" en el Mostrador con una reliquia auténtica.', zh: '馆里还没有多余藏品，先把真品在柜台选「收入展馆」吧' },
  'modal.showcase_add': { en: 'Feature', es: 'Destacar', zh: '摆上特展台' },
  'modal.showcase_remove': { en: 'Unfeature', es: 'Retirar', zh: '撤下特展台' },
  'modal.showcase_synergy_active': { en: 'Synergy Active: {desc}', es: 'Sinergia Activa: {desc}', zh: '主题联动生效：{desc}' },
  'modal.gallery_sell': { en: 'Consign (+${amt})', es: 'Vender (+${amt})', zh: '寄售变现 (+${amt})' },
  'modal.ticket_vault_label': { en: 'Visitor Ticket Box: +${amt} accumulated', es: 'Taquilla de Visitantes: +${amt} acumulados', zh: '售票箱已攒门票：+${amt}' },
  'modal.ticket_claim_1x': { en: 'Claim +${amt}', es: 'Cobrar +${amt}', zh: '领取 +${amt}' },
  'modal.ticket_claim_2x_ad': { en: 'Ad: Claim 2x (+${amt})', es: 'Anuncio: Cobrar 2x (+${amt})', zh: '看广告领双倍 (+${amt})' },
  'modal.shop_title': { en: 'WORKSHOP & STOREFRONT UPGRADES', es: 'MEJORAS DE TALLER Y TIENDA', zh: '工坊与店铺升级' },
  'modal.tool_tier': { en: 'Tool Precision Lv.{lv}/6', es: 'Precisión de Herramientas Nv.{lv}/6', zh: '工具精度 Lv.{lv}/6' },
  'modal.tool_desc': { en: 'Wider scrub radius, faster cleaning & stronger scratch protection.', es: 'Mayor radio, limpieza más rápida y mejor protección contra arañazos.', zh: '笔刷范围更大、清洁更快，也不容易刮花藏品。' },
  'modal.shop_tier': { en: 'Shop Prestige Lv.{lv}/6', es: 'Prestigio de la Tienda Nv.{lv}/6', zh: '店铺档次 Lv.{lv}/6' },
  'modal.shop_desc': { en: 'Raises all buyer ceilings, gallery royalties & buyer patience.', es: 'Aumenta los límites de oferta, los ingresos de galería y la paciencia.', zh: '永久抬高买家最高预算、展馆门票分红与议价耐心。' },
  'modal.contracts_title': { en: 'GUILD CONTRACTS & CHARTER', es: 'ENCARGOS Y PATENTE DE GREMIO', zh: '行会委托与特许状' },
  'modal.contracts_inspector': { en: 'Inspector Lin · Appraiser Guild Dispatch', es: 'Inspector Lin · Gremio de Tasadores', zh: '林督察 · 古玩行会' },
  'modal.contracts_seals': { en: 'Guild Seals: {n}', es: 'Sellos de Gremio: {n}', zh: '行会印章：{n} 枚' },
  'modal.contract_refresh': { en: 'Swap Contract (-${cost})', es: 'Cambiar (-${cost})', zh: '换个委托 (-${cost})' },
  'modal.contract_refresh_ad': { en: 'Ad: Free Swap', es: 'Anuncio: Cambio Gratis', zh: '看广告免费换' },
  'modal.contract_complete': { en: 'CONTRACT FULFILLED: {title} (+${cash}, +{seals} Seals)', es: 'ENCARGO CUMPLIDO: {title} (+${cash}, +{seals} Sellos)', zh: '委托完成：{title} (+${cash} · 印章 +{seals})' },
  'modal.alignment_title': { en: 'Guild Standing', es: 'Reputación en el Gremio', zh: '正统与暗线声望倾向' },
  'modal.alignment_orthodox': { en: 'Orthodox Guild +{n}', es: 'Gremio Ortodoxo +{n}', zh: '正统行会 +{n}' },
  'modal.alignment_syndicate': { en: 'Shadow Syndicate +{n}', es: 'Sindicato Gris +{n}', zh: '暗线买家 +{n}' },
  'modal.prestige_title': { en: 'Master Guild Charter (Tier {tier})', es: 'Patente Maestra del Gremio (Nivel {tier})', zh: '行会宗师特许状 (Tier {tier})' },
  'modal.prestige_desc': { en: 'Permanently boosts all shop appraisals by +18% per tier.', es: 'Aumenta permanentemente todas las tasaciones en un +18% por nivel.', zh: '每升一级，全店藏品估值永久 +18%。' },
  'modal.prestige_btn': { en: 'Sign Charter (-${cost})', es: 'Firmar Patente (-${cost})', zh: '签约升级 (-${cost})' },
  'modal.upgrade_btn': { en: 'Upgrade (${cost})', es: 'Mejorar (${cost})', zh: '升级 (${cost})' },
  'modal.maxed': { en: 'MAX LEVEL', es: 'NIVEL MÁX', zh: '已满级' },
  'modal.close': { en: 'Close', es: 'Cerrar', zh: '关闭' },
  'bailout.title': { en: 'GUILD EMERGENCY CREDIT', es: 'CRÉDITO DE EMERGENCIA', zh: '行会应急周转金' },
  'bailout.body': { en: 'Cash is below the lowest locker reserve. Claim a guild advance to stay in business.', es: 'Tu efectivo es bajo. Reclama un adelanto para seguir pujando.', zh: '手头现金不够开拍了，行会先给你垫一笔免息周转金。' },
  'bailout.btn': { en: 'Claim +$450 Advance', es: 'Reclamar +$450', zh: '领 +$450 周转金' },
  'bailout.btn_ad': { en: 'Ad: VIP Guild Backing (+$1,600)', es: 'Anuncio: Respaldo VIP (+$1,600)', zh: '看广告领注资 (+$1,600)' },

  // Coach
  'coach.1': { en: 'Step 1/3 · Sweep the flashlight across the 3 markers, then tap Open Bid!', es: 'Paso 1/3 · ¡Explora los 3 puntos con la linterna y puja!', zh: '引导 1/3 · 用手电筒照亮 3 处线索，再点下方「举牌开拍」' },
  'coach.2': { en: 'Step 2/3 · Scrub grime with Sponge, complete surgery, then inspect & Stamp!', es: 'Paso 2/3 · ¡Limpia el objeto, haz la cirugía, revisa con lupa y sella!', zh: '引导 2/3 · 海绵去泥、完成精修后，用放大镜验真假并盖章' },
  'coach.3': { en: 'Step 3/3 · Play your Chips, push the offer & Sell or Display!', es: 'Paso 3/3 · ¡Juega tus fichas, negocia el precio y vende o expón!', zh: '引导 3/3 · 亮出卖点筹码抬价，成交收款或收入展馆吃门票' },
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
