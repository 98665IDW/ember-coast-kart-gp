// All drawing: coast, circuit ribbon, karts, items, HUD, minimap and race screens.
import { TRACK_WIDTH, TOTAL_LAPS, SHORTCUT } from './track.js';
import { ITEM_INFO } from './items.js';

const TAU = Math.PI * 2;
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, value, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = 'rgba(8,35,43,.72)';
  ctx.strokeText(value, x, y); ctx.fillStyle = color; ctx.fillText(value, x, y);
}

function drawWorldBase(ctx, state, cam) {
  ctx.fillStyle = '#2a9d8f'; ctx.fillRect(0, 0, 1280, 720);
  // Sea sparkle on the west and south edges of the island.
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const x = ((i * 173) % 1500) - 120 - cam.x * 0.12;
    const y = ((i * 211) % 900) - 80 - cam.y * 0.12;
    ctx.beginPath(); ctx.arc(x, y, 18 + (i % 4) * 7, 0.15, 2.4); ctx.stroke();
  }
  ctx.save(); ctx.translate(640 - cam.x, 360 - cam.y);
  // Island sand, then grass.
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.ellipse(0, -60, 1420, 1120, -0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = '#79b657';
  ctx.beginPath(); ctx.ellipse(0, -60, 1330, 1035, -0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  for (let i = 0; i < 90; i++) {
    const x = -1250 + ((i * 337) % 2500), y = -1050 + ((i * 449) % 2000);
    ctx.beginPath(); ctx.ellipse(x, y, 55, 15, i, 0, TAU); ctx.fill();
  }
  drawShortcut(ctx);
  drawRoad(ctx, state.points);
  drawStartLine(ctx, state.points[0]);
  drawScenery(ctx, state);
  for (const drop of state.drops) drawCoconut(ctx, drop);
  for (const box of state.boxes) if (box.active) drawItemBox(ctx, box, state.time);
  const ordered = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of ordered) drawKart(ctx, kart, state.time);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function ribbon(ctx, points, width, style, dash = null) {
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
  ctx.lineWidth = width; ctx.strokeStyle = style; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
function drawRoad(ctx, points) {
  ribbon(ctx, points, TRACK_WIDTH + 34, '#e76f51');
  ribbon(ctx, points, TRACK_WIDTH + 18, '#f4f1de');
  ribbon(ctx, points, TRACK_WIDTH, '#3d405b');
  ribbon(ctx, points, TRACK_WIDTH - 18, '#454a68');
  ribbon(ctx, points, 5, 'rgba(255,209,102,.9)', [34, 30]);
  // Kerb ticks.
  for (let i = 0; i < points.length; i += 6) {
    const p = points[i];
    ctx.fillStyle = (i / 6) % 2 ? '#e63946' : '#ffffff';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x + p.nx * side * (TRACK_WIDTH / 2 + 7), p.y + p.ny * side * (TRACK_WIDTH / 2 + 7));
      ctx.rotate(p.angle); ctx.fillRect(-13, -6, 26, 12); ctx.restore();
    }
  }
}
function drawShortcut(ctx) {
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.width + 18; ctx.strokeStyle = '#d9a05b'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.width; ctx.strokeStyle = '#8d6e63'; ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  ctx.save(); ctx.translate(-800, -305); ctx.rotate(-0.42);
  ctx.font = '900 30px Verdana'; ctx.textAlign = 'center'; ctx.fillText('SHORTCUT →', 0, 0); ctx.restore();
}
function drawStartLine(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const sq = TRACK_WIDTH / 8;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
    ctx.fillRect(-sq * 1.5 + r * sq, -TRACK_WIDTH / 2 + c * sq, sq, sq);
  }
  ctx.restore();
  // Gantry over the line.
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  ctx.fillStyle = '#7f4f24'; ctx.fillRect(-8, -TRACK_WIDTH / 2 - 42, 16, 42); ctx.fillRect(-8, TRACK_WIDTH / 2, 16, 42);
  ctx.fillStyle = '#e63946'; roundRect(ctx, -30, -TRACK_WIDTH / 2 - 86, 60, 258, 12); ctx.fill();
  ctx.save(); ctx.rotate(Math.PI / 2); text(ctx, 'EMBER COAST GP', 0, 0, 24, '#fff', 'center', 900); ctx.restore();
  ctx.restore();
}
function drawScenery(ctx, state) {
  for (const tree of state.trees) {
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(tree.x + 8, tree.y + 12, tree.r, tree.r * .45, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7f4f24'; ctx.fillRect(tree.x - 4, tree.y, 8, 24);
    ctx.fillStyle = tree.tone > .5 ? '#2d6a4f' : '#40916c';
    for (const [dx, dy, r] of [[0,-18,1],[-18,2,.72],[18,2,.72],[0,8,.8]]) {
      ctx.beginPath(); ctx.arc(tree.x + dx, tree.y + dy, tree.r * r, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(tree.x - tree.r * .3, tree.y - tree.r * .75, tree.r * .34, 0, TAU); ctx.fill();
  }
  // Festival tents and flags near the start.
  const tents = [[250,-1120,'#ef476f'],[430,-1080,'#ffd166'],[-420,-1110,'#4cc9f0'],[1180,80,'#06d6a0']];
  for (const [x,y,color] of tents) {
    ctx.fillStyle = '#fff8e7'; ctx.fillRect(x - 58, y, 116, 62);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x - 72, y + 4); ctx.lineTo(x, y - 62); ctx.lineTo(x + 72, y + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.lineTo(x, y - 98); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(x, y - 98); ctx.lineTo(x + 42, y - 86); ctx.lineTo(x, y - 74); ctx.closePath(); ctx.fill();
  }
}
function drawItemBox(ctx, box, time) {
  const bob = Math.sin(time * 4 + box.phase) * 5;
  ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(time * 2 + box.phase) * .16);
  ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 22;
  const grad = ctx.createLinearGradient(-24, -24, 24, 24);
  grad.addColorStop(0, '#ff70a6'); grad.addColorStop(.5, '#ffd670'); grad.addColorStop(1, '#70d6ff');
  ctx.fillStyle = grad; roundRect(ctx, -25, -25, 50, 50, 10); ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, '?', 0, 2, 36, '#fff', 'center', 900);
  ctx.restore();
}
function drawCoconut(ctx, drop) {
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(drop.x + 4, drop.y + 8, 18, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6f4e37'; ctx.beginPath(); ctx.arc(drop.x, drop.y, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3e2723';
  for (const [dx,dy] of [[-6,-4],[6,-4],[0,5]]) { ctx.beginPath(); ctx.arc(drop.x+dx, drop.y+dy, 3, 0, TAU); ctx.fill(); }
}
function drawKart(ctx, kart, time) {
  ctx.save(); ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(5, 12, 34, 20, kart.angle, 0, TAU); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flame = 34 + Math.sin(time * 38 + kart.id) * 10;
    const grad = ctx.createLinearGradient(-28, 0, -28 - flame, 0);
    grad.addColorStop(0, '#fff3b0'); grad.addColorStop(.45, '#ff8500'); grad.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-27, -13); ctx.lineTo(-30 - flame, 0); ctx.lineTo(-27, 13); ctx.closePath(); ctx.fill();
  }
  // Wheels.
  ctx.fillStyle = '#151515';
  for (const [x,y] of [[20,-24],[20,17],[-24,-26],[-24,19]]) { roundRect(ctx, x, y, 18, 10, 4); ctx.fill(); }
  // Body, nose, seat and spoiler: each racer a distinct colour.
  ctx.fillStyle = kart.color; roundRect(ctx, -30, -21, 62, 42, 15); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
  ctx.fillStyle = kart.trim; roundRect(ctx, 12, -15, 24, 30, 10); ctx.fill();
  ctx.fillStyle = kart.color; roundRect(ctx, -38, -27, 13, 54, 5); ctx.fill();
  ctx.fillStyle = '#22223b'; roundRect(ctx, -17, -14, 28, 28, 9); ctx.fill();
  // Driver: suit, arms, helmet with visor.
  ctx.strokeStyle = kart.trim; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2,-10); ctx.lineTo(14,-13); ctx.moveTo(-2,10); ctx.lineTo(14,13); ctx.stroke();
  ctx.fillStyle = kart.trim; ctx.beginPath(); ctx.arc(-4, 0, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(-4, 0, 13, Math.PI * .55, Math.PI * 1.45); ctx.fill();
  ctx.fillStyle = '#caf0f8'; roundRect(ctx, 2, -9, 10, 18, 5); ctx.fill();
  ctx.restore();
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(76,201,240,.9)'; ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(76,201,240,.18)';
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 48 + Math.sin(time * 6) * 3, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (kart.spin > 0) text(ctx, '✦ ✦ ✦', kart.x, kart.y - 48, 22, '#ffe66d', 'center', 900);
  text(ctx, kart.name, kart.x, kart.y - 42, kart.isPlayer ? 19 : 15, kart.isPlayer ? '#ffe66d' : '#fff', 'center', 900);
}

