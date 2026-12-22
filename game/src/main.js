// Race orchestration: phases, countdown, collisions, particles and screenshot poses.
import { buildTrack, seededTrees, TOTAL_LAPS } from './track.js';
import { makeKarts, updateKart, rivalControl, rankKarts } from './karts.js';
import { makeItemBoxes, updateItems, useItem } from './items.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const params = new URLSearchParams(location.search);

const state = {
  points: buildTrack(), trees: [], karts: [], boxes: [], drops: [], particles: [],
  phase: 'menu', time: 0, raceTime: 0, countdown: 3.4, lastCount: 4,
  message: '', messageUntil: 0, sound: new SoundBank(), itemWasDown: false,
  burst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 45 + Math.random() * 150;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 5, color, life: .8 });
    }
  }
};
state.trees = seededTrees(state.points);

function resetRace(phase = 'countdown') {
  state.karts = makeKarts(state.points);
  state.boxes = makeItemBoxes(state.points);
  state.drops = []; state.particles = [];
  state.raceTime = 0; state.countdown = 3.4; state.lastCount = 4;
  state.phase = phase; state.message = '';
  rankKarts(state.karts);
}
function say(message, seconds = 2) {
  state.message = message; state.messageUntil = state.time + seconds;
}

function collideKarts() {
  for (let i = 0; i < state.karts.length; i++) for (let j = i + 1; j < state.karts.length; j++) {
    const a = state.karts[i], b = state.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 52) {
      const push = (52 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const trade = (a.speed - b.speed) * .18;
      a.speed -= trade; b.speed += trade;
    }
  }
}

function stepRace(dt) {
  state.raceTime += dt;
  const player = state.karts[0];
  const beforeLap = player.lap;
  updateKart(player, state.points, input, dt, state.raceTime);
  for (const kart of state.karts.slice(1)) {
    const control = rivalControl(kart, state.points, state.karts, state.raceTime);
    kart.speed = Math.min(kart.speed, 405 * control.pace + (kart.boost > 0 ? 150 : 0));
    updateKart(kart, state.points, control, dt, state.raceTime);
    kart.itemTimer -= dt;
    if (kart.item && kart.itemTimer <= 0) { useItem(state, kart); kart.itemTimer = 3 + Math.random() * 5; }
  }
  collideKarts();
  updateItems(state, dt);
  rankKarts(state.karts);
  if (player.lap > beforeLap && !player.finished) {
    say(player.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${player.lap}`, 2.2);
    state.sound.count(true);
  }
  if (player.finished && state.phase === 'racing') {
    state.phase = 'results';
    state.sound.finish();
  }
}

// Deterministic poses for the maker's own screenshots: real game state, rendered by this code.
function poseShot(kind) {
  resetRace(kind === 'grid' ? 'countdown' : 'racing');
  const pts = state.points, n = pts.length;
  if (kind === 'grid') { state.countdown = 2.4; return; }
  if (kind === 'race' || kind === 'items') {
    const base = kind === 'race' ? 150 : 330;
    state.raceTime = kind === 'race' ? 38.4 : 74.2;
    state.karts.forEach((kart, i) => {
      const p = pts[(base - i * 9 + n) % n];
      kart.x = p.x + p.nx * [-42, 38, -8, 48, -52, 12, -25, 28][i];
      kart.y = p.y + p.ny * [-42, 38, -8, 48, -52, 12, -25, 28][i];
      kart.angle = p.angle; kart.speed = 330 - i * 9;
      kart.trackIndex = (base - i * 9 + n) % n;
      kart.progress = n + base - i * 9; kart.lap = 2;
    });
    state.karts[0].item = kind === 'items' ? 'boost' : 'shield';
    state.karts[0].shield = kind === 'race' ? 5 : 0;
    state.karts[1].boost = 1.2;
    state.karts[3].item = 'coconut';
    if (kind === 'items') {
      const p = pts[base + 26];
      state.drops.push({ owner: 3, age: 2, dead: false, x: p.x - p.nx * 20, y: p.y - p.ny * 20 });
      say('ITEM BOXES AHEAD!', 99);
    } else say('LAP 2', 99);
    rankKarts(state.karts);
    return;
  }
  if (kind === 'finish') {
    state.phase = 'results'; state.raceTime = 126.4;
    state.karts.forEach((kart, i) => {
      kart.finished = i < 6; kart.finishTime = 121.8 + i * 2.3; kart.progress = n * TOTAL_LAPS - i * 20;
      const p = pts[(n - 30 - i * 12 + n) % n];
      kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
    });
    rankKarts(state.karts);
  }
}

resetRace('menu');
const shot = params.get('shot');
if (shot) poseShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  state.time += dt;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter(p => p.life > 0);

  if (!shot) {
    if (state.phase === 'menu' && (input.takeClick() || input.down('enter'))) {
      state.sound.wake(); resetRace('countdown');
    } else if (state.phase === 'countdown') {
      state.countdown -= dt;
      const count = Math.ceil(state.countdown);
      if (count !== state.lastCount && count >= 1) { state.lastCount = count; state.sound.count(false); }
      if (state.countdown <= 0) { state.phase = 'racing'; say('GO!', 1); state.sound.count(true); }
    } else if (state.phase === 'racing') {
      if (input.down('p')) state.phase = 'paused';
      else stepRace(dt);
      const itemDown = input.item;
      if (itemDown && !state.itemWasDown) useItem(state, state.karts[0]);
      state.itemWasDown = itemDown;
    } else if (state.phase === 'paused' && !input.down('p')) {
      state.phase = 'racing';
    } else if (state.phase === 'results' && (input.down('r') || input.takeClick())) {
      resetRace('countdown');
    }
    if (input.down('r') && state.phase === 'racing') resetRace('countdown');
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
