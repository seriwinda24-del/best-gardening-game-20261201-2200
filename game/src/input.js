// Mouse + keyboard input. Clicks do exactly one thing, in the priority the
// HUD shows (aphids → harvest → water → plant); hover previews the next
// action beside the watering can.

import { CROP_ORDER } from './config.js';
import { buySeed, clickBed } from './logic.js';
import { bedAt } from './render.js';
import { nextAction } from './state.js';
import { CROPS } from './config.js';

function inside(px, py, r) {
  return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function createInput(state, ui, hooks) {
  const mouse = { x: 640, y: 400, overBed: null, actionLabel: '' };

  function updateHover(px, py) {
    mouse.x = px;
    mouse.y = py;
    mouse.overBed = null;
    mouse.actionLabel = '';
    if (state.screen !== 'play') return;
    const hit = bedAt(px, py);
    if (hit) {
      mouse.overBed = hit;
      mouse.actionLabel = '➤ ' + nextAction(state, state.beds[hit.index], CROPS);
    }
  }

  function handleClick(px, py) {
    if (state.screen === 'title') {
      hooks.start();
      return;
    }
    if (state.screen === 'summary') {
      hooks.continueDay();
      return;
    }
    if (state.screen === 'over') return;
    // Seed cards: click selects, click BUY buys one seed.
    for (const card of ui.seedCards) {
      if (inside(px, py, card.buyRect)) {
        if (buySeed(state, card.id)) hooks.sound('buy');
        else hooks.sound('deny');
        return;
      }
      if (inside(px, py, card.rect)) {
        state.selectedSeed = card.id;
        hooks.sound('select');
        return;
      }
    }
    if (inside(px, py, ui.endDayBtn)) {
      hooks.endDay();
      return;
    }
    if (inside(px, py, ui.restartBtn)) {
      hooks.restart();
      return;
    }
    const hit = bedAt(px, py);
    if (hit) {
      const result = clickBed(state, hit.index);
      hooks.sound(result === 'none' ? 'deny' : result);
    }
  }

  function handleKey(key) {
    const k = key.toLowerCase();
    if (k === 'r') { hooks.restart(); return; }
    if (state.screen === 'title' && (k === ' ' || k === 'enter')) { hooks.start(); return; }
    if (state.screen === 'summary' && (k === ' ' || k === 'enter')) { hooks.continueDay(); return; }
    if (state.screen === 'over') return;
    if (k === ' ') { hooks.endDay(); return; }
    const n = parseInt(k, 10);
    if (n >= 1 && n <= CROP_ORDER.length) {
      state.selectedSeed = CROP_ORDER[n - 1];
      hooks.sound('select');
    }
  }

  return { mouse, updateHover, handleClick, handleKey };
}
