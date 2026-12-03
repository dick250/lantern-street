// render.js — paints Lantern Street at night: the sky and moon, strings of
// glowing lanterns, eight plots with their booths (each stall kind with its
// own silhouette and colours), staff behind counters, the walking crowd,
// queues, and the little gold coins of text that float up on every sale.

import { VIEW_W, VIEW_H, STALLS } from './config.js';
import { slotRect, counterSpot, stallStaffed } from './state.js';

const LANTERN_COLORS = ['#ff5a3c', '#ffb03a', '#ffe066', '#7dd069', '#4bb8c9', '#ff7ab0'];

export function drawStreet(ctx, state) {
  drawSky(ctx, state);
  drawGround(ctx);
  drawLanterns(ctx, state);
  for (let i = 0; i < state.slots.length; i++) drawSlot(ctx, state, i);
  for (const c of state.customers) drawCustomer(ctx, c);
  drawFloats(ctx, state);
  if (state.event && state.event.id === 'rain' && state.phase === 'open') drawRain(ctx);
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1b1030');
  g.addColorStop(0.5, '#2a1a44');
  g.addColorStop(1, '#3a2350');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // stars and the moon
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % VIEW_W, y = (i * 97) % 120;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(VIEW_W - 70, 42, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a44';
  ctx.beginPath(); ctx.arc(VIEW_W - 78, 36, 14, 0, Math.PI * 2); ctx.fill();
  // rooftops silhouette behind the top stalls
  ctx.fillStyle = '#140b24';
  for (let i = 0; i < 7; i++) {
    const x = i * 160 - 20, h = 26 + (i % 3) * 9;
    ctx.fillRect(x, 58 - h, 150, h);
  }
}

function drawGround(ctx) {
  // stall aprons
  ctx.fillStyle = '#4a3a63';
  ctx.fillRect(0, 52, VIEW_W, 148);
  ctx.fillRect(0, 430, VIEW_W, 148);
  // the walking lane
  ctx.fillStyle = '#33254d';
  ctx.fillRect(0, 200, VIEW_W, 230);
  ctx.strokeStyle = 'rgba(255,224,138,.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 22]);
  ctx.beginPath();
  ctx.moveTo(0, 315);
  ctx.lineTo(VIEW_W, 315);
  ctx.stroke();
  ctx.setLineDash([]);
  // kerbs
  ctx.fillStyle = '#5d4a7a';
  ctx.fillRect(0, 196, VIEW_W, 5);
  ctx.fillRect(0, 429, VIEW_W, 5);
}

function drawLanterns(ctx, state) {
  const t = performance.now() / 1000;
  for (let row = 0; row < 3; row++) {
    const y0 = 208 + row * 62;
    ctx.strokeStyle = 'rgba(20,12,30,.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 24) {
      const sag = Math.sin((x / VIEW_W) * Math.PI) * 16;
      const sway = Math.sin(t * 0.9 + x / 90 + row) * 2;
      if (x === 0) ctx.moveTo(x, y0 + sway);
      else ctx.lineTo(x, y0 + sag + sway);
    }
    ctx.stroke();
    for (let k = 0; k < 14; k++) {
      const x = 36 + k * 72;
      const sag = Math.sin((x / VIEW_W) * Math.PI) * 16;
      const sway = Math.sin(t * 0.9 + x / 90 + row) * 2;
      const y = y0 + sag + sway + 7;
      const col = LANTERN_COLORS[(k + row * 3) % LANTERN_COLORS.length];
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 13);
      glow.addColorStop(0, col);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 13, y - 13, 26, 26);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(x, y, 5.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSlot(ctx, state, i) {
  const r = slotRect(i);
  const st = state.slots[i];
  const selected = state.selected === i;
  if (!st) {
    ctx.save();
    ctx.strokeStyle = selected ? '#ffd34d' : 'rgba(255,233,168,.5)';
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.setLineDash([9, 7]);
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,233,168,.75)';
    ctx.font = 'bold 17px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('＋ EMPTY PLOT', r.x + r.w / 2, r.y + r.h / 2 - 4);
    ctx.font = '13px Georgia';
    ctx.fillStyle = 'rgba(255,233,168,.5)';
    ctx.fillText(`plot ${i + 1} — click to build`, r.x + r.w / 2, r.y + r.h / 2 + 18);
    ctx.restore();
    return;
  }
  const def = STALLS[st.kind];
  const staffed = stallStaffed(state, i);
  // booth body
  ctx.fillStyle = def.color;
  roundRect(ctx, r.x + 8, r.y + 34, r.w - 16, r.h - 42, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(r.x + 8, r.y + 34, r.w - 16, 10);
  // roof: a trapezoid with a scalloped hem, distinct per stall by colour
  ctx.fillStyle = def.roof;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y + 40);
  ctx.lineTo(r.x + 16, r.y + 8);
  ctx.lineTo(r.x + r.w - 16, r.y + 8);
  ctx.lineTo(r.x + r.w, r.y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  for (let s = 0; s < 9; s++) {
    ctx.beginPath();
    ctx.arc(r.x + 16 + s * ((r.w - 32) / 8), r.y + 40, 6, 0, Math.PI);
    ctx.fill();
  }
  // sign board: icon, name, price tag
  ctx.fillStyle = '#fdf3df';
  roundRect(ctx, r.x + 22, r.y + 12, r.w - 44, 27, 6);
  ctx.fill();
  ctx.font = '15px Georgia';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2a1e17';
  ctx.fillText(`${def.icon} ${def.name}`, r.x + 29, r.y + 31);
  ctx.font = 'bold 14px Georgia';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(`$${st.price}`, r.x + r.w - 29, r.y + 31);
  // level stars
  ctx.font = '12px Georgia';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe066';
  ctx.fillText('★'.repeat(st.level), r.x + 14, r.y + 58);
  // counter
  const counterY = r.top ? r.y + r.h - 26 : r.y + 8;
  ctx.fillStyle = '#caa06a';
  roundRect(ctx, r.x + 18, counterY, r.w - 36, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#a87f45';
  ctx.fillRect(r.x + 18, counterY + 11, r.w - 36, 5);
  // the hand behind the counter
  if (staffed) {
    const hand = state.staff.find((s) => s.slot === i);
    const hx = r.x + r.w / 2, hy = r.top ? counterY - 8 : counterY + 24;
    ctx.fillStyle = '#3f6d8f';
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath(); ctx.arc(hx, hy - 11, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '10.5px Georgia';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,250,235,.9)';
    ctx.fillText(hand ? hand.name : '', hx, hy + (r.top ? 24 : -18));
  } else {
    badge(ctx, r.x + r.w / 2, r.y + r.h / 2 + 16, '⚠ NO STAFF', '#b3352b');
  }
  if (st.kind !== 'toys' && state.ingredients <= 0) {
    badge(ctx, r.x + r.w / 2, r.y + r.h / 2 + 38, '📦 OUT OF INGREDIENTS', '#b3352b');
  }
  // serve progress over the counter while someone is being served
  if (st.queue.length && st.serveT > 0) {
    const spot = counterSpot(i);
    ctx.fillStyle = 'rgba(10,6,16,.6)';
    ctx.fillRect(spot.x - 16, spot.y + (r.top ? 12 : -24), 32, 5);
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(spot.x - 15, spot.y + (r.top ? 13 : -23), 30 * Math.min(1, st.serveT / 4), 3);
  }
  if (selected) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3.5;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.stroke();
  }
}

function badge(ctx, x, y, text, color) {
  ctx.font = 'bold 12px Georgia';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = color;
  roundRect(ctx, x - w / 2, y - 10, w, 19, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 4);
}

function drawCustomer(ctx, c) {
  const bob = c.state === 'queue' ? 0 : Math.sin(performance.now() / 140 + c.bob) * 1.6;
  ctx.fillStyle = 'rgba(8,4,16,.35)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.color;
  roundRect(ctx, c.x - 6.5, c.y - 4 + bob * 0.4, 13, 15, 5);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(c.x, c.y - 9 + bob * 0.4, 5.6, 0, Math.PI * 2); ctx.fill();
  if (c.mood === 'happy') {
    ctx.font = '12px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('😊', c.x + 11, c.y - 12);
  } else if (c.mood === 'angry') {
    ctx.font = '12px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('😤', c.x + 11, c.y - 12);
  }
}

function drawFloats(ctx, state) {
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3);
    ctx.font = 'bold 16px Georgia';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(20,10,4,.85)';
    ctx.lineWidth = 3.5;
    const y = f.y - f.t * 24;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
}

function drawRain(ctx) {
  ctx.strokeStyle = 'rgba(170,200,255,.4)';
  ctx.lineWidth = 1.4;
  const off = (performance.now() / 9) % 26;
  ctx.beginPath();
  for (let x = -26; x < VIEW_W + 26; x += 26) {
    for (let y = -26; y < VIEW_H; y += 52) {
      ctx.moveTo(x + off, y + (off % 13));
      ctx.lineTo(x + off - 5, y + 15 + (off % 13));
    }
  }
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
