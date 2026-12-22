// The Lantern Loop: a closed Catmull-Rom circuit sampled once at load.
// Progress is measured in samples (0..SAMPLES per lap), so lap counting,
// standings and AI steering all share one ruler.
export const SAMPLES = 720;
export const ROAD_HALF = 86;

const CONTROL = [
  [0, -560], [430, -540], [760, -380], [830, -60], [640, 210],
  [700, 500], [380, 660], [-40, 560], [-330, 700], [-700, 540],
  [-820, 190], [-620, -60], [-760, -390], [-420, -600],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const CENTER = [];
for (let i = 0; i < SAMPLES; i++) {
  const u = (i / SAMPLES) * CONTROL.length;
  const seg = Math.floor(u) % CONTROL.length;
  const t = u - Math.floor(u);
  const at = (k) => CONTROL[(seg + k + CONTROL.length) % CONTROL.length];
  CENTER.push(catmull(at(-1), at(0), at(1), at(2), t));
}
// Arc-length-ish spacing between neighbouring samples, for speed scaling.
export const STEP = (() => {
  let total = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = CENTER[i], b = CENTER[(i + 1) % SAMPLES];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total / SAMPLES;
})();

export function pointAt(progress, lateral = 0) {
  const wrapped = ((progress % SAMPLES) + SAMPLES) % SAMPLES;
  const i = Math.floor(wrapped);
  const f = wrapped - i;
  const a = CENTER[i], b = CENTER[(i + 1) % SAMPLES];
  const x = a[0] + (b[0] - a[0]) * f;
  const y = a[1] + (b[1] - a[1]) * f;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return { x: x + (-dy / len) * lateral, y: y + (dx / len) * lateral, angle: Math.atan2(dy, dx) };
}

// Nearest sample near a hint, so a kart can never teleport its progress
// across the infield to a nearer-looking part of the loop.
export function nearestProgress(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = (((Math.round(hint) + k) % SAMPLES) + SAMPLES) % SAMPLES;
    const dx = CENTER[i][0] - x, dy = CENTER[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = Math.round(hint) + k; }
  }
  return { progress: best, dist: Math.sqrt(bestD) };
}

// A shortcut: a gravel chord cutting the hairpin on the east side.
// Driving it is legal (it is painted as a dirt cut) but bumpy and slow
// unless you carry boost through it.
export const SHORTCUT = { from: 150, to: 215 };

// Deterministic decoration scatter (seeded LCG), kept off the asphalt.
export function decorations() {
  let seed = 20261223;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const trees = [], lanterns = [], flowers = [];
  for (let i = 0; i < 260; i++) {
    const x = -1050 + rnd() * 2100, y = -850 + rnd() * 1700;
    let clear = true;
    for (let s = 0; s < SAMPLES; s += 6) {
      if (Math.hypot(CENTER[s][0] - x, CENTER[s][1] - y) < ROAD_HALF + 46) { clear = false; break; }
    }
    if (clear) trees.push({ x, y, r: 22 + rnd() * 26, tone: rnd() });
  }
  for (let s = 0; s < SAMPLES; s += 36) {
    const side = (s / 36) % 2 === 0 ? 1 : -1;
    const p = pointAt(s, side * (ROAD_HALF + 26));
    lanterns.push({ x: p.x, y: p.y, hue: (s * 7) % 360 });
  }
  for (let i = 0; i < 420; i++) {
    flowers.push({ x: -1050 + rnd() * 2100, y: -850 + rnd() * 1700, hue: Math.floor(rnd() * 360) });
  }
  return { trees, lanterns, flowers };
}
