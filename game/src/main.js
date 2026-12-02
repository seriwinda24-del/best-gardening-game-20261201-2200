// EMBERGARDEN — boot + game loop. Wires state, logic, input and render
// together; owns the canvas, the resize scaling and the URL shot presets.

import { CANVAS_H, CANVAS_W } from './config.js';
import { playSound } from './audio.js';
import { createInput } from './input.js';
import { endDay, restart, startDay } from './logic.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { newGame } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let state = newGame();
const ui = { seedCards: [], endDayBtn: null, restartBtn: null };
let mousePos = { x: 640, y: 400 };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

function flash(message) {
  state.message = message;
  state.messageUntil = performance.now() + 2200;
}

const hooks = {
  sound: (name) => playSound(name),
  start() {
    state.screen = 'play';
    startDay(state);
    playSound('day');
  },
  continueDay() {
    state.screen = 'play';
    playSound('select');
  },
  endDay() {
    if (state.screen !== 'play') return;
    endDay(state);
    playSound(state.screen === 'over' ? (state.won ? 'win' : 'deny') : 'day');
  },
  restart() {
    // Keep the same object identity: input.js closes over this object, so a
    // fresh year is poured into it instead of rebinding the variable.
    const fresh = restart(state);
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    input.mouse.x = 640;
    input.mouse.y = 400;
    flash('A fresh year — plant something!');
    playSound('day');
  },
};

const input = createInput(state, ui, hooks);

canvas.addEventListener('mousemove', (event) => {
  const p = toGameCoords(event);
  mousePos = p;
  input.updateHover(p.x, p.y);
});
canvas.addEventListener('click', (event) => {
  const p = toGameCoords(event);
  input.handleClick(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  input.handleKey(event.key);
});
window.addEventListener('resize', fitCanvas);

// Screenshot presets (?shot=start|play|harvest|end) render a fixed state.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const pos = applyShot(state, shot);
  if (pos) {
    mousePos = pos;
    input.updateHover(pos.x, pos.y);
  }
}

fitCanvas();

function frame(now) {
  if (state.message && now > state.messageUntil) state.message = '';
  ui.seedCards = [];
  ui.endDayBtn = null;
  ui.restartBtn = null;
  const mouse = {
    x: mousePos.x,
    y: mousePos.y,
    overBed: input.mouse.overBed,
    actionLabel: input.mouse.actionLabel,
  };
  render(ctx, state, mouse, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
