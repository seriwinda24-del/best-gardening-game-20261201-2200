// All canvas drawing: sky, beds, plants at every growth stage, the watering
// can in hand, the seed + harvest inventory, the season calendar, and the
// title / summary / game-over screens. Drawing only — no rules, no input.

import {
  BEDS_COLS, BEDS_ROWS, CANVAS_H, CANVAS_W, CROP_ORDER, CROPS,
  SEASONS, TOTAL_DAYS, WEATHERS, WIN_COINS, seasonOf, sellPrice,
} from './config.js';
import { weatherForDay } from './rng.js';
import { isRipe } from './state.js';

// Layout (1280 x 800 canvas, fixed — the page scales it to fit).
export const LAYOUT = {
  topH: 88,
  garden: { x: 24, y: 104, w: 832, h: 596 },
  panel: { x: 880, y: 104, w: 376, h: 596 },
  hint: { x: 24, y: 716, w: 1232, h: 64 },
};

export function bedRect(col, row) {
  const g = LAYOUT.garden;
  const bw = (g.w - (BEDS_COLS - 1) * 16) / BEDS_COLS;
  const bh = (g.h - (BEDS_ROWS - 1) * 18) / BEDS_ROWS;
  return { x: g.x + col * (bw + 16), y: g.y + row * (bh + 18), w: bw, h: bh };
}

export function bedAt(px, py) {
  for (let r = 0; r < BEDS_ROWS; r++) {
    for (let c = 0; c < BEDS_COLS; c++) {
      const b = bedRect(c, r);
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return { index: r * BEDS_COLS + c, rect: b };
      }
    }
  }
  return null;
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

