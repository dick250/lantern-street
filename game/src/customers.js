// customers.js — the evening crowd: people drift in from both ends of the
// street, weigh up the stalls (appeal against price against their budget),
// queue at a counter, get served, pay, and judge. Long queues and rip-off
// prices send them home angry, and the mood score remembers.

import { VIEW_W, STALLS, serveSeconds, stallAppeal, CUSTOMER_COLORS, USES_INGREDIENTS } from './config.js';
import { counterSpot, queueSpot, stallOpen, floatText, ledgerLine } from './state.js';

const WALK = 62; // px per second, roughly a stroll

export function spawnCustomer(state) {
  const fromLeft = state.rnd() < 0.5;
  const c = {
    id: state.nextId++,
    x: fromLeft ? -14 : VIEW_W + 14,
    y: 250 + state.rnd() * 130,
    color: CUSTOMER_COLORS[Math.floor(state.rnd() * CUSTOMER_COLORS.length)],
    speed: WALK * (0.8 + state.rnd() * 0.45),
    budget: 7 + state.rnd() * 21,
    state: 'enter',          // enter | queue | leave
    slot: null,
    waitT: 0,
    mood: null,              // 'happy' | 'angry' once decided
    bob: state.rnd() * 6,
  };
  c.slot = chooseStall(state, c);
  if (c.slot === null) {
    c.state = 'leave';       // nothing tempts them: they just cross the street
    c.mood = null;
  } else {
    state.slots[c.slot].queue.push(c.id);
  }
  state.customers.push(c);
  return c;
}

function chooseStall(state, c) {
  let best = null, bestScore = 0.5;
  for (let i = 0; i < state.slots.length; i++) {
    const st = state.slots[i];
    if (!st || !stallOpen(state, i)) continue;
    if (st.price > c.budget) continue;
    if (st.queue.length >= 5) continue;
    const def = STALLS[st.kind];
    let heatBend = 1;
    if (state.event && state.event.id === 'heat') {
      if (st.kind === 'tea' || st.kind === 'dessert') heatBend = 1.35;
      if (st.kind === 'bbq') heatBend = 0.7;
    }
    const score = stallAppeal(st.kind, st.level)
      * Math.pow(def.basePrice / st.price, 1.35)
      * heatBend
      * (0.7 + state.rnd() * 0.6);
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best;
}

function moveToward(c, tx, ty, dt) {
  const dx = tx - c.x, dy = ty - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) return true;
  const step = Math.min(dist, c.speed * dt);
  c.x += (dx / dist) * step;
  c.y += (dy / dist) * step;
  return false;
}

export function updateCustomers(state, dt) {
  const gone = [];
  for (const c of state.customers) {
    if (c.state === 'queue' || (c.state === 'enter' && c.slot !== null)) {
      const st = state.slots[c.slot];
      if (!st) { c.state = 'leave'; c.slot = null; continue; }
      const place = st.queue.indexOf(c.id);
      if (place === -1) { c.state = 'leave'; continue; }
      const spot = place === 0 ? counterSpot(c.slot) : queueSpot(c.slot, place);
      moveToward(c, spot.x, spot.y, dt);
      c.state = 'queue';
      if (place > 0) {
        c.waitT += dt;
        if (c.waitT > 16) {
          st.queue = st.queue.filter((id) => id !== c.id);
          c.state = 'leave';
          c.mood = 'angry';
          state.today.turnedAway += 1;
          state.mood.total += 1;
          floatText(state, c.x, c.y - 18, '😤 too slow!', '#ff9d8a');
        }
      }
    } else if (c.state === 'leave') {
      const exitX = c.x < VIEW_W / 2 ? -18 : VIEW_W + 18;
      if (moveToward(c, exitX, c.y, dt)) gone.push(c.id);
    }
  }
  if (gone.length) state.customers = state.customers.filter((c) => !gone.includes(c.id));
}

// Runs the counters: the customer at the front of each open stall's queue
// is served over serveSeconds; then they pay and leave happy or not.
export function runCounters(state, dt) {
  for (let i = 0; i < state.slots.length; i++) {
    const st = state.slots[i];
    if (!st || st.queue.length === 0) { if (st) st.serveT = 0; continue; }
    if (!stallOpen(state, i)) continue;
    const front = state.customers.find((c) => c.id === st.queue[0]);
    if (!front) { st.queue.shift(); continue; }
    const spot = counterSpot(i);
    if (Math.hypot(front.x - spot.x, front.y - spot.y) > 6) continue; // still walking up
    st.serveT += dt;
    if (st.serveT < serveSeconds(st.kind, st.level)) continue;
    st.serveT = 0;
    st.queue.shift();
    // The sale itself.
    state.money += st.price;
    if (USES_INGREDIENTS[st.kind]) state.ingredients = Math.max(0, state.ingredients - 1);
    state.today.revenue += st.price;
    state.today.sales += 1;
    state.today.served += 1;
    st.soldToday += 1;
    st.earnedToday += st.price;
    const happy = st.price <= STALLS[st.kind].basePrice * 1.15 && front.waitT < 9;
    state.mood.total += 1;
    if (happy) state.mood.happy += 1;
    front.state = 'leave';
    front.mood = happy ? 'happy' : 'angry';
    floatText(state, spot.x, spot.y - 26, `+$${st.price}`, happy ? '#ffe9a8' : '#ffc4a8');
    ledgerLine(state, `${STALLS[st.kind].icon} ${STALLS[st.kind].name} sale`, st.price);
  }
}
