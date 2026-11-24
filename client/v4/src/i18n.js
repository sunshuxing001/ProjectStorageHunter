export const SUPPORTED_LANGS = ['en', 'es', 'zh'];

const STRINGS = {
  en: {
    // Boot / Loading
    'boot.loading': 'Loading',

    // Workshop (tools <= 2 words, CTA <= 3 words)
    'workshop.tool.sponge': 'Sponge',
    'workshop.tool.brush': 'Brush',
    'workshop.tool.polish': 'Polish',
    'workshop.sell_btn': 'Take to Sell',
    'workshop.grade_label': 'Grade',

    // Auction (buttons <= 3 words, bubbles <= 5 words)
    'auction.bid_btn': 'Bid +{step}',
    'auction.est_label': 'Est.',
    'auction.sold': 'SOLD!',
    'auction.next_btn': 'Next Locker',
    'auction.peek_btn': 'Peek Again',
    'auction.rival_won': 'Rival Won',
    'auction.you_won': 'You Won!',
    'auction.bubble.bid_1': 'My bid!',
    'auction.bubble.bid_2': 'I want it!',
    'auction.bubble.bid_3': 'Going higher!',
    'auction.bubble.fold_1': 'Too rich for me.',
    'auction.bubble.fold_2': 'I am out.',
    'auction.bubble.fold_3': 'All yours.',
    'auction.you_lead': 'Leading',

    // Counter (buttons <= 3 words, bubbles <= 2 words)
    'counter.sell_btn': 'Sell {price}',
    'counter.haggle_btn': 'Ask +12%',
    'counter.ad_boost_btn': '+25% Offer',
    'counter.next_btn': 'Next Locker',
    'counter.upgrade_btn': 'Upgrade',
    'counter.offer_label': 'Offer',
    'counter.shelf_label': 'Shelf',
    'counter.perk.shiny': 'Shiny',
    'counter.perk.mint': 'Mint',
    'counter.perk.rare': 'Rare',
    'counter.perk.works': 'Works',
    'counter.perk.clean': 'Clean',
    'counter.sold_tag': 'SOLD!',

    // Upgrades modal (cards <= 3 words)
    'upgrade.title': 'Upgrades',
    'upgrade.radius': 'Brush Size',
    'upgrade.power': 'Clean Power',
    'upgrade.patience': 'Buyer Charm',
    'upgrade.max': 'MAX',
    'upgrade.lv': 'Lv.{n}',

    // Menu modal
    'menu.title': 'Menu',
    'menu.lang': 'Language',
    'menu.music': 'Music',
    'menu.sfx': 'Sound',
    'menu.on': 'ON',
    'menu.off': 'OFF',
    'menu.reset': 'Reset Save',
    'menu.reset_confirm': 'Confirm Reset',

    // Toasts (<= 8 words)
    'toast.bailout': 'Bonus +$250 for your next locker!',
    'toast.upgraded': 'Tool upgraded!',
    'toast.no_cash': 'Not enough cash',
    'toast.reset_done': 'Progress reset',
    'toast.buyer_left': 'Buyer left, next one entering',
    'toast.saved': 'Saved'
  },

  es: {
    'boot.loading': 'Cargando',

    'workshop.tool.sponge': 'Esponja',
    'workshop.tool.brush': 'Cepillo',
    'workshop.tool.polish': 'Pulidor',
    'workshop.sell_btn': 'Ir a Vender',
    'workshop.grade_label': 'Nota',

    'auction.bid_btn': 'Pujar +{step}',
    'auction.est_label': 'Est.',
    'auction.sold': 'VENDIDO!',
    'auction.next_btn': 'Otro Trastero',
    'auction.peek_btn': 'Ver Mas',
    'auction.rival_won': 'Gano Rival',
    'auction.you_won': 'Lo Ganaste!',
    'auction.bubble.bid_1': 'Mi puja!',
    'auction.bubble.bid_2': 'Lo quiero!',
    'auction.bubble.bid_3': 'Subo mas!',
    'auction.bubble.fold_1': 'Muy caro.',
    'auction.bubble.fold_2': 'Me retiro.',
    'auction.bubble.fold_3': 'Todo tuyo.',
    'auction.you_lead': 'Lideras',

    'counter.sell_btn': 'Vender {price}',
    'counter.haggle_btn': 'Pedir +12%',
    'counter.ad_boost_btn': '+25% Oferta',
    'counter.next_btn': 'Otro Trastero',
    'counter.upgrade_btn': 'Mejorar',
    'counter.offer_label': 'Oferta',
    'counter.shelf_label': 'Vitrina',
    'counter.perk.shiny': 'Brillo',
    'counter.perk.mint': 'Nuevo',
    'counter.perk.rare': 'Raro',
    'counter.perk.works': 'Funciona',
    'counter.perk.clean': 'Limpio',
    'counter.sold_tag': 'VENDIDO!',

    'upgrade.title': 'Mejoras',
    'upgrade.radius': 'Tamano',
    'upgrade.power': 'Potencia',
    'upgrade.patience': 'Carisma',
    'upgrade.max': 'MAX',
    'upgrade.lv': 'Nv.{n}',

    'menu.title': 'Menu',
    'menu.lang': 'Idioma',
    'menu.music': 'Musica',
    'menu.sfx': 'Efectos',
    'menu.on': 'SI',
    'menu.off': 'NO',
    'menu.reset': 'Reiniciar',
    'menu.reset_confirm': 'Confirmar',

    'toast.bailout': 'Bono +$250 para el trastero!',
    'toast.upgraded': 'Herramienta mejorada!',
    'toast.no_cash': 'Sin dinero suficiente',
    'toast.reset_done': 'Progreso reiniciado',
    'toast.buyer_left': 'Entra otro comprador',
    'toast.saved': 'Guardado'
  },

  zh: {
    'boot.loading': '加载中',

    'workshop.tool.sponge': '海绵',
    'workshop.tool.brush': '铜刷',
    'workshop.tool.polish': '抛光',
    'workshop.sell_btn': '拿去卖',
    'workshop.grade_label': '品级',

    'auction.bid_btn': '举牌 +{step}',
    'auction.est_label': '估价',
    'auction.sold': '成交!',
    'auction.next_btn': '下一间',
    'auction.peek_btn': '再看一眼',
    'auction.rival_won': '对手拍得',
    'auction.you_won': '拍下了!',
    'auction.bubble.bid_1': '我出价!',
    'auction.bubble.bid_2': '归我了!',
    'auction.bubble.bid_3': '继续加!',
    'auction.bubble.fold_1': '太贵了。',
    'auction.bubble.fold_2': '我放弃。',
    'auction.bubble.fold_3': '让给你。',
    'auction.you_lead': '领先',

    'counter.sell_btn': '成交 {price}',
    'counter.haggle_btn': '还价 +12%',
    'counter.ad_boost_btn': '加价 +25%',
    'counter.next_btn': '下一间',
    'counter.upgrade_btn': '升级',
    'counter.offer_label': '出价',
    'counter.shelf_label': '收藏架',
    'counter.perk.shiny': '锃亮',
    'counter.perk.mint': '极品',
    'counter.perk.rare': '稀有',
    'counter.perk.works': '完好',
    'counter.perk.clean': '洁净',
    'counter.sold_tag': '成交!',

    'upgrade.title': '工具升级',
    'upgrade.radius': '擦拭范围',
    'upgrade.power': '擦拭效率',
    'upgrade.patience': '买家耐心',
    'upgrade.max': '已满级',
    'upgrade.lv': 'Lv.{n}',

    'menu.title': '菜单',
    'menu.lang': '语言',
    'menu.music': '音乐',
    'menu.sfx': '音效',
    'menu.on': '开',
    'menu.off': '关',
    'menu.reset': '重置进度',
    'menu.reset_confirm': '确认重置',

    'toast.bailout': '获得补贴 +$250，继续拍仓!',
    'toast.upgraded': '升级成功!',
    'toast.no_cash': '资金不足',
    'toast.reset_done': '已重置进度',
    'toast.buyer_left': '买家离开，下一位进店',
    'toast.saved': '已保存'
  }
};

