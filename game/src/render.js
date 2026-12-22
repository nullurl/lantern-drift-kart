// All drawing: the Lantern Loop at dusk, karts, pickups, particles, HUD.
// Camera follows the player with a slight look-ahead; the whole circuit
// is also drawn as a minimap so position and laps read at a glance.
import { CENTER, ROAD_HALF, SAMPLES, pointAt, SHORTCUT } from './track.js';
import { ITEMS } from './items.js';

const W = 1280, H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function trackPath(ctx) {
  ctx.beginPath();
  CENTER.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function drawGround(ctx, cam, deco, time) {
  ctx.fillStyle = '#6fa843';
  ctx.fillRect(cam.x - W, cam.y - H, W * 2, H * 2);
  // Mowing stripes across the infield.
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#ffffff';
  for (let i = -8; i < 8; i++) if (i % 2 === 0) ctx.fillRect(i * 220, -950, 220, 1900);
  ctx.restore();
  // Pond in the middle of the loop.
  ctx.fillStyle = '#3d8fa8';
  ctx.beginPath(); ctx.ellipse(-60, 30, 300, 185, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(-240 + i * 62, -30 + Math.sin(time * 1.3 + i) * 8 + (i % 3) * 46, 34, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of deco.flowers) {
    if (Math.abs(f.x - cam.x) > W * 0.75 || Math.abs(f.y - cam.y) > H * 0.75) continue;
    ctx.fillStyle = `hsl(${f.hue} 85% 72%)`;
    ctx.fillRect(f.x, f.y, 5, 5);
  }
}

function drawShortcut(ctx) {
  const a = pointAt(SHORTCUT.from, 0), b = pointAt(SHORTCUT.to, 0);
  ctx.save();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 92;
  ctx.lineCap = 'round';
  ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#5d4320';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GRAVEL CUT →', (a.x + b.x) / 2, (a.y + b.y) / 2 - 58);
  ctx.restore();
}

function drawTrack(ctx, time) {
  ctx.lineJoin = 'round';
  trackPath(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.22)';
  ctx.lineWidth = ROAD_HALF * 2 + 30;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = ROAD_HALF * 2 + 18;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = ROAD_HALF * 2 + 18;
  ctx.setLineDash([46, 46]);
  ctx.lineDashOffset = 23;
  ctx.stroke();
  ctx.setLineDash([]);
  trackPath(ctx);
  ctx.strokeStyle = '#3c414d';
  ctx.lineWidth = ROAD_HALF * 2;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.10)';
  ctx.lineWidth = ROAD_HALF * 2 - 34;
  ctx.stroke();
  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,235,170,.75)';
  ctx.lineWidth = 5;
  ctx.setLineDash([30, 34]);
  trackPath(ctx);
  ctx.stroke();
  ctx.setLineDash([]);
  drawShortcut(ctx);
  // Start / finish chequer band across the road at progress 0.
  const c = pointAt(0, 0);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  const cell = 21.5;
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = (r + i) % 2 === 0 ? '#151515' : '#ffffff';
      ctx.fillRect(-cell / 2 + r * cell - cell / 2, -ROAD_HALF + i * cell, cell, cell);
    }
  }
  ctx.restore();
  // Gantry over the line.
  const left = pointAt(0, -ROAD_HALF - 34), right = pointAt(0, ROAD_HALF + 34);
  ctx.strokeStyle = '#27324a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
  ctx.save();
  ctx.translate(c.x, c.y - ROAD_HALF - 58);
  ctx.fillStyle = '#ffd60a';
  roundRect(ctx, -128, -28, 256, 56, 12); ctx.fill();
  ctx.strokeStyle = '#27324a'; ctx.lineWidth = 5;
  roundRect(ctx, -128, -28, 256, 56, 12); ctx.stroke();
  ctx.fillStyle = '#27324a';
  ctx.font = '900 33px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ FINISH ★', 0, 2);
  ctx.restore();
  void time;
}

