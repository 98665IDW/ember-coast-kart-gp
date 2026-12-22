// Kart physics, rival drivers, drift boost and race progress.
import { TRACK_WIDTH, TOTAL_LAPS, nearestTrackIndex, pointAt, shortcutDistance, SHORTCUT } from './track.js';

export const RACERS = [
  ['You', '#e63946', '#ffd166'], ['Mira', '#4361ee', '#caf0f8'], ['Bimo', '#2a9d8f', '#e9c46a'],
  ['Sari', '#9b5de5', '#f1fa8c'], ['Damar', '#f77f00', '#ffffff'], ['Laras', '#ef476f', '#ffe5ec'],
  ['Raka', '#118ab2', '#ffd166'], ['Nadia', '#06d6a0', '#073b4c']
];

export function makeKarts(points) {
  return RACERS.map(([name, color, trim], i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const start = pointAt(points, -row * 11, col ? 42 : -42);
    return {
      id: i, name, color, trim, isPlayer: i === 0,
      x: start.x, y: start.y, angle: start.angle, vx: 0, vy: 0, speed: 0,
      trackIndex: (points.length - row * 11) % points.length, progress: -row * 11,
      lap: 1, finished: false, finishTime: 0, place: i + 1,
      item: null, boost: 0, shield: 0, spin: 0, driftCharge: 0, drifting: false,
      skill: 0.9 + ((i * 37) % 13) / 100, lane: [-46,-18,18,46,-32,32,0,-8][i],
      itemTimer: 2 + i, wobble: i * 1.7
    };
  });
}

const wrapDelta = (a, b, n) => {
  let d = a - b;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
};

export function updateKart(kart, points, control, dt, raceTime) {
  const near = nearestTrackIndex(points, kart.x, kart.y, kart.trackIndex);
  const delta = wrapDelta(near.index, kart.trackIndex, points.length);
  if (Math.abs(delta) < 80) kart.progress += delta;
  kart.trackIndex = near.index;
  kart.lap = Math.max(1, Math.min(TOTAL_LAPS, Math.floor(kart.progress / points.length) + 1));
  if (!kart.finished && kart.progress >= points.length * TOTAL_LAPS) {
    kart.finished = true; kart.finishTime = raceTime;
  }
  const onRoad = near.distance < TRACK_WIDTH / 2 || shortcutDistance(kart.x, kart.y) < SHORTCUT.width / 2;
  kart.offRoad = !onRoad;

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.speed *= Math.pow(0.12, dt);
  } else {
    const maxSpeed = (kart.boost > 0 ? 560 : 405) * (onRoad ? 1 : 0.48);
    const accel = control.throttle > 0 ? 330 : control.throttle < 0 ? 260 : 0;
    kart.speed += control.throttle * accel * dt;
    kart.speed -= kart.speed * (onRoad ? 0.55 : 1.5) * dt;
    if (kart.boost > 0) kart.speed += 520 * dt;
    kart.speed = Math.max(-130, Math.min(maxSpeed, kart.speed));
    const grip = control.drift && Math.abs(kart.speed) > 190 && control.steer !== 0;
    kart.drifting = grip;
    if (grip) kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
    else if (kart.driftCharge > 0.55) { kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.35); kart.driftCharge = 0; }
    else kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2);
    const turn = control.steer * (grip ? 2.55 : 1.85) * Math.min(1, Math.abs(kart.speed) / 210);
    kart.angle += turn * dt * (kart.speed < 0 ? -1 : 1);
  }
  kart.boost = Math.max(0, kart.boost - dt);
  kart.shield = Math.max(0, kart.shield - dt);
  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
}

export function rivalControl(kart, points, karts, raceTime) {
  const player = karts[0];
  const behind = player.progress - kart.progress;
  const rubber = Math.max(-0.035, Math.min(0.055, behind / 9000));
  const look = 34 + Math.abs(kart.speed) / 11;
  const laneWave = Math.sin(raceTime * 0.45 + kart.wobble) * 18;
  const target = pointAt(points, kart.trackIndex + look, kart.lane + laneWave);
  let want = Math.atan2(target.y - kart.y, target.x - kart.x) - kart.angle;
  while (want > Math.PI) want -= Math.PI * 2;
  while (want < -Math.PI) want += Math.PI * 2;
  return {
    throttle: Math.abs(want) > 1.15 ? 0.35 : 1,
    steer: Math.max(-1, Math.min(1, want * 2.4)),
    drift: Math.abs(want) > 0.62 && kart.speed > 260,
    pace: kart.skill + rubber
  };
}

export function rankKarts(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.place = i + 1; });
  return sorted;
}