function text(ctx, s, x, y, size, color, align = 'left', weight = '', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// ---- plants: one recognisable silhouette per crop, per growth stage ----

function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const t = crop.days === 0 ? 1 : stage / crop.days;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  if (t <= 0) {
    // Seed mound: three little dots in fresh soil.
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath(); ctx.ellipse(0, -4, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.color;
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(dx, -6, 3.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return;
  }
  const leaf = crop.leaf;
  const stemH = 18 + 34 * t;
  // Stem.
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -stemH * 0.5, 0, -stemH); ctx.stroke();
  // Leaves grow with the plant.
  const leafN = t < 0.4 ? 2 : t < 0.75 ? 4 : 6;
  ctx.fillStyle = leaf;
  for (let i = 0; i < leafN; i++) {
    const a = -0.5 - (i * 0.9) / Math.max(1, leafN - 1) + (i % 2) * 1.1;
    const lx = Math.sin(a) * 20 * t + 8;
    const ly = -stemH * (0.35 + 0.55 * (i / leafN));
    ctx.beginPath(); ctx.ellipse(lx, ly, 13 * t + 3, 6, a, 0, Math.PI * 2); ctx.fill();
  }
  if (t < 1) {
    // Buds before ripening.
    if (t >= 0.55) {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.arc(0, -stemH - 4, 6 + 4 * t, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8';
      ctx.beginPath(); ctx.arc(-2, -stemH - 6, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Ripe: the crop's own fruit, glowing so a ripe bed shouts from the sheet.
  ctx.save();
  ctx.shadowColor = crop.color;
  ctx.shadowBlur = 16;
  if (crop.id === 'sunberry') {
    for (const [dx, dy] of [[-14, -stemH - 6], [4, -stemH - 14], [16, -stemH - 2], [-2, -stemH + 2]]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.dark;
      ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'frostpea') {
    ctx.fillStyle = crop.color;
    for (const dx of [-16, 0, 16]) {
      roundRect(ctx, dx - 5, -stemH - 22, 10, 26, 5); ctx.fill();
      ctx.fillStyle = crop.dark;
      ctx.fillRect(dx - 5, -stemH - 8, 10, 3);
      ctx.fillStyle = crop.color;
    }
  } else if (crop.id === 'moonmelon') {
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, -stemH - 8, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.dark; ctx.lineWidth = 3;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(dx, -stemH - 24); ctx.quadraticCurveTo(dx + 4, -stemH - 8, dx, -stemH + 8); ctx.stroke();
    }
  } else {
    // goldpumpkin: one big ribbed pumpkin.
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, -16, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.dark; ctx.lineWidth = 3;
    for (const dx of [-13, 0, 13]) {
      ctx.beginPath(); ctx.moveTo(dx, -34); ctx.quadraticCurveTo(dx + 3, -16, dx, 2); ctx.stroke();
    }
    ctx.fillStyle = '#3f7a2e';
    ctx.fillRect(-2, -40, 5, 10);
  }
  ctx.restore();
  ctx.restore();
}

function drawAphid(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(-4, dy); ctx.lineTo(-11, dy - 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, dy); ctx.lineTo(11, dy - 3); ctx.stroke();
  }
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath(); ctx.arc(5, -2, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWaterDrop(ctx, x, y, filled, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(7, 2, 0, 8);
  ctx.quadraticCurveTo(-7, 2, 0, -8);
  ctx.fillStyle = filled ? '#3fa9ff' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = '#1d6fb8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// The watering can, drawn at the cursor — the can in hand.
export function drawCan(ctx, x, y, pours, actionLabel) {
  ctx.save();
  ctx.translate(x, y);
  // Droplets falling from the spout.
  ctx.fillStyle = '#7cc8ff';
  for (const [dx, dy, r] of [[-38, 26, 3], [-30, 38, 2.5], [-44, 44, 2]]) {
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
  }
  // Body, spout, handle.
  ctx.rotate(-0.12);
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -16, -14, 44, 30, 8); ctx.fill();
  ctx.fillStyle = '#4a7a49';
  ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-44, -18); ctx.lineTo(-44, -8); ctx.lineTo(-16, 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3d6b3c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(32, 2, 12, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(6, -2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Pours left, on a small pill under the can so it never covers a bed label.
  ctx.save();
  ctx.font = '700 15px system-ui, sans-serif';
  const pill = `💧 ${pours}`;
  const pw = ctx.measureText(pill).width + 16;
  ctx.fillStyle = 'rgba(20,26,18,0.88)';
  roundRect(ctx, x - pw / 2, y + 44, pw, 24, 12); ctx.fill();
  text(ctx, pill, x, y + 61, 15, '#bfe3ff', 'center', '700');
  ctx.restore();
  if (actionLabel) {
    ctx.save();
    ctx.font = '700 15px system-ui, sans-serif';
    const w = ctx.measureText(actionLabel).width + 18;
    ctx.fillStyle = 'rgba(20,26,18,0.88)';
    roundRect(ctx, x + 18, y + 22, w, 26, 13); ctx.fill();
    text(ctx, actionLabel, x + 27, y + 40, 15, '#ffe9a8', 'left', '700');
    ctx.restore();
  }
}

// ---- screens ----

function drawTopBar(ctx, state) {
  const season = seasonOf(state.day);
  ctx.fillStyle = '#20301c';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.topH);
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(0, LAYOUT.topH - 4, CANVAS_W, 4);
  text(ctx, 'EMBERGARDEN', 24, 40, 30, '#ffd23d', 'left', '800', 'Georgia, serif');
  text(ctx, 'a year in twelve beds', 24, 64, 13, '#bcd6a8', 'left', '', 'Georgia, serif');
  // Coins.
  ctx.fillStyle = '#3a2f10';
  roundRect(ctx, 300, 14, 205, 56, 12); ctx.fill();
  ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 2;
  roundRect(ctx, 300, 14, 205, 56, 12); ctx.stroke();
  text(ctx, '🪙', 314, 52, 26, '#ffd23d');
  text(ctx, `${state.coins}`, 348, 53, 30, '#ffd23d', 'left', '800');
  text(ctx, `/ ${WIN_COINS} to win`, 348 + ctx.measureText(`${state.coins}`).width + 10, 53, 14, '#e8d9a0');
  // Season calendar: 28 day cells in 4 season blocks.
  const calX = 520;
  const cellW = 15;
  const cellH = 30;
  const calY = 12;
  text(ctx, 'SEASON CALENDAR', calX, calY + 11, 11, '#9fc48a', 'left', '700');
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const x = calX + (d - 1) * (cellW + 2);
    const isToday = d === state.day;
    const isPast = d < state.day;
    ctx.fillStyle = isToday ? '#ffd23d' : isPast ? '#4a5a42' : s.tint;
    if (isToday) { ctx.save(); ctx.shadowColor = '#ffd23d'; ctx.shadowBlur = 8; }
    roundRect(ctx, x, calY + 16, cellW, cellH, 4); ctx.fill();
    ctx.restore();
    ctx.fillStyle = isToday ? '#20301c' : '#20301c';
    text(ctx, `${d}`, x + cellW / 2, calY + 37, 11, isPast ? '#d8e6cc' : '#20301c', 'center', isToday ? '800' : '');
  }
  // Season names under the blocks.
  for (let i = 0; i < 4; i++) {
    const x = calX + i * 7 * (cellW + 2);
    text(ctx, SEASONS[i].icon + ' ' + SEASONS[i].id, x, calY + 62, 11, SEASONS[i].tint, 'left', '700');
  }
  // Weather forecast: today + next 2 days.
  const fx = calX + 28 * (cellW + 2) + 18;
  text(ctx, 'FORECAST', fx, calY + 11, 11, '#9fc48a', 'left', '700');
  for (let k = 0; k < 3; k++) {
    const d = Math.min(TOTAL_DAYS, state.day + k);
    const w = WEATHERS[weatherForDay(d)];
    text(ctx, `${k === 0 ? 'Today' : 'D+' + k} ${w.icon}`, fx, calY + 32 + k * 15, 13, '#e8f2dc', 'left', k === 0 ? '700' : '');
  }
}

function drawBeds(ctx, state, hover) {
  const g = LAYOUT.garden;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  roundRect(ctx, g.x - 8, g.y - 8, g.w + 16, g.h + 16, 16); ctx.fill();
  const season = seasonOf(state.day);
  for (let r = 0; r < BEDS_ROWS; r++) {
    for (let c = 0; c < BEDS_COLS; c++) {
      const i = r * BEDS_COLS + c;
      const b = bedRect(c, r);
      const bed = state.beds[i];
      const hovered = hover && hover.index === i;
      // Soil.
      ctx.fillStyle = hovered ? '#8a5f36' : season.soil;
      roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(ctx, b.x, b.y + b.h - 14, b.w, 14, 7); ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 3;
      for (let fy = 1; fy <= 3; fy++) {
        const y = b.y + (b.h / 4) * fy;
        ctx.beginPath(); ctx.moveTo(b.x + 10, y); ctx.lineTo(b.x + b.w - 10, y); ctx.stroke();
      }
      // Moisture drops, top-left.
      for (let m = 0; m < 2; m++) drawWaterDrop(ctx, b.x + 18 + m * 18, b.y + 20, m < bed.moisture, 0.9);
      // Plant.
      if (bed.crop) {
        const crop = CROPS[bed.crop];
        const cx = b.x + b.w / 2;
        const baseY = b.y + b.h - 34;
        drawPlant(ctx, crop, bed.stage, cx, baseY, 1.35);
        if (isRipe(bed, CROPS)) {
          text(ctx, 'READY ✓', cx, b.y + 26, 13, '#ffe9a8', 'center', '800');
        } else if (crop.hatesSeason === season.id) {
          text(ctx, '⚠ wilts in ' + season.id, cx, b.y + 26, 12, '#ff8a7a', 'center', '700');
        } else {
          text(ctx, `${crop.name} · ${bed.stage}/${crop.days}`, cx, b.y + 26, 12, '#efe6c8', 'center', '700');
        }
      } else {
        text(ctx, 'empty bed', b.x + b.w / 2, b.y + b.h / 2 + 6, 14, 'rgba(255,255,255,0.45)', 'center', '600');
      }
      // Aphids.
      if (bed.aphids) {
        drawAphid(ctx, b.x + b.w - 34, b.y + 26);
        drawAphid(ctx, b.x + b.w - 52, b.y + 40);
        text(ctx, '🐛 APHIDS!', b.x + b.w / 2, b.y + b.h - 44, 13, '#ff8a7a', 'center', '800');
      }
      if (hovered) {
        ctx.strokeStyle = '#ffd23d';
        ctx.lineWidth = 3;
        roundRect(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 14); ctx.stroke();
      }
    }
  }
}

function drawPanel(ctx, state, ui) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f4ead2';
  roundRect(ctx, p.x, p.y, p.w, p.h, 16); ctx.fill();
  ctx.strokeStyle = '#c9b489'; ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 16); ctx.stroke();
  let y = p.y + 30;
  text(ctx, '🌱 SEED INVENTORY', p.x + 18, y, 15, '#4a3b1e', 'left', '800');
  y += 14;
  // Seed cards.
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const selected = state.selectedSeed === id;
    const cardY = y;
    const cardH = 74;
    ctx.fillStyle = selected ? '#fff3c4' : '#fffdf4';
    roundRect(ctx, p.x + 14, cardY, p.w - 28, cardH, 10); ctx.fill();
    ctx.strokeStyle = selected ? '#e09a00' : '#d8c9a0';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, p.x + 14, cardY, p.w - 28, cardH, 10); ctx.stroke();
    // Mini plant icon.
    drawPlant(ctx, crop, crop.days, p.x + 48, cardY + cardH - 12, 0.55);
    text(ctx, `${crop.name}`, p.x + 78, cardY + 24, 16, '#33270f', 'left', '800');
    const bonus = crop.bonusSeason ? `★ +50% in ${crop.bonusSeason}` : 'any season';
    text(ctx, `${crop.days} days · ${crop.cost}🪙 · ${bonus}`, p.x + 78, cardY + 44, 12, '#6b5a33');
    text(ctx, crop.blurb, p.x + 78, cardY + 62, 11, '#8a7a52');
    // Count + buy.
    text(ctx, `×${state.seeds[id]}`, p.x + p.w - 96, cardY + 30, 20, '#33270f', 'right', '800');
    const buy = { x: p.x + p.w - 88, y: cardY + 12, w: 70, h: 50 };
    ctx.fillStyle = state.coins >= crop.cost ? '#3f9e4d' : '#b9b09a';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8); ctx.fill();
    text(ctx, 'BUY', buy.x + buy.w / 2, buy.y + 20, 13, '#fff', 'center', '800');
    text(ctx, `${crop.cost}🪙`, buy.x + buy.w / 2, buy.y + 38, 12, '#fff', 'center', '700');
    ui.seedCards.push({ id, rect: { x: p.x + 14, y: cardY, w: p.w - 28, h: cardH }, buyRect: buy });
    y += cardH + 8;
  }
  // Harvest basket.
  y += 6;
  text(ctx, '🧺 HARVEST BASKET', p.x + 18, y, 15, '#4a3b1e', 'left', '800');
  y += 8;
  ctx.fillStyle = '#e7d9b4';
  roundRect(ctx, p.x + 14, y, p.w - 28, 64, 10); ctx.fill();
  let bx = p.x + 30;
  let anyHarvest = false;
  for (const id of CROP_ORDER) {
    if (state.harvest[id] > 0) {
      anyHarvest = true;
      const crop = CROPS[id];
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.arc(bx, y + 26, 11, 0, Math.PI * 2); ctx.fill();
      text(ctx, `×${state.harvest[id]}`, bx + 16, y + 31, 14, '#33270f', 'left', '800');
      bx += 78;
    }
  }
  if (!anyHarvest) text(ctx, 'Nothing harvested yet — ripe crops sell on click.', p.x + 30, y + 32, 13, '#8a7a52');
  else text(ctx, `Earned ${state.earned}🪙 · ${state.harvestedCount} crops`, p.x + 30, y + 54, 12, '#6b5a33');
  y += 78;
  // Pours left.
  text(ctx, `💧 Watering can: ${state.pours} pour${state.pours === 1 ? '' : 's'} left today`, p.x + 18, y, 14, '#2c5a2e', 'left', '700');
  y += 12;
  // End day button.
  const endBtn = { x: p.x + 14, y, w: p.w - 28, h: 46 };
  ctx.fillStyle = '#2e6b34';
  roundRect(ctx, endBtn.x, endBtn.y, endBtn.w, endBtn.h, 10); ctx.fill();
  text(ctx, '🌙  END DAY  (Space)', endBtn.x + endBtn.w / 2, endBtn.y + 30, 17, '#fff', 'center', '800');
  ui.endDayBtn = endBtn;
  y += 58;
  const rsBtn = { x: p.x + 14, y, w: p.w - 28, h: 34 };
  ctx.fillStyle = '#8a7a52';
  roundRect(ctx, rsBtn.x, rsBtn.y, rsBtn.w, rsBtn.h, 8); ctx.fill();
  text(ctx, '↺  Restart  (R)', rsBtn.x + rsBtn.w / 2, rsBtn.y + 23, 14, '#fff', 'center', '700');
  ui.restartBtn = rsBtn;
}

function drawHint(ctx, state) {
  const h = LAYOUT.hint;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, h.x, h.y, h.w, h.h, 12); ctx.fill();
  const season = seasonOf(state.day);
  const crop = CROPS[state.selectedSeed];
  const lines = [
    `Day ${state.day}/28 · ${season.icon} ${season.id} · ${WEATHERS[state.weather].icon} ${WEATHERS[state.weather].label}`,
    `Holding: ${crop.name} seeds (keys 1–4 switch) — click a bed to plant, water, harvest. Click 🐛 to shoo aphids.`,
    `Goal: ${WIN_COINS}🪙 by Day 28. ${crop.bonusSeason ? crop.name + ' pays +50% in ' + crop.bonusSeason + '.' : ''} Ripe crops glow — click them to sell.`,
  ];
  lines.forEach((line, i) => text(ctx, line, h.x + 18, h.y + 22 + i * 17, i === 0 ? 14 : 13, i === 0 ? '#ffe9a8' : '#dfe9d2', 'left', i === 0 ? '700' : ''));
  if (state.message) {
    text(ctx, state.message, h.x + h.w - 18, h.y + 30, 15, '#ffd23d', 'right', '800');
  }
}

