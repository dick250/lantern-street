// ui.js — everything around the street: the info strip on top (money, day,
// the evening clock, ingredients, mood, tonight's event), the four side
// tabs (Build, Stall, Staff, Ledger), the title screen and the midnight
// profit report. The canvas shows the street; the numbers live out here.

import {
  STALLS, STALL_ORDER, STAFF_WAGE, STAFF_HIRE_FEE, DAILY_RENT,
  INGREDIENT_PACK, INGREDIENT_COST, upgradeCost, DAY_SECONDS, OPEN_HOUR, CLOSE_HOUR,
} from './config.js';
import { slotRect, stallStaffed, netWorth } from './state.js';
import { buildStall, upgradeStall, setPrice, buyIngredients, hireHand, fireHand, startNight, nextDay } from './economy.js';

const $ = (id) => document.getElementById(id);

export function buildStaticUI(state) {
  for (const btn of document.querySelectorAll('#speedbox button')) {
    btn.addEventListener('click', () => {
      state.speed = Number(btn.dataset.speed);
      for (const b of document.querySelectorAll('#speedbox button')) {
        b.classList.toggle('on', b === btn);
      }
    });
  }
  state.setSpeed = (n) => {
    state.speed = n;
    for (const b of document.querySelectorAll('#speedbox button')) {
      b.classList.toggle('on', Number(b.dataset.speed) === n);
    }
  };
  for (const btn of document.querySelectorAll('#tabs button')) {
    btn.addEventListener('click', () => { state.tab = btn.dataset.tab; renderTabs(state); });
  }
  $('start-btn').addEventListener('click', () => startNight(state));
  $('next-day-btn').addEventListener('click', () => nextDay(state));

  // One delegated listener survives the tab body's re-renders.
  $('tabbody').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const a = btn.dataset.action;
    const i = state.selected;
    if (a === 'build') buildStall(state, i, btn.dataset.kind);
    else if (a === 'price-minus') setPrice(state, i, state.slots[i].price - 1);
    else if (a === 'price-plus') setPrice(state, i, state.slots[i].price + 1);
    else if (a === 'upgrade') upgradeStall(state, i);
    else if (a === 'buy-ingredients') buyIngredients(state);
    else if (a === 'hire') hireHand(state);
    else if (a === 'fire') fireHand(state, Number(btn.dataset.id));
    renderTabs(state);
  });
  $('tabbody').addEventListener('change', (e) => {
    if (e.target.id === 'autobuy') state.autoBuy = e.target.checked;
  });
}

function renderTabs(state) {
  for (const b of document.querySelectorAll('#tabs button')) {
    b.classList.toggle('on', b.dataset.tab === state.tab);
  }
  const body = $('tabbody');
  if (state.tab === 'build') body.innerHTML = buildTab(state);
  else if (state.tab === 'stall') body.innerHTML = stallTab(state);
  else if (state.tab === 'staff') body.innerHTML = staffTab(state);
  else body.innerHTML = ledgerTab(state);
}

function buildTab(state) {
  const i = state.selected;
  const head = i === null
    ? '<p style="margin-bottom:6px">Pick one of the eight plots on the street, then choose what to build on it.</p>'
    : state.slots[i]
      ? `<p style="margin-bottom:6px">Plot ${i + 1} already holds a <b>${STALLS[state.slots[i].kind].name}</b> — see the Stall tab.</p>`
      : `<p style="margin-bottom:6px">Building on <b>plot ${i + 1}</b> — money available: <b>$${Math.floor(state.money)}</b></p>`;
  let html = head;
  for (const kind of STALL_ORDER) {
    const def = STALLS[kind];
    const can = i !== null && !state.slots[i] && state.money >= def.cost;
    html += `<div class="scard">
      <div class="sn">${def.icon} ${def.name}</div>
      <div class="cost">Build $${def.cost} · sells at $${def.basePrice}</div>
      <div class="bd">${def.blurb}</div>
      <button data-action="build" data-kind="${kind}" ${can ? '' : 'disabled'}>Build here</button>
    </div>`;
  }
  return html;
}

function priceVerdict(st) {
  const ratio = st.price / STALLS[st.kind].basePrice;
  if (ratio <= 0.9) return '🤑 Bargain — crowds love it, margins don’t.';
  if (ratio <= 1.15) return '🙂 Fair — the sweet spot.';
  if (ratio <= 1.4) return '🤔 Pricey — only the keen still queue.';
  return '😤 Rip-off — most people walk straight past.';
}

