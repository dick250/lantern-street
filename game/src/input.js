// input.js — clicking the street: a click on a plot selects it and opens
// the right tab (Build for an empty plot, Stall for a trading one), and the
// keyboard runs the clock (Space pauses, 1/2 set the pace).

import { slotRect } from './state.js';

export function attachInput(canvas, state) {
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    for (let i = 0; i < state.slots.length; i++) {
      const r = slotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        state.selected = i;
        state.tab = state.slots[i] ? 'stall' : 'build';
        return;
      }
    }
    state.selected = null;
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      state.setSpeed(state.speed === 0 ? 1 : 0);
    } else if (e.key === '1') state.setSpeed(1);
    else if (e.key === '2') state.setSpeed(2);
  });
}
