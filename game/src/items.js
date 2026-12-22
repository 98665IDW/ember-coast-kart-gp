// Item boxes and the three comeback tools: starfruit boost, bubble shield, coconut drop.
import { pointAt } from './track.js';

export const ITEM_INFO = {
  boost: { label: 'STARFRUIT BOOST', icon: '★', color: '#ffb703' },
  shield: { label: 'BUBBLE SHIELD', icon: '●', color: '#4cc9f0' },
  coconut: { label: 'COCONUT DROP', icon: '⬤', color: '#8d6e63' }
};
const KINDS = Object.keys(ITEM_INFO);

export function makeItemBoxes(points) {
  const boxes = [];
  for (const at of [70, 205, 340, 475, 590]) {
    for (const lane of [-48, 0, 48]) {
      const p = pointAt(points, at, lane);
      boxes.push({ x: p.x, y: p.y, at, lane, active: true, timer: 0, phase: (at + lane) / 40 });
    }
  }
  return boxes;
}

export function updateItems(state, dt) {
  for (const box of state.boxes) {
    if (!box.active) { box.timer -= dt; if (box.timer <= 0) box.active = true; continue; }
    for (const kart of state.karts) {
      if (!kart.item && Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        // Trailing racers draw stronger help; the leader mostly gets defence.
        const roll = Math.random();
        kart.item = kart.place >= 6 && roll < 0.62 ? 'boost'
          : kart.place <= 2 && roll < 0.55 ? 'coconut'
          : KINDS[Math.floor(Math.random() * KINDS.length)];
        box.active = false; box.timer = 6;
        if (kart.isPlayer) state.sound.pickup();
        state.burst(box.x, box.y, '#ffe66d', 14);
        break;
      }
    }
  }
  for (const drop of state.drops) {
    drop.age += dt;
    for (const kart of state.karts) {
      if (kart.id === drop.owner || drop.age < 0.8) continue;
      if (Math.hypot(kart.x - drop.x, kart.y - drop.y) < 34) {
        drop.dead = true;
        if (kart.shield > 0) { kart.shield = 0; state.burst(kart.x, kart.y, '#4cc9f0', 18); }
        else { kart.spin = 1.15; kart.speed *= 0.25; if (kart.isPlayer) state.sound.spin(); state.burst(kart.x, kart.y, '#ffffff', 20); }
        break;
      }
    }
  }
  state.drops = state.drops.filter(d => !d.dead && d.age < 45);
}

export function useItem(state, kart) {
  if (!kart.item || kart.spin > 0) return false;
  const kind = kart.item;
  kart.item = null;
  if (kind === 'boost') { kart.boost = Math.max(kart.boost, 1.65); if (kart.isPlayer) state.sound.boost(); }
  if (kind === 'shield') kart.shield = 7;
  if (kind === 'coconut') {
    state.drops.push({
      owner: kart.id, age: 0, dead: false,
      x: kart.x - Math.cos(kart.angle) * 48, y: kart.y - Math.sin(kart.angle) * 48
    });
  }
  return true;
}