function stallTab(state) {
  const i = state.selected;
  if (i === null) return '<p>Click any plot or stall on the street to manage it here.</p>';
  const st = state.slots[i];
  if (!st) return `<p>Plot ${i + 1} is empty. Head to the <b>Build</b> tab to put a stall on it.</p>`;
  const def = STALLS[st.kind];
  const upCost = st.level < 3 ? upgradeCost(st.kind, st.level) : null;
  const staffed = stallStaffed(state, i);
  const hand = state.staff.find((s) => s.slot === i);
  return `<div class="scard">
    <div class="sn">${def.icon} ${def.name} ${'★'.repeat(st.level)}</div>
    <div class="bd">Plot ${i + 1} · ${staffed ? `run by ${hand.name}` : '⚠ no staff — not trading'} ·
    today: ${st.soldToday} sales, $${st.earnedToday} taken</div>
    <div class="pricerow">
      <button data-action="price-minus">−</button>
      <span class="price">$${st.price}</span>
      <button data-action="price-plus">+</button>
      <span>per sale</span>
    </div>
    <div class="bd">${priceVerdict(st)}<br>Base price $${def.basePrice} · each sale uses ${st.kind === 'toys' ? 'no ingredients' : '1 ingredient'}.</div>
    ${upCost !== null
      ? `<button data-action="upgrade" ${state.money >= upCost ? '' : 'disabled'}>⬆️ Upgrade to level ${st.level + 1} — $${upCost}</button>
         <div class="bd">Faster service, more appeal.</div>`
      : '<div class="bd">⭐ Fully upgraded.</div>'}
  </div>`;
}

function staffTab(state) {
  const packCost = INGREDIENT_COST * INGREDIENT_PACK;
  let html = `<div class="scard">
    <div class="sn">📦 Ingredients — ${state.ingredients} in store</div>
    <div class="bd">Every food sale uses 1. An empty store room closes every food stall on the street.</div>
    <button data-action="buy-ingredients" ${state.money >= packCost ? '' : 'disabled'}>Buy ${INGREDIENT_PACK} for $${packCost}</button>
    <label style="display:block;margin-top:5px"><input type="checkbox" id="autobuy" ${state.autoBuy ? 'checked' : ''}> Auto-buy when under 8</label>
  </div>`;
  html += `<div class="scard"><div class="sn">🧑‍🍳 Hands — ${state.staff.length} on the roster</div>
    <div class="bd">Wages $${STAFF_WAGE} each, every midnight. Signing fee $${STAFF_HIRE_FEE}.</div>`;
  for (const s of state.staff) {
    const where = s.slot !== null && state.slots[s.slot]
      ? `${STALLS[state.slots[s.slot].kind].icon} ${STALLS[state.slots[s.slot].kind].name} (plot ${s.slot + 1})`
      : 'spare hand';
    html += `<div style="display:flex;justify-content:space-between;align-items:center;padding:2.5px 0">
      <span><b>${s.name}</b> · ${where}</span>
      <button class="alt" data-action="fire" data-id="${s.id}" style="font-size:12px;padding:2px 8px">Let go</button></div>`;
  }
  html += `<button data-action="hire" ${state.money >= STAFF_HIRE_FEE ? '' : 'disabled'} style="margin-top:5px">🤝 Hire a hand — $${STAFF_HIRE_FEE}</button></div>`;
  html += `<div class="scard"><div class="sn">🏮 The street's fixed costs</div>
    <div class="bd">Rent $${DAILY_RENT} a night, due at midnight with the wages. Net worth now: <b>$${netWorth(state)}</b> — reach $3,000 to become a Market Legend.</div></div>`;
  return html;
}

