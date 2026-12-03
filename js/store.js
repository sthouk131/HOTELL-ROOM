/* MAN COFFEE POS — defaults, persistence and formatting helpers */

const POS_STORAGE_KEY = 'man_coffee_pos_v1';
const SIZE_UPCHARGE = 0.5;

const ORDER_TYPES = ['DINE-IN', 'TAKEAWAY', 'DELIVERY'];

const CATEGORIES = [
  { key: 'ALL', label: 'ALL' },
  { key: 'COFFEE', label: 'COFFEE' },
  { key: 'MATCHA_TEA', label: 'MATCHA & TEA' },
  { key: 'SODA_MILK', label: 'SODA & MILK' },
];

const CATEGORY_LABELS = {
  COFFEE: 'Coffee',
  MATCHA_TEA: 'Matcha & Tea',
  SODA_MILK: 'Soda & Milk',
};

const CATEGORY_STYLES = {
  ALL: 'key-dark',
  COFFEE: 'key-espresso',
  MATCHA_TEA: 'key-matcha',
  SODA_MILK: 'key-soda',
};

const DRINK_STYLES = {
  COFFEE: 'key-espresso',
  MATCHA_TEA: 'key-matcha',
  SODA_MILK: 'key-soda',
};

const MODIFIER_OPTIONS = {
  size: ['Regular', 'Large'],
  ice: ['Normal Ice', 'Less Ice', 'No Ice', 'Hot'],
  sweet: ['100% Sweet', '70% Sweet', '50% Sweet', '0% Sugar'],
};

const DEFAULT_SHOP = {
  name: 'MAN COFFEE',
  sub: 'ហាងកាហ្វេ អារ៉ាប៊ីកា',
  phone: '012 345 678 • Phnom Penh',
  fxRate: 4000,
  logo: null,
};

const DEFAULT_MENU = [
  { code: 'IC', name: 'Iced Coffee (កាហ្វេទឹកកក)', cat: 'COFFEE', price: 1.5 },
  { code: 'IA', name: 'Iced Americano (អាមេរិកាណូទឹកកក)', cat: 'COFFEE', price: 1.5 },
  { code: 'IL', name: 'Iced Latte (កាហ្វេឡាតេទឹកកក)', cat: 'COFFEE', price: 1.5 },
  { code: 'HC', name: 'Hot Coffee (កាហ្វេក្តៅ)', cat: 'COFFEE', price: 1.5 },
  { code: 'HA', name: 'Hot Americano (អាមេរិកាណូក្តៅ)', cat: 'COFFEE', price: 1.5 },
  { code: 'HL', name: 'Hot Latte (ឡាតេក្តៅ)', cat: 'COFFEE', price: 1.5 },
  { code: 'CB', name: 'Cappuccino (កាពូឈីណូ)', cat: 'COFFEE', price: 1.5 },
  { code: 'MC', name: 'Mocha (ម៉ូកា)', cat: 'COFFEE', price: 1.5 },
  { code: 'ES', name: 'Espresso (អេសប្រេសសូ)', cat: 'COFFEE', price: 1.5 },
  { code: 'ML', name: 'Matcha Latte (ម៉ាត់ឆាឡាតេ)', cat: 'MATCHA_TEA', price: 1.5 },
  { code: 'GT', name: 'Green Tea (តែបៃតង)', cat: 'MATCHA_TEA', price: 1.5 },
  { code: 'TT', name: 'Thai Tea (តែថៃ)', cat: 'MATCHA_TEA', price: 1.5 },
  { code: 'BT', name: 'Black Tea (តែខ្មៅ)', cat: 'MATCHA_TEA', price: 1.5 },
  { code: 'LT', name: 'Lemon Tea (តែក្រូចឆ្មារ)', cat: 'MATCHA_TEA', price: 1.5 },
  { code: 'SM', name: 'Soda Milk (សូដាទឹកដោះគោ)', cat: 'SODA_MILK', price: 1.5 },
  { code: 'SB', name: 'Blue Soda (សូដាខៀវ)', cat: 'SODA_MILK', price: 1.5 },
  { code: 'SL', name: 'Lime Soda (សូដាក្រូចឆ្មារ)', cat: 'SODA_MILK', price: 1.5 },
  { code: 'PS', name: 'Passion Soda (សូដាផាសិន)', cat: 'SODA_MILK', price: 1.5 },
  { code: 'FM', name: 'Fresh Milk (ទឹកដោះគោស្រស់)', cat: 'SODA_MILK', price: 1.5 },
];