let currentLang = 'en';

export function normalizeLang(raw) {
  if (!raw || typeof raw !== 'string') return 'en';
  const s = raw.toLowerCase().trim();
  if (s.startsWith('zh')) return 'zh';
  if (s.startsWith('es')) return 'es';
  return 'en';
}

export function detectInitialLang(sdkLocale = null) {
  try {
    const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : null;
    if (qs && SUPPORTED_LANGS.includes(normalizeLang(qs))) {
      return normalizeLang(qs);
    }
  } catch (_) {}
  try {
    const saved = localStorage.getItem('sh_v4_lang');
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
  } catch (_) {}
  if (sdkLocale) return normalizeLang(sdkLocale);
  if (typeof navigator !== 'undefined' && navigator.language) {
    return normalizeLang(navigator.language);
  }
  return 'en';
}

export function setLang(lang) {
  const next = normalizeLang(lang);
  currentLang = next;
  try {
    localStorage.setItem('sh_v4_lang', next);
  } catch (_) {}
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function t(key, vars = null) {
  const table = STRINGS[currentLang] || STRINGS.en;
  let out = table[key];
  if (out === undefined) out = STRINGS.en[key];
  if (out === undefined) return key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function formatMoney(amount) {
  const num = Math.round(Number(amount) || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString('en-US')}`;
}
