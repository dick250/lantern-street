// state.js — the whole market as one object: money, ingredients, the eight
// plots and their stalls, the staff roster, the customers on the street and
// the day's books. Plus the geometry of the street and the small rules every
// other module shares (who is staffed, what the tycoon is worth).

import {
  SLOT_COUNT, START_MONEY, START_INGREDIENTS, STALLS, STAFF_NAMES, DAY_EVENTS,
} from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Slot geometry: four plots along the top of the lane, four along the
// bottom. (x, y) is the plot's top-left corner; each plot is 222 x 128.
export function slotRect(i) {
  const col = i % 4;
  const top = i < 4;
  return { x: 24 + col * 246, y: top ? 58 : 444, w: 222, h: 128, top };
}

// Where a customer stands to be served: just off the counter, in the lane.
export function counterSpot(i) {
  const r = slotRect(i);
  return { x: r.x + r.w / 2, y: r.top ? r.y + r.h + 16 : r.y - 16 };
}

// Queue positions trail away from the counter along the lane.
export function queueSpot(i, place) {
  const c = counterSpot(i);
  const dir = i % 2 === 0 ? 1 : -1;
  return { x: c.x + dir * place * 24, y: c.y + (slotRect(i).top ? place * 7 : -place * 7) };
}

export function createGame(seed = 1) {
  const state = {
    seed,
    rnd: mulberry32(seed),
    phase: 'title',           // title | open | report | over | won
    money: START_MONEY,
    ingredients: START_INGREDIENTS,
    day: 1,
    timeLeft: 0,              // seconds left in tonight's trading
    speed: 1,
    event: DAY_EVENTS[0],
    slots: Array.from({ length: SLOT_COUNT }, () => null),
    staff: [],                // {id, name, slot: index|null}
    customers: [],
    floats: [],               // floating "+$14" texts
    ledger: [],               // today's book lines {text, amount}
    today: freshDay(),
    mood: { happy: 0, total: 0 },
    selected: null,           // selected slot index
    tab: 'build',
    autoBuy: false,
    spawnT: 1.2,
    nextId: 1,
    report: null,
    legendShown: false,
  };
  hireStaff(state, true);
  hireStaff(state, true);
  hireStaff(state, true);
  return state;
}

export function freshDay() {
  return { revenue: 0, sales: 0, ingredientSpend: 0, wages: 0, rent: 0, served: 0, turnedAway: 0 };
}

export function hireStaff(state, free = false) {
  const name = STAFF_NAMES[state.staff.length % STAFF_NAMES.length];
  const s = { id: state.nextId++, name, slot: null };
  state.staff.push(s);
  assignStaff(state);
  return s;
}

// Staff cover stalls in plot order; whoever is left over waits in the
// staff list as a spare hand.
export function assignStaff(state) {
  const free = state.staff.filter((s) => s.slot === null || !state.slots[s.slot]);
  for (const s of state.staff) if (s.slot !== null && !state.slots[s.slot]) s.slot = null;
  for (let i = 0; i < state.slots.length; i++) {
    if (!state.slots[i]) continue;
    if (state.staff.some((s) => s.slot === i)) continue;
    const hand = state.staff.find((s) => s.slot === null);
    if (hand) hand.slot = i;
  }
  void free;
}

export function stallStaffed(state, i) {
  return state.staff.some((s) => s.slot === i);
}

// A stall trades only with a hand behind the counter and, for food stalls,
// ingredients in the store room.
export function stallOpen(state, i) {
  const st = state.slots[i];
  if (!st || !stallStaffed(state, i)) return false;
  if (st.kind !== 'toys' && state.ingredients <= 0) return false;
  return true;
}

export function netWorth(state) {
  let worth = state.money + state.ingredients * 3;
  for (const st of state.slots) {
    if (st) worth += Math.round(STALLS[st.kind].cost * 0.5 * st.level);
  }
  return worth;
}

export function floatText(state, x, y, text, color = '#ffe9a8') {
  state.floats.push({ x, y, text, color, t: 0 });
  if (state.floats.length > 26) state.floats.shift();
}

export function ledgerLine(state, text, amount) {
  state.ledger.unshift({ text, amount });
  if (state.ledger.length > 30) state.ledger.pop();
}
