// config.js — every number that runs Lantern Street: the stall catalogue,
// staff, prices, demand and the day cycle. The whole economy is tuned here.

export const VIEW_W = 1008;           // canvas size: the street scene
export const VIEW_H = 630;

// The street has eight fixed plots, four on each side of the walking lane.
export const SLOT_COUNT = 8;

export const START_MONEY = 500;
export const START_INGREDIENTS = 40;
export const INGREDIENT_COST = 3;     // per unit, bought in packs of 20
export const INGREDIENT_PACK = 20;
export const DAILY_RENT = 40;         // charged at every day-end report
export const STAFF_WAGE = 25;         // per staffer per day
export const STAFF_HIRE_FEE = 30;     // one-off signing fee
export const WIN_NET_WORTH = 3000;    // reach this to be a Market Legend

export const DAY_SECONDS = 78;        // one market evening at speed x1
export const OPEN_HOUR = 17;          // the market opens at 17:00 ...
export const CLOSE_HOUR = 24;         // ... and closes at midnight

// Stall catalogue. serveSec = seconds to serve one customer at level 1;
// each level cuts it by 25% and adds appeal. margin is flavour text for the
// build card; the real economy is price vs INGREDIENT_COST.
export const STALLS = {
  noodle: {
    name: 'Noodle Stall', icon: '🍜', cost: 120, basePrice: 8, serveSec: 4.2,
    appeal: 1.0, color: '#c94f2e', roof: '#8f2f1c',
    blurb: 'Cheap, fast, beloved. The backbone of any night market.',
  },
  tea: {
    name: 'Bubble Tea Cart', icon: '🧋', cost: 180, basePrice: 10, serveSec: 3.4,
    appeal: 1.15, color: '#7a4b8f', roof: '#4e2c5e',
    blurb: 'Young crowds queue for pearls. Quick pours, sweet margins.',
  },
  bbq: {
    name: 'Skewer Grill', icon: '🍢', cost: 260, basePrice: 14, serveSec: 5.2,
    appeal: 1.25, color: '#b3541e', roof: '#6e3312',
    blurb: 'Smoke and sizzle pull people down the whole street.',
  },
  dessert: {
    name: 'Dessert House', icon: '🍧', cost: 340, basePrice: 16, serveSec: 4.6,
    appeal: 1.3, color: '#2e7d74', roof: '#174c46',
    blurb: 'Shaved ice and sweet soups. A slow, happy, premium crowd.',
  },
  toys: {
    name: 'Toy & Gift Shop', icon: '🧸', cost: 420, basePrice: 22, serveSec: 6.4,
    appeal: 1.1, color: '#3366a3', roof: '#1d4066',
    blurb: 'No ingredients, no spoiling — but slow sales and rich tickets.',
  },
};
export const STALL_ORDER = ['noodle', 'tea', 'bbq', 'dessert', 'toys'];

// Toys sell goods, not food: they do not consume ingredients.
export const USES_INGREDIENTS = { noodle: true, tea: true, bbq: true, dessert: true, toys: false };

export function upgradeCost(kind, level) {
  return Math.round(STALLS[kind].cost * 0.6 * level);
}
export function serveSeconds(kind, level) {
  return STALLS[kind].serveSec * Math.pow(0.75, level - 1);
}
export function stallAppeal(kind, level) {
  return STALLS[kind].appeal * (1 + 0.25 * (level - 1));
}

export const STAFF_NAMES = [
  'Mei', 'Jun', 'Ah-Lin', 'Bo', 'Xiu', 'Ken', 'Nana', 'Ping',
  'Rui', 'Tao', 'Wen', 'Yuki',
];
export const CUSTOMER_COLORS = [
  '#d95f4b', '#4b7dd9', '#59a864', '#d9a44b', '#9a5fb8',
  '#4bb8c9', '#d94b9e', '#7a8c3f', '#c96a2e', '#5f6ad9',
];

// Day events, drawn at each dawn. weight drives the lottery.
export const DAY_EVENTS = [
  { id: 'calm',    name: 'A Calm Evening',   icon: '🌙', footfall: 1.0,  note: 'Nothing special tonight. Honest trade.' },
  { id: 'weekend', name: 'Weekend Rush',     icon: '🎉', footfall: 1.45, note: 'The weekend crowd floods the street!' },
  { id: 'rain',    name: 'Rainy Night',      icon: '🌧️', footfall: 0.55, note: 'Rain keeps people home. Only the hungry brave it.' },
  { id: 'festival', name: 'Lantern Festival', icon: '🏮', footfall: 1.8, note: 'The Lantern Festival! Everyone is out, everyone is hungry.' },
  { id: 'heat',    name: 'Heat Wave',        icon: '🥵', footfall: 0.85, note: 'A hot night: cold tea and desserts shine, grills suffer.' },
];
