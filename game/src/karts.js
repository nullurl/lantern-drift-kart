// Kart roster and arcade physics. Velocity is kept separate from heading
// so drifting is real: grip pulls velocity toward the nose, handbrake
// loosens that pull and charges a drift boost.
import { pointAt, nearestProgress, ROAD_HALF, SAMPLES } from './track.js';

export const ROSTER = [
  { name: 'YOU · Pip', color: '#ffcf3f', trim: '#e4572e', skill: 1.0 },
  { name: 'Miso', color: '#ef476f', trim: '#8e1e46', skill: 0.965 },
  { name: 'Basil', color: '#43aa8b', trim: '#1d5c48', skill: 0.95 },
  { name: 'Noodle', color: '#4cc9f0', trim: '#22577a', skill: 0.94 },
  { name: 'Pepper', color: '#9b5de5', trim: '#4a2472', skill: 0.93 },
  { name: 'Suki', color: '#f15bb5', trim: '#7a1e57', skill: 0.92 },
  { name: 'Taro', color: '#90be6d', trim: '#43612c', skill: 0.91 },
  { name: 'Mochi', color: '#f8f4ec', trim: '#b08968', skill: 0.90 },
];

export function makeGrid() {
  return ROSTER.map((spec, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -38 : 38;
    const progress = -14 - row * 16;
    const spot = pointAt(progress, col);
    return {
      ...spec, index: i, isPlayer: i === 0,
      x: spot.x, y: spot.y, angle: spot.angle,
      vx: 0, vy: 0, speed: 0,
      progress, lap: 1, total: progress, finished: false, finishTime: 0,
      item: null, boost: 0, shield: 0, spin: 0, driftCharge: 0, drifting: false,
      offroad: false, roadDist: Math.abs(col), lane: col, wobble: i * 1.7, place: i + 1,
    };
  });
}

const TOP = 430;          // px/s on asphalt
const ACCEL = 330;
const BRAKE = 520;

export function driveKart(kart, input, dt, raceTime) {
  const onRoad = kart.roadDist <= ROAD_HALF;
  kart.offroad = !onRoad;
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.pow(0.12, dt);
    kart.vy *= Math.pow(0.12, dt);
  } else {
    const cap = (onRoad ? TOP : TOP * 0.42) * (kart.boost > 0 ? 1.45 : 1) * (kart.isPlayer ? 1 : kart.skill);
    const forward = Math.cos(kart.angle), side = Math.sin(kart.angle);
    const along = kart.vx * forward + kart.vy * side;
    if (input.throttle) {
      const push = ACCEL * (kart.boost > 0 ? 1.7 : 1) * dt;
      kart.vx += forward * push;
      kart.vy += side * push;
    }
    if (input.brake) {
      if (along > 12) { kart.vx -= forward * BRAKE * dt; kart.vy -= side * BRAKE * dt; }
      else { kart.vx -= forward * ACCEL * 0.55 * dt; kart.vy -= side * ACCEL * 0.55 * dt; }
    }
    // Steering bites harder at speed, and drifting turns sharper.
    const gripSpeed = Math.min(1, Math.abs(along) / 150);
    const turnRate = (input.drift ? 3.1 : 2.25) * gripSpeed * (along < 0 ? -1 : 1);
    kart.angle += input.steer * turnRate * dt;

    // Lateral grip: kill sideways velocity. Drift keeps some of it and
    // charges boost while the kart slides at an angle.
    const nx = Math.cos(kart.angle), ny = Math.sin(kart.angle);
    const fwd = kart.vx * nx + kart.vy * ny;
    const lat = -kart.vx * ny + kart.vy * nx;
    kart.drifting = Boolean(input.drift && Math.abs(lat) > 55 && fwd > 140);
    if (kart.drifting) kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
    else if (kart.driftCharge > 0.45) {
      kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.55);
      kart.driftCharge = 0;
    } else kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2);
    const keepLat = Math.pow(input.drift ? 0.42 : 0.0015, dt);
    const drag = Math.pow(onRoad ? 0.55 : 0.08, dt);
    let nf = fwd * drag, nl = lat * keepLat * drag;
    const total = Math.hypot(nf, nl);
    if (total > cap) { nf *= cap / total; nl *= cap / total; }
    kart.vx = nx * nf - ny * nl;
    kart.vy = ny * nf + nx * nl;
  }
  kart.boost = Math.max(0, kart.boost - dt);
  kart.shield = Math.max(0, kart.shield - dt);
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = Math.hypot(kart.vx, kart.vy);

  const near = nearestProgress(kart.x, kart.y, kart.progress);
  kart.roadDist = near.dist;
  // Unwrap progress across the start line and count laps.
  let delta = near.progress - kart.progress;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  kart.total += delta;
  kart.progress = near.progress;
  const newLap = Math.max(1, Math.floor(kart.total / SAMPLES) + 1);
  if (newLap !== kart.lap) { kart.lap = newLap; kart.lapFlash = raceTime; }
}

export function aiInput(kart, raceTime, playerTotal) {
  // Aim at a point ahead on the racing line, lane wandering slowly.
  // Mild rubber-banding keeps the pack honest but beatable.
  const look = 26 + kart.speed * 0.055;
  const lane = Math.sin(raceTime * 0.35 + kart.wobble) * 44;
  const target = pointAt(kart.progress + look, lane);
  let want = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const behind = playerTotal - kart.total;
  const catchUp = Math.max(-0.04, Math.min(0.075, behind / 9000));
  return {
    throttle: true,
    brake: Math.abs(diff) > 1.15 && kart.speed > 240,
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    drift: Math.abs(diff) > 0.62 && kart.speed > 260,
    pace: 1 + catchUp,
  };
}