function drawHud(ctx, state) {
  const player = state.karts[0];
  ctx.fillStyle = 'rgba(8,35,43,.78)'; roundRect(ctx, 22, 20, 330, 104, 18); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `LAP ${player.lap}/${TOTAL_LAPS}`, 44, 52, 34, '#fff');
  text(ctx, `POS ${player.place}/8`, 44, 94, 27, '#ffe66d');
  text(ctx, formatTime(state.raceTime), 330, 54, 25, '#caf0f8', 'right');
  text(ctx, `${Math.abs(Math.round(player.speed * .36))} km/h`, 330, 94, 21, '#fff', 'right');
  // Item slot.
  ctx.fillStyle = 'rgba(8,35,43,.82)'; roundRect(ctx, 1050, 20, 208, 104, 18); ctx.fill();
  ctx.strokeStyle = player.item ? ITEM_INFO[player.item].color : '#ffffff88'; ctx.lineWidth = 4; ctx.stroke();
  if (player.item) {
    text(ctx, ITEM_INFO[player.item].icon, 1088, 62, 42, ITEM_INFO[player.item].color, 'center', 900);
    text(ctx, ITEM_INFO[player.item].label, 1178, 50, 15, '#fff', 'center', 900);
    text(ctx, 'SPACE', 1178, 88, 18, '#ffe66d', 'center', 900);
  } else {
    text(ctx, '?', 1092, 62, 44, '#ffffff99', 'center', 900);
    text(ctx, 'ITEM BOX', 1168, 62, 17, '#ffffffcc', 'center', 900);
  }
  if (player.driftCharge > .15) {
    ctx.fillStyle = 'rgba(8,35,43,.75)'; roundRect(ctx, 470, 648, 340, 38, 19); ctx.fill();
    ctx.fillStyle = player.driftCharge > .55 ? '#ff8500' : '#4cc9f0';
    roundRect(ctx, 480, 658, 320 * Math.min(1, player.driftCharge / 1.1), 18, 9); ctx.fill();
    text(ctx, player.driftCharge > .55 ? 'RELEASE FOR BOOST!' : 'DRIFT…', 640, 667, 17, '#fff', 'center', 900);
  }
  drawMinimap(ctx, state);
  if (state.message && state.time < state.messageUntil) {
    text(ctx, state.message, 640, 150, 42, '#ffe66d', 'center', 900);
  }
}
function drawMinimap(ctx, state) {
  ctx.fillStyle = 'rgba(8,35,43,.72)'; roundRect(ctx, 1038, 468, 220, 220, 20); ctx.fill();
  ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 2; ctx.stroke();
  const map = p => [1148 + p.x * .082, 578 + p.y * .082];
  ctx.beginPath();
  state.points.forEach((p, i) => { const [x,y] = map(p); i ? ctx.lineTo(x,y) : ctx.moveTo(x,y); });
  ctx.closePath(); ctx.lineWidth = 13; ctx.strokeStyle = '#f4f1de'; ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = '#3d405b'; ctx.stroke();
  for (const kart of state.karts) {
    const [x,y] = map(kart);
    ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(x, y, kart.isPlayer ? 8 : 6, 0, TAU); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  text(ctx, 'EMBER COAST', 1148, 492, 15, '#ffe66d', 'center', 900);
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function drawMenu(ctx, state) {
  drawWorldBase(ctx, state, { x: state.karts[0].x - 120, y: state.karts[0].y + 80 });
  ctx.fillStyle = 'rgba(8,35,43,.48)'; ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'EMBER COAST', 640, 150, 82, '#ffe66d', 'center', 900);
  text(ctx, 'KART GP', 640, 232, 82, '#ffffff', 'center', 900);
  text(ctx, '8 racers · 3 laps · item boxes · one sneaky shortcut', 640, 310, 28, '#caf0f8', 'center', 800);
  ctx.fillStyle = '#e63946'; roundRect(ctx, 440, 380, 400, 82, 22); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'CLICK OR PRESS ENTER', 640, 422, 30, '#fff', 'center', 900);
  text(ctx, 'WASD drive · Shift drift · Space item', 640, 530, 26, '#fff', 'center', 800);
  text(ctx, 'Grab starfruit, bubble shields and coconuts. Finish first!', 640, 580, 23, '#ffe5ec', 'center', 700);
}
function drawResults(ctx, state) {
  drawWorldBase(ctx, state, { x: state.karts[0].x, y: state.karts[0].y });
  ctx.fillStyle = 'rgba(8,35,43,.66)'; ctx.fillRect(0, 0, 1280, 720);
  const player = state.karts[0];
  text(ctx, player.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(player.place)}`, 640, 92, 64, '#ffe66d', 'center', 900);
  text(ctx, `Your time ${formatTime(player.finishTime || state.raceTime)}`, 640, 152, 28, '#fff', 'center', 800);
  const sorted = [...state.karts].sort((a,b) => a.place - b.place);
  sorted.forEach((kart, i) => {
    const y = 205 + i * 52;
    ctx.fillStyle = i === 0 ? 'rgba(255,183,3,.92)' : 'rgba(255,255,255,.90)';
    roundRect(ctx, 390, y - 22, 500, 44, 14); ctx.fill();
    ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(435, y, 15, 0, TAU); ctx.fill();
    text(ctx, `${i + 1}. ${kart.name}`, 465, y, 25, '#17323b', 'left', 900);
    text(ctx, kart.finished ? formatTime(kart.finishTime) : 'racing…', 865, y, 22, '#17323b', 'right', 800);
  });
  text(ctx, 'Press R or click to race again', 640, 662, 26, '#fff', 'center', 900);
}
function ordinal(n) { return n + (['th','st','nd','rd'][n] || 'th'); }

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, 1280, 720);
  if (state.phase === 'menu') { drawMenu(ctx, state); return; }
  if (state.phase === 'results') { drawResults(ctx, state); return; }
  const player = state.karts[0];
  const cam = {
    x: player.x + Math.cos(player.angle) * Math.min(150, player.speed * .28),
    y: player.y + Math.sin(player.angle) * Math.min(110, player.speed * .2)
  };
  drawWorldBase(ctx, state, cam);
  drawHud(ctx, state);
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    text(ctx, state.countdown > 0.25 ? String(Math.min(3, n)) : 'GO!', 640, 215, 120, '#ffe66d', 'center', 900);
    text(ctx, 'ON THE GRID — GET READY!', 640, 625, 34, '#fff', 'center', 900);
  }
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(8,35,43,.6)'; ctx.fillRect(0,0,1280,720);
    text(ctx, 'PAUSED', 640, 330, 72, '#fff', 'center', 900);
    text(ctx, 'Press P to continue', 640, 410, 28, '#ffe66d', 'center', 800);
  }
}