function drawOverlay(ctx, title, subtitle, lines, accent) {
  ctx.fillStyle = 'rgba(16,24,14,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 720;
  const h = 130 + lines.length * 30;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = '#f4ead2';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, title, CANVAS_W / 2, y + 62, 40, '#33270f', 'center', '800', 'Georgia, serif');
  text(ctx, subtitle, CANVAS_W / 2, y + 94, 16, '#6b5a33', 'center', '');
  lines.forEach((line, i) => text(ctx, line, CANVAS_W / 2, y + 132 + i * 30, 16, '#33270f', 'center', i === lines.length - 1 ? '700' : ''));
}

// ---- main entry ----

export function render(ctx, state, mouse, ui) {
  const season = seasonOf(state.day);
  // Sky + ground.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#6d8f4e';
  ctx.fillRect(0, LAYOUT.topH, CANVAS_W, CANVAS_H - LAYOUT.topH);
  // Soft sun / moon in the corner.
  ctx.fillStyle = season.id === 'Winter' ? '#fff8dc' : '#ffe98a';
  ctx.beginPath(); ctx.arc(1210, 130, 26, 0, Math.PI * 2); ctx.fill();
  drawTopBar(ctx, state);
  if (state.screen === 'title') {
    // A lively garden behind the title card: reuse the beds.
    drawBeds(ctx, state, null);
    drawOverlay(ctx, 'EMBERGARDEN', 'A year in twelve beds — plant, water, harvest, beat the seasons.',
      [
        '🖱️ Click a bed: plant → water → harvest. Click 🐛 to shoo aphids.',
        '💧 6 pours a day. Soil moisture carries overnight — rain helps, drought hurts.',
        `🪙 Reach ${WIN_COINS} coins by Day 28 to win. Space ends the day · R restarts.`,
        '▶  CLICK ANYWHERE TO START',
      ], '#e09a00');
    return ui;
  }
  drawBeds(ctx, state, mouse && mouse.overBed ? mouse.overBed : null);
  drawPanel(ctx, state, ui);
  drawHint(ctx, state);
  // The can in hand, following the cursor.
  if (mouse && state.screen === 'play') {
    drawCan(ctx, mouse.x, mouse.y, state.pours, mouse.actionLabel || '');
  }
  if (state.screen === 'summary' && state.summary) {
    drawOverlay(ctx, `Day ${state.day} — ${season.icon} ${season.id}`,
      `${WEATHERS[state.weather].icon} ${WEATHERS[state.weather].label} · ${state.pours} pours refilled · Coins ${state.coins}🪙`,
      [...state.summary, '▶  CLICK OR PRESS SPACE TO KEEP GARDENING'], '#2e6b34');
  }
  if (state.screen === 'over') {
    const win = state.won;
    drawOverlay(ctx, win ? '🏆 HARVEST CHAMPION!' : '🥀 SEASON OVER',
      win ? `You grew ${WIN_COINS}+ coins in 28 days — the garden thrives!` : `The year ended at ${state.coins}🪙 — short of ${WIN_COINS}.`,
      [
        `Final coins: ${state.coins}🪙 · Crops harvested: ${state.harvestedCount} · Coins earned: ${state.earned}🪙`,
        `Best this session: ${state.best}🪙`,
        '↺  PRESS R TO PLANT A NEW YEAR',
      ], win ? '#e09a00' : '#7a6a4a');
  }
  return ui;
}