function drawDeco(ctx, cam, deco, time) {
  for (const t of deco.trees) {
    if (Math.abs(t.x - cam.x) > W * 0.8 || Math.abs(t.y - cam.y) > H * 0.8) continue;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 12, t.r, t.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t.tone > 0.72 ? '#d98a4b' : (t.tone > 0.4 ? '#2e7d46' : '#256b3c');
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.32, t.y - t.r * 0.34, t.r * 0.52, 0, Math.PI * 2); ctx.fill();
  }
  for (const l of deco.lanterns) {
    if (Math.abs(l.x - cam.x) > W * 0.8 || Math.abs(l.y - cam.y) > H * 0.8) continue;
    const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 54);
    glow.addColorStop(0, `hsla(${l.hue} 95% 68% / .85)`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x, l.y, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `hsl(${l.hue} 90% 62%)`;
    ctx.beginPath(); ctx.ellipse(l.x, l.y, 11, 14 + Math.sin(time * 2 + l.x) * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,0,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(l.x, l.y, 11, 14, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPickups(ctx, world, time) {
  for (const pad of world.pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, -46, -58, 92, 116, 14); ctx.fill();
    ctx.fillStyle = '#ffe66d';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 30 - 14, 26); ctx.lineTo(i * 30 + 12, 0); ctx.lineTo(i * 30 - 14, -26);
      ctx.lineTo(i * 30 - 2, 0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#7a3c00';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOOST', 0, 48);
    ctx.restore();
  }
  for (const box of world.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(time * 3.2 + box.spinPhase) * 5;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(time * 2 + box.spinPhase) * 0.22);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    glow.addColorStop(0, 'rgba(255,214,64,.85)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    roundRect(ctx, -24, -24, 48, 48, 10); ctx.fill();
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 5;
    roundRect(ctx, -24, -24, 48, 48, 10); ctx.stroke();
    ctx.fillStyle = '#7a2d00';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
  for (const peel of world.peels) {
    ctx.save();
    ctx.translate(peel.x, peel.y);
    ctx.fillStyle = '#57a639';
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.4);
      ctx.beginPath(); ctx.ellipse(13, 0, 15, 6, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#d8f3a5';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Shadow + boost flame stay unrotated-ish, body rotates.
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(4, 9, 34, 22, kart.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flick = 26 + Math.sin(time * 42 + kart.index) * 9;
    const flame = ctx.createLinearGradient(-30, 0, -30 - flick - 34, 0);
    flame.addColorStop(0, '#fff3b0');
    flame.addColorStop(0.45, '#ff8c1a');
    flame.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-28, -11); ctx.lineTo(-34 - flick - 30, 0); ctx.lineTo(-28, 11);
    ctx.closePath(); ctx.fill();
  }
  // Wheels.
  ctx.fillStyle = '#1b1e26';
  for (const [wx, wy] of [[19, -21], [19, 21], [-19, -22], [-19, 22]]) {
    roundRect(ctx, wx - 10, wy - 6, 20, 12, 5); ctx.fill();
  }
  // Body, nose, seat, spoiler.
  ctx.fillStyle = kart.color;
  roundRect(ctx, -30, -20, 62, 40, 15); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath();
  ctx.moveTo(32, 0); ctx.lineTo(10, -17); ctx.lineTo(10, 17); ctx.closePath(); ctx.fill();
  roundRect(ctx, -34, -24, 12, 48, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.arc(20, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#27324a';
  ctx.font = '900 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.index + 1), 20, 1);
  // Driver helmet + visor.
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.arc(-4, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath(); ctx.arc(-1, 0, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#27324a';
  roundRect(ctx, 2, -8, 9, 16, 4); ctx.fill();
  ctx.restore();
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(76,201,240,.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -time * 60;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (kart.spin > 0) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ ★ ★', kart.x, kart.y - 46);
  }
  // Name plate.
  ctx.font = kart.isPlayer ? '900 19px system-ui, sans-serif' : '700 15px system-ui, sans-serif';
  const label = kart.isPlayer ? '▼ YOU' : kart.name;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = kart.isPlayer ? 'rgba(255,214,10,.95)' : 'rgba(20,26,42,.72)';
  roundRect(ctx, kart.x - w / 2, kart.y - 66, w, 24, 8); ctx.fill();
  ctx.fillStyle = kart.isPlayer ? '#27324a' : '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, kart.x, kart.y - 53);
}

function ordinal(n) { return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] ?? `${n}th`; }
function clock(seconds) {
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function drawHud(ctx, state) {
  const player = state.karts[0];
  ctx.textBaseline = 'alphabetic';
  // Lap + position, top left, big enough to read shrunk.
  ctx.fillStyle = 'rgba(16,22,38,.82)';
  roundRect(ctx, 22, 20, 300, 108, 16); ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(player.lap, state.lapsTotal)}/${state.lapsTotal}`, 42, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(`${ordinal(player.place)} of 8   ${clock(state.raceTime)}`, 42, 114);
  if (player.lap === state.lapsTotal && state.phase === 'race') {
    ctx.fillStyle = '#ff5964';
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText('FINAL LAP!', 356, 62);
  }
  // Item slot, top right.
  ctx.fillStyle = 'rgba(16,22,38,.82)';
  roundRect(ctx, W - 322, 20, 300, 108, 16); ctx.fill();
  ctx.fillStyle = '#9fb6dd';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ITEM  [Space]', W - 44, 50);
  if (player.item) {
    const item = ITEMS[player.item];
    ctx.fillStyle = item.color;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(`${item.glyph} ${item.label}`, W - 44, 102);
  } else {
    ctx.fillStyle = '#5f7296';
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillText('— grab a ? box —', W - 44, 100);
  }
  // Speed, bottom left.
  ctx.fillStyle = 'rgba(16,22,38,.82)';
  roundRect(ctx, 22, H - 104, 232, 82, 16); ctx.fill();
  ctx.fillStyle = player.boost > 0 ? '#ff8c1a' : '#ffffff';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(player.speed * 0.42)}`, 42, H - 46);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('km/h', 150, H - 46);
  if (player.driftCharge > 0.1) {
    ctx.fillStyle = '#27324a';
    roundRect(ctx, 42, H - 38, 180, 10, 5); ctx.fill();
    ctx.fillStyle = player.driftCharge > 0.45 ? '#ffd60a' : '#4cc9f0';
    roundRect(ctx, 42, H - 38, Math.min(180, player.driftCharge * 115), 10, 5); ctx.fill();
  }
  // Standings strip, left.
  ctx.fillStyle = 'rgba(16,22,38,.72)';
  roundRect(ctx, 22, 146, 196, 8 * 27 + 16, 14); ctx.fill();
  state.standings.forEach((kart, i) => {
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(44, 172 + i * 27, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd60a' : '#e8eefc';
    ctx.font = kart.isPlayer ? '900 19px system-ui, sans-serif' : '700 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${kart.name.replace('YOU · ', '')}`, 60, 179 + i * 27);
  });
  // Minimap, bottom right.
  const mx = W - 282, my = H - 252, scale = 0.135;
  ctx.fillStyle = 'rgba(16,22,38,.78)';
  roundRect(ctx, mx - 16, my - 16, 272, 240, 16); ctx.fill();
  ctx.save();
  ctx.translate(mx + 120, my + 104);
  ctx.scale(scale, scale);
  trackPath(ctx);
  ctx.strokeStyle = '#8fa5c9';
  ctx.lineWidth = 95;
  ctx.lineJoin = 'round';
  ctx.stroke();
  for (const kart of state.karts) {
    ctx.fillStyle = kart.color;
    ctx.strokeStyle = '#10182b';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, kart.isPlayer ? 52 : 40, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#9fb6dd';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERN LOOP', mx + 120, my + 216);
  // Banner.
  if (state.banner && state.bannerUntil > state.now) {
    ctx.font = '900 31px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(16,22,38,.85)';
    const w = Math.min(980, ctx.measureText(state.banner).width + 90);
    roundRect(ctx, (W - w) / 2, 150, w, 58, 16); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, W / 2, 189);
  }
}

function drawOverlays(ctx, state) {
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(10,14,28,.42)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd60a';
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.fillText('LANTERN DRIFT KART', W / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('8 karts · 3 laps · items, drift boost & a gravel shortcut', W / 2, 222);
    ctx.font = '700 27px system-ui, sans-serif';
    ctx.fillText('WASD / arrows drive · Shift drift · Space use item · mouse steers', W / 2, 592);
    ctx.fillStyle = '#ff5964';
    roundRect(ctx, W / 2 - 210, 618, 420, 62, 16); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 33px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS W TO RACE', W / 2, 660);
  }
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.count);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,14,28,.45)';
    ctx.beginPath(); ctx.arc(W / 2 + 330, 262, 96, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n <= 0 ? '#7bf1a8' : '#ffd60a';
    ctx.font = '900 124px system-ui, sans-serif';
    ctx.fillText(n <= 0 ? 'GO!' : String(n), W / 2 + 330, 308);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText('ON THE GRID — 8 KARTS, LAP 1/3', W / 2, 486);
  }
  if (state.phase === 'finished') {
    ctx.fillStyle = 'rgba(10,14,28,.55)';
    ctx.fillRect(0, 0, W, H);
    const player = state.karts[0];
    ctx.textAlign = 'center';
    ctx.fillStyle = player.place === 1 ? '#ffd60a' : '#ffffff';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText(player.place === 1 ? '🏆 YOU WIN!' : `FINISH — ${ordinal(player.place)}`, W / 2, 150);
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(`Crossed the finish line in ${clock(player.finishTime || state.raceTime)}`, W / 2, 202);
    ctx.fillStyle = 'rgba(16,22,38,.92)';
    roundRect(ctx, W / 2 - 300, 232, 600, 8 * 44 + 30, 20); ctx.fill();
    state.standings.forEach((kart, i) => {
      ctx.fillStyle = kart.color;
      ctx.beginPath(); ctx.arc(W / 2 - 238, 272 + i * 44, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = kart.isPlayer ? '#ffd60a' : '#e8eefc';
      ctx.font = kart.isPlayer ? '900 30px system-ui, sans-serif' : '700 28px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${ordinal(i + 1)}   ${kart.name}`, W / 2 - 206, 283 + i * 44);
      ctx.textAlign = 'right';
      ctx.fillText(kart.finished ? clock(kart.finishTime) : `lap ${Math.min(kart.lap, state.lapsTotal)}`, W / 2 + 258, 283 + i * 44);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('Press R to race again', W / 2, 660);
  }
}

export function render(ctx, state) {
  const player = state.karts[0];
  const zoom = state.phase === 'title' ? 0.62 : 0.86;
  const lookX = player.x + Math.cos(player.angle) * 90;
  const lookY = player.y + Math.sin(player.angle) * 90;
  const cam = state.phase === 'title'
    ? { x: pointAt(-26, 0).x, y: pointAt(-26, 0).y }
    : { x: lookX, y: lookY };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#6fa843';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, state.deco, state.now);
  drawDeco(ctx, cam, state.deco, state.now);
  drawTrack(ctx, state.now);
  drawPickups(ctx, state.world, state.now);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, state.now);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Dusk vignette.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(1, 'rgba(24,16,64,.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  drawHud(ctx, state);
  drawOverlays(ctx, state);
  void SAMPLES;
}
