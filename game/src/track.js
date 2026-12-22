// Ember Coast circuit: a closed spline, its road ribbon, shortcut and scenery anchors.
export const TRACK_WIDTH = 168;
export const TOTAL_LAPS = 3;

const CONTROL = [
  [0, -980], [520, -900], [900, -560], [820, -120], [1120, 240], [900, 650],
  [420, 760], [160, 500], [-240, 700], [-720, 620], [-980, 240], [-760, -180],
  [-1020, -620], [-560, -900]
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export function buildTrack() {
  const points = [];
  const per = 48;
  for (let i = 0; i < CONTROL.length; i++) {
    const p0 = CONTROL[(i + CONTROL.length - 1) % CONTROL.length];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % CONTROL.length];
    const p3 = CONTROL[(i + 2) % CONTROL.length];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      points.push({ x, y });
    }
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[(i + points.length - 2) % points.length];
    const b = points[(i + 2) % points.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    points[i].tx = dx / len; points[i].ty = dy / len;
    points[i].nx = -points[i].ty; points[i].ny = points[i].tx;
    points[i].angle = Math.atan2(points[i].ty, points[i].tx);
  }
  return points;
}

export function nearestTrackIndex(points, x, y, hint = 0) {
  let best = hint, bestD = Infinity;
  // Search a generous window around the last index: fast and cannot teleport across the loop.
  for (let o = -90; o <= 130; o++) {
    const i = (hint + o + points.length) % points.length;
    const dx = x - points[i].x, dy = y - points[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, distance: Math.sqrt(bestD) };
}

export function pointAt(points, index, lane = 0) {
  const n = points.length;
  const i = ((Math.round(index) % n) + n) % n;
  const p = points[i];
  return { x: p.x + p.nx * lane, y: p.y + p.ny * lane, angle: p.angle, point: p };
}

// A paved cut across the western hairpin. Risky: narrow, lined with cones, no item boxes.
export const SHORTCUT = { ax: -900, ay: -520, bx: -700, by: -90, width: 74 };
export function shortcutDistance(x, y) {
  const vx = SHORTCUT.bx - SHORTCUT.ax, vy = SHORTCUT.by - SHORTCUT.ay;
  const t = Math.max(0, Math.min(1, ((x - SHORTCUT.ax) * vx + (y - SHORTCUT.ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x - (SHORTCUT.ax + vx * t), y - (SHORTCUT.ay + vy * t));
}

export function seededTrees(points) {
  const trees = [];
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 260; i++) {
    const x = -1450 + rnd() * 2900, y = -1250 + rnd() * 2250;
    let near = Infinity;
    for (let j = 0; j < points.length; j += 8) near = Math.min(near, Math.hypot(x - points[j].x, y - points[j].y));
    if (near > 150 && shortcutDistance(x, y) > 105) trees.push({ x, y, r: 22 + rnd() * 30, tone: rnd() });
  }
  return trees;
}
