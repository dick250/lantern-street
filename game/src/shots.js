// shots.js — staged scenes for the entry's screenshots. Each ?shot=<name>
// arranges a truthful mid-game moment (real state, real rendering, clock
// stopped) so the four screenshots show the game as it actually plays: the
// title over a lit street, a festival night with the build panel open, a
// stall being managed while its queue waits, and the midnight profit report.

import { DAY_EVENTS, CUSTOMER_COLORS } from './config.js';
import { assignStaff, hireStaff, floatText, counterSpot } from './state.js';

function buildAt(state, i, kind, level = 1, price = null) {
  const base = { noodle: 8, tea: 10, bbq: 14, dessert: 16, toys: 22 }[kind];
  state.slots[i] = {
    kind, level, price: price ?? base, serveT: 0, queue: [],
    soldToday: 0, earnedToday: 0,
  };
}

function customer(state, x, y, mode, slot = null, colorIdx = 0) {
  const c = {
    id: state.nextId++, x, y,
    color: CUSTOMER_COLORS[colorIdx % CUSTOMER_COLORS.length],
    speed: 60, budget: 20, state: mode, slot, waitT: 0,
    mood: null, bob: colorIdx * 1.3,
  };
  state.customers.push(c);
  if (mode === 'queue' && slot !== null) state.slots[slot].queue.push(c.id);
  return c;
}

function busyStreet(state) {
  buildAt(state, 0, 'noodle', 2);
  buildAt(state, 1, 'tea', 1);
  buildAt(state, 2, 'bbq', 1);
  buildAt(state, 5, 'dessert', 1);
  buildAt(state, 6, 'toys', 1);
  hireStaff(state, true);
  hireStaff(state, true);
  assignStaff(state);
  state.day = 3;
  state.event = DAY_EVENTS.find((e) => e.id === 'festival');
  state.phase = 'open';
  state.timeLeft = 41;
  state.money = 865;
  state.ingredients = 37;
  state.mood = { happy: 41, total: 45 };
  // queues and strollers
  const bbq = counterSpot(2);
  customer(state, bbq.x, bbq.y, 'queue', 2, 1);
  customer(state, bbq.x + 26, bbq.y + 6, 'queue', 2, 4);
  const noodle = counterSpot(0);
  customer(state, noodle.x, noodle.y, 'queue', 0, 2);
  customer(state, 180, 300, 'leave', null, 0);
  customer(state, 470, 265, 'leave', null, 3);
  customer(state, 700, 330, 'leave', null, 5);
  customer(state, 880, 285, 'leave', null, 7);
  const tea = counterSpot(1);
  customer(state, tea.x, tea.y, 'queue', 1, 6);
  state.slots[0].soldToday = 23; state.slots[0].earnedToday = 184;
  state.slots[2].soldToday = 17; state.slots[2].earnedToday = 238;
  state.today = { revenue: 486, sales: 52, ingredientSpend: 120, wages: 0, rent: 0, served: 52, turnedAway: 3 };
}

export function stageShot(state, name) {
  if (name === 'title') {
    buildAt(state, 0, 'noodle', 1);
    buildAt(state, 1, 'tea', 1);
    buildAt(state, 5, 'dessert', 1);
    assignStaff(state);
    state.phase = 'title';
    customer(state, 260, 300, 'leave', null, 0);
    customer(state, 560, 270, 'leave', null, 2);
    customer(state, 790, 320, 'leave', null, 4);
  } else if (name === 'street') {
    busyStreet(state);
    state.selected = 3;            // an empty plot, build panel open on it
    state.tab = 'build';
    floatText(state, counterSpot(2).x, counterSpot(2).y - 10, '+$14', '#ffe9a8');
  } else if (name === 'manage') {
    busyStreet(state);
    state.day = 4;
    state.money = 932;
    state.slots[2].price = 16;     // the grill is priced a touch proud
    state.slots[2].serveT = 2.2;   // mid-serve, progress bar showing
    const bbq = counterSpot(2);
    customer(state, bbq.x - 52, bbq.y + 12, 'queue', 2, 8);
    state.selected = 2;
    state.tab = 'stall';
    state.ledger = [
      { text: '🍢 Skewer Grill sale', amount: 16 },
      { text: '🍜 Noodle Stall sale', amount: 8 },
      { text: '🧋 Bubble Tea Cart sale', amount: 10 },
      { text: '📦 Ingredients ×20', amount: -60 },
      { text: '🍢 Skewer Grill sale', amount: 16 },
    ];
    floatText(state, bbq.x, bbq.y - 10, '+$16', '#ffe9a8');
  } else if (name === 'report') {
    busyStreet(state);
    state.day = 5;
    state.money = 1284;
    state.ingredients = 52;
    state.phase = 'report';
    state.customers = [];
    state.event = DAY_EVENTS.find((e) => e.id === 'weekend');
    state.report = {
      day: 5, revenue: 612, sales: 64, served: 64, turnedAway: 5,
      ingredientSpend: 120, wages: 125, rent: 40, net: 327,
      money: 1284, netWorth: 2139,
    };
  }
}