const DEFAULT_LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#fff5eb"/><stop offset="1" stop-color="#c98a4b"/>' +
    '</linearGradient></defs>' +
    '<circle cx="60" cy="60" r="57" fill="#1f130a"/>' +
    '<circle cx="60" cy="60" r="49" fill="url(#g)"/>' +
    '<path d="M34 48h38v16a19 19 0 0 1-19 19 19 19 0 0 1-19-19z" fill="#1f130a"/>' +
    '<path d="M72 52h6a9 9 0 0 1 0 18h-6" fill="none" stroke="#1f130a" stroke-width="5"/>' +
    '<path d="M44 40c0-6 8-6 8-12M58 40c0-6 8-6 8-12" stroke="#1f130a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<text x="60" y="103" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="900" fill="#1f130a">MAN</text>' +
    '</svg>'
)}`;

function defaultMenu() {
  return DEFAULT_MENU.map((item) => ({ ...item }));
}

function freshState() {
  return {
    shop: { ...DEFAULT_SHOP },
    menu: defaultMenu(),
    sales: [],
    lastTicket: 1000,
    orderTypeIndex: 0,
    discountMode: 'pct',
    discountValue: 0,
    channel: 'CASH',
    activeCat: 'ALL',
    modifiers: { size: 'Regular', ice: 'Normal Ice', sweet: '100% Sweet' },
    cart: [],
    selectedLineId: null,
  };
}

function readStoredState() {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function normalizeMenuItem(item) {
  if (!item || typeof item !== 'object') return null;
  const code = String(item.code || '').trim().toUpperCase().slice(0, 5);
  const name = String(item.name || '').trim();
  const price = Number(item.price);
  if (!code || !name || !Number.isFinite(price) || price < 0) return null;
  return {
    code,
    name,
    cat: CATEGORY_LABELS[item.cat] ? item.cat : 'COFFEE',
    price: Math.round(price * 100) / 100,
  };
}

function loadState() {
  const base = freshState();
  const stored = window.__POS_SEED__ || readStoredState();
  if (!stored || typeof stored !== 'object') return base;

  if (stored.shop && typeof stored.shop === 'object') {
    base.shop = { ...base.shop, ...stored.shop };
    if (!Number.isFinite(Number(base.shop.fxRate)) || Number(base.shop.fxRate) < 100) {
      base.shop.fxRate = DEFAULT_SHOP.fxRate;
    }
  }
  if (Array.isArray(stored.menu) && stored.menu.length) {
    const menu = stored.menu.map(normalizeMenuItem).filter(Boolean);
    if (menu.length) base.menu = menu;
  }
  if (Array.isArray(stored.sales)) base.sales = stored.sales;
  if (Number.isFinite(Number(stored.lastTicket))) base.lastTicket = Number(stored.lastTicket);
  if (Number.isInteger(stored.orderTypeIndex)) {
    base.orderTypeIndex = ((stored.orderTypeIndex % ORDER_TYPES.length) + ORDER_TYPES.length) % ORDER_TYPES.length;
  }
  return base;
}

const state = loadState();

function saveState() {
  try {
    localStorage.setItem(
      POS_STORAGE_KEY,
      JSON.stringify({
        shop: state.shop,
        menu: state.menu,
        sales: state.sales,
        lastTicket: state.lastTicket,
        orderTypeIndex: state.orderTypeIndex,
      })
    );
  } catch (err) {
    /* storage may be unavailable (private mode / file://) — the app keeps running in memory */
  }
}

function usd(amount) {
  return '$' + Number(amount || 0).toFixed(2);
}

function khr(amount) {
  return Math.round(Number(amount || 0)).toLocaleString('en-US') + ' ៛';
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function splitDrinkName(name) {
  const match = String(name || '').match(/^(.*?)\s*\((.*)\)\s*$/);
  if (match) return [match[1].trim(), match[2].trim()];
  return [String(name || ''), ''];
}

function formatStamp(iso) {
  const date = iso ? new Date(iso) : new Date();
  const day = date.toLocaleDateString('en-GB');
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day} ${time}`;
}

function fileStamp() {
  const date = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}