function ledgerTab(state) {
  const t = state.today;
  let html = `<div class="scard"><div class="sn">📒 Tonight's ledger</div>
    <div class="ledgerline"><span>Sales so far</span><span class="pos">+$${t.revenue}</span></div>
    <div class="ledgerline"><span>Ingredients bought</span><span class="neg">−$${t.ingredientSpend}</span></div>
    <div class="ledgerline"><span>Customers served</span><span>${t.served}</span></div>
    <div class="ledgerline"><span>Turned away 😤</span><span>${t.turnedAway}</span></div></div>`;
  html += '<div class="scard"><div class="sn">Latest entries</div>';
  if (!state.ledger.length) html += '<div class="bd">Nothing yet tonight.</div>';
  for (const line of state.ledger.slice(0, 12)) {
    const cls = line.amount > 0 ? 'pos' : line.amount < 0 ? 'neg' : '';
    const amt = line.amount === 0 ? '—' : (line.amount > 0 ? `+$${line.amount}` : `−$${-line.amount}`);
    html += `<div class="ledgerline"><span>${line.text}</span><span class="${cls}">${amt}</span></div>`;
  }
  html += '</div>';
  return html;
}

let lastRender = 0;

export function refreshUI(state) {
  $('chip-money').querySelector('b').textContent = `$${Math.floor(state.money)}`;
  $('chip-money').classList.toggle('low', state.money < 100);
  $('chip-day').querySelector('b').textContent = `Day ${state.day}`;
  const elapsed = 1 - Math.max(0, state.timeLeft) / DAY_SECONDS;
  const hourFloat = OPEN_HOUR + elapsed * (CLOSE_HOUR - OPEN_HOUR);
  const hh = Math.floor(hourFloat);
  const mm = Math.floor((hourFloat - hh) * 60);
  $('chip-clock').querySelector('b').textContent =
    state.phase === 'open' ? `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : '—';
  $('chip-ingredients').querySelector('b').textContent = state.ingredients;
  $('chip-ingredients').classList.toggle('low', state.ingredients < 8);
  $('chip-mood').querySelector('b').textContent =
    state.mood.total ? `${Math.round((state.mood.happy / state.mood.total) * 100)}% happy` : '—';
  $('chip-event').textContent = `${state.event.icon} ${state.event.name}`;

  $('title-screen').classList.toggle('show', state.phase === 'title');
  $('report-modal').classList.toggle('show', state.phase === 'report');
  const end = $('end-screen');
  if (state.phase === 'over') {
    end.classList.add('show');
    $('end-title').textContent = '🌧️ The Street Goes Dark';
    $('end-text').innerHTML =
      `On night ${state.day} the books closed at <b>$${Math.floor(state.money)}</b> — rent and wages took what the stalls could not earn. The lanterns come down, but every tycoon starts with one bad street.`;
  } else if (state.phase === 'won') {
    end.classList.add('show');
    $('end-title').textContent = '🏆 Market Legend!';
    $('end-text').innerHTML =
      `Net worth <b>$${netWorth(state)}</b> — Lantern Street is the night market everyone talks about. The stalls are yours to keep growing.`;
    if (!$('keep-trading-btn')) {
      const btn = document.createElement('button');
      btn.className = 'bigbtn';
      btn.id = 'keep-trading-btn';
      btn.textContent = 'Keep Trading 🌙';
      btn.addEventListener('click', () => { state.phase = 'report'; });
      $('end-screen .card').appendChild(btn);
    }
  } else {
    end.classList.remove('show');
  }

  if (state.phase === 'report' && state.report) {
    const r = state.report;
    $('report-title').textContent = `📊 Day ${r.day} — Night Report`;
    $('report-event').textContent = `${state.event.icon} ${state.event.name} · ${r.served} served, ${r.turnedAway} turned away`;
    $('report-table').innerHTML = `
      <tr><td>🍜 Sales (${r.sales})</td><td>+$${r.revenue}</td></tr>
      <tr><td>📦 Ingredients</td><td>−$${r.ingredientSpend}</td></tr>
      <tr><td>🧑‍🍳 Wages</td><td>−$${r.wages}</td></tr>
      <tr><td>🏮 Street rent</td><td>−$${r.rent}</td></tr>
      <tr class="total"><td>Net for the night</td><td>${r.net >= 0 ? '+' : '−'}$${Math.abs(r.net)}</td></tr>
      <tr><td>Cash on hand</td><td>$${Math.floor(r.money)}</td></tr>
      <tr><td>Net worth</td><td>$${r.netWorth}</td></tr>`;
    $('report-verdict').textContent = r.net >= 0
      ? 'A night in the black. Reinvest before the crowd forgets your name.'
      : '⚠️ A night in the red — that is how streets die. Trim prices to fill queues, or cut a wage before the next night.';
  }

  const now = performance.now();
  if (now - lastRender > 300) {
    lastRender = now;
    renderTabs(state);
  }
}

export { slotRect };
