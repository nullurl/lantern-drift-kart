// Pickups: lantern item boxes on the racing line, boost pads, and the
// three items they grant. Comeback weighting: karts further back draw
// stronger items, so a spin-out is a setback, not a sentence.
import { pointAt } from './track.js';

export const ITEMS = {
  rocket: { label: 'ROCKET BOOST', glyph: '▲', color: '#ff7b33' },
  shield: { label: 'LANTERN SHIELD', glyph: '◉', color: '#4cc9f0' },
  peel: { label: 'MELON PEEL', glyph: '◐', color: '#8ac926' },
  star: { label: 'COMET STAR', glyph: '★', color: '#ffd60a' },
};

export function makePickups() {
  const boxes = [];
  for (const at of [70, 76, 82, 250, 256, 262, 430, 436, 442, 610, 616, 622]) {
    const lane = ((at / 6) % 3 - 1) * 42;
    const p = pointAt(at, lane);
    boxes.push({ x: p.x, y: p.y, progress: at, active: true, respawn: 0, spinPhase: at });
  }
  const pads = [];
  for (const at of [128, 330, 520, 668]) {
    const p = pointAt(at, 0);
    pads.push({ x: p.x, y: p.y, angle: p.angle, progress: at });
  }
  return { boxes, pads, peels: [] };
}

export function drawItem(place, fieldSize, roll) {
  const backness = fieldSize <= 1 ? 0 : (place - 1) / (fieldSize - 1);
  if (backness > 0.65 && roll < 0.34) return 'star';
  if (roll < 0.38) return 'rocket';
  if (roll < 0.66) return 'shield';
  if (roll < 0.88) return 'peel';
  return 'rocket';
}

export function useItem(kart, world, announce) {
  if (!kart.item || kart.spin > 0) return false;
  const item = kart.item;
  kart.item = null;
  if (item === 'rocket') {
    kart.boost = Math.max(kart.boost, 1.7);
    announce(`${kart.name} fires a ROCKET BOOST`);
  } else if (item === 'star') {
    kart.boost = Math.max(kart.boost, 2.6);
    kart.shield = Math.max(kart.shield, 2.6);
    announce(`${kart.name} lights a COMET STAR`);
  } else if (item === 'shield') {
    kart.shield = Math.max(kart.shield, 6);
    announce(`${kart.name} raises a LANTERN SHIELD`);
  } else if (item === 'peel') {
    world.peels.push({
      x: kart.x - Math.cos(kart.angle) * 44,
      y: kart.y - Math.sin(kart.angle) * 44,
      owner: kart.index, age: 0,
    });
    announce(`${kart.name} drops a MELON PEEL`);
  }
  return true;
}

// Returns events the main loop turns into particles, sound and banners.
export function stepPickups(world, karts, dt, raceTime, roll) {
  const events = [];
  for (const box of world.boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
      continue;
    }
    for (const kart of karts) {
      if (kart.item || kart.finished) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        box.active = false;
        box.respawn = 7;
        kart.item = drawItem(kart.place, karts.length, roll());
        events.push({ kind: 'pickup', kart, x: box.x, y: box.y });
        break;
      }
    }
  }
  for (const pad of world.pads) {
    for (const kart of karts) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52 && kart.boost < 0.75) {
        kart.boost = 0.95;
        events.push({ kind: 'pad', kart, x: pad.x, y: pad.y });
      }
    }
  }
  world.peels = world.peels.filter((peel) => {
    peel.age += dt;
    if (peel.age > 26) return false;
    for (const kart of karts) {
      if (kart.index === peel.owner && peel.age < 1.2) continue;
      if (Math.hypot(kart.x - peel.x, kart.y - peel.y) < 34) {
        if (kart.shield > 0) {
          kart.shield = 0;
          events.push({ kind: 'shieldblock', kart, x: peel.x, y: peel.y });
        } else if (kart.spin <= 0) {
          kart.spin = 1.15;
          events.push({ kind: 'spin', kart, x: peel.x, y: peel.y });
        }
        return false;
      }
    }
    return true;
  });
  void raceTime;
  return events;
}
