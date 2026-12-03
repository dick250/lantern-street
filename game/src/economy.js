// economy.js — the tycoon's clock and cashbox: starting and ending each
// night, drawing the day's event, charging rent and wages at midnight, and
// every purchase the player can make (build, upgrade, hire, ingredients).

import {
  DAY_SECONDS, STALLS, STAFF_WAGE, STAFF_HIRE_FEE, DAILY_RENT,
  INGREDIENT_COST, INGREDIENT_PACK, WIN_NET_WORTH, upgradeCost, DAY_EVENTS,
} from './config.js';
import {
  freshDay, assignStaff, hireStaff, netWorth, ledgerLine,
} from './state.js';
import { spawnCustomer, updateCustomers, runCounters } from './customers.js';

const EVENT_LOTTERY = [
  ['calm', 0.34], ['weekend', 0.22], ['rain', 0.16], ['festival', 0.14], ['heat', 0.14],
];

export function pickEvent(state) {
  if (state.day === 1) return DAY_EVENTS[0];
  let roll = state.rnd();
  for (const [id, weight] of EVENT_LOTTERY) {
    if (roll < weight) return DAY_EVENTS.find((e) => e.id === id);
    roll -= weight;
  }
  return DAY_EVENTS[0];
}

export function startNight(state) {
  state.phase = 'open';
  state.timeLeft = DAY_SECONDS;
  state.today = freshDay();
  state.ledger = [];
  state.event = pickEvent(state);
  for (const st of state.slots) {
    if (st) { st.soldToday = 0; st.earnedToday = 0; st.serveT = 0; st.queue = []; }
  }
  state.customers = [];
  state.spawnT = 0.8;
  ledgerLine(state, `${state.event.icon} ${state.event.name} — ${state.event.note}`, 0);
}

// One frame of trading. dt is real seconds already scaled by game speed.
export function stepEconomy(state, dt) {
  if (state.phase !== 'open') return;
  state.timeLeft -= dt;

  // Footfall: the event bends the spawn rate, heat bends it per stall in
  // the appeal maths of the customers themselves.
  state.spawnT -= dt;
  if (state.spawnT <= 0 && state.customers.length < 46) {
    spawnCustomer(state);
    state.spawnT = (2.4 / state.event.footfall) * (0.7 + state.rnd() * 0.6);
  }
  updateCustomers(state, dt);
  runCounters(state, dt);

  if (state.autoBuy && state.ingredients < 8) buyIngredients(state);

  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.3);

  if (state.timeLeft <= 0) endNight(state);
}

export function endNight(state) {
  const wages = state.staff.length * STAFF_WAGE;
  const rent = DAILY_RENT;
  state.today.wages = wages;
  state.today.rent = rent;
  state.money -= wages + rent;
  const net = state.today.revenue - state.today.ingredientSpend - wages - rent;
  state.report = {
    day: state.day,
    revenue: state.today.revenue,
    sales: state.today.sales,
    served: state.today.served,
    turnedAway: state.today.turnedAway,
    ingredientSpend: state.today.ingredientSpend,
    wages, rent, net,
    money: state.money,
    netWorth: netWorth(state),
  };
  ledgerLine(state, `🧾 Wages (${state.staff.length} hands)`, -wages);
  ledgerLine(state, '🧾 Street rent', -rent);
  if (state.money < 0) {
    state.phase = 'over';
  } else if (netWorth(state) >= WIN_NET_WORTH && !state.legendShown) {
    state.phase = 'won';
    state.legendShown = true;
  } else {
    state.phase = 'report';
  }
}

export function nextDay(state) {
  state.day += 1;
  startNight(state);
}

// --- Player purchases -------------------------------------------------

export function buildStall(state, slotIndex, kind) {
  const def = STALLS[kind];
  if (state.slots[slotIndex] || state.money < def.cost) return false;
  state.money -= def.cost;
  state.slots[slotIndex] = {
    kind, level: 1, price: def.basePrice, serveT: 0, queue: [],
    soldToday: 0, earnedToday: 0,
  };
  assignStaff(state);
  ledgerLine(state, `🔨 Built ${def.name}`, -def.cost);
  return true;
}

export function upgradeStall(state, slotIndex) {
  const st = state.slots[slotIndex];
  if (!st || st.level >= 3) return false;
  const cost = upgradeCost(st.kind, st.level);
  if (state.money < cost) return false;
  state.money -= cost;
  st.level += 1;
  ledgerLine(state, `⬆️ ${STALLS[st.kind].name} to level ${st.level}`, -cost);
  return true;
}

export function setPrice(state, slotIndex, price) {
  const st = state.slots[slotIndex];
  if (!st) return;
  st.price = Math.max(3, Math.min(40, price));
}

export function buyIngredients(state) {
  const cost = INGREDIENT_COST * INGREDIENT_PACK;
  if (state.money < cost) return false;
  state.money -= cost;
  state.ingredients += INGREDIENT_PACK;
  state.today.ingredientSpend += cost;
  ledgerLine(state, `📦 Ingredients ×${INGREDIENT_PACK}`, -cost);
  return true;
}

export function hireHand(state) {
  if (state.money < STAFF_HIRE_FEE) return false;
  state.money -= STAFF_HIRE_FEE;
  const s = hireStaff(state);
  ledgerLine(state, `🤝 Hired ${s.name} (signing fee)`, -STAFF_HIRE_FEE);
  return true;
}

export function fireHand(state, staffId) {
  const s = state.staff.find((o) => o.id === staffId);
  if (!s) return;
  state.staff = state.staff.filter((o) => o.id !== staffId);
  ledgerLine(state, `👋 Let ${s.name} go`, 0);
  assignStaff(state);
}
