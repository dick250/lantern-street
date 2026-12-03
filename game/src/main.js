// main.js — boots Lantern Street: builds the market, wires the panels and
// the mouse, stages a screenshot scene when ?shot= is in the URL, and runs
// the frame loop (trade, draw, refresh the books).

import { createGame } from './state.js';
import { stepEconomy } from './economy.js';
import { drawStreet } from './render.js';
import { buildStaticUI, refreshUI } from './ui.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const state = createGame(seed);
if (shot) {
  stageShot(state, shot);
  state.speed = 0; // a staged scene holds still for its portrait
}

buildStaticUI(state);
const canvas = document.getElementById('street');
attachInput(canvas, state);
const ctx = canvas.getContext('2d');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  stepEconomy(state, dt * state.speed);
  drawStreet(ctx, state);
  refreshUI(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
