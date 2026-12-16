/**
 * Takoyaki pan: a cast plate of twelve round cups in three rows, a short
 * handle on its near side, a batter ball sitting in every cup. Each ball has
 * its seam, the line between the crisp shell and the wet batter. The pointer
 * is the pick: every ball turns over in its cup toward it, the nearest most,
 * the far ones barely. At rest the balls lie at mixed turns, one bright.
 * The slider is how far the balls turn.
 *
 * The pattern: a continuous aim (a spring per ball, two per tilt); the hit is
 * on the plate's top, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 4, ROWS = 3, PITCH = 20, R = 7.5, TOP = 6, CZ = 9, FAV = 6;
const REST = [[30, -20], [-25, 10], [10, 35], [40, 5], [-15, -30], [25, 25], [-40, 15], [5, -35], [35, -10], [-20, 30], [15, 15], [-30, -10]];
const W = (COLS - 1) * PITCH + 20, H = (ROWS - 1) * PITCH + 20, D = Math.PI / 180;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const n = Math.hypot(...v); return v.map((c) => c / n); };

function viewDir(P) {
  const o = P(0, 0, 0), e = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)];
  const v = cross(e.map((p) => p[0] - o[0]), e.map((p) => p[1] - o[1]));
  return unit(v[2] < 0 ? v.map((c) => -c) : v);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, H + 24, 0], [W, H, 0], [0, 0, CZ + R], [W, H, CZ + R]], 200, 168);
  const P = proj(C), front = facing(C), V = viewDir(P);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(0, 0, W, H, 6, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, TOP));
  const [hr, hi] = rings(W / 2 - 4, H, W / 2 + 4, H + 24, 3, 1);
  put(solid(g), prism(P, front, hr, hi, 2, 4.5));

  const balls = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = 10 + c * PITCH, y = 10 + r * PITCH, k = r * COLS + c;
    balls.push({ k, x, y, rest: REST[k].map((a) => a * D) });
  }
  balls.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const b of balls) mk("path", { class: "nf lo", d: poly(ringAt(P, disc(b.x, b.y, 8.6), TOP)) }, g);
  for (const b of balls) {
    const grp = mk("g", {}, g), cap = [];
    for (let i = 0; i <= 8; i++) {
      const z = TOP + 0.01 + (CZ + R - TOP) * (i / 8), rr = Math.sqrt(Math.max(0, R * R - (z - CZ) ** 2));
      cap.push(...ringAt(P, disc(b.x, b.y, rr, 28), z));
    }
    b.sil = mk("path", { class: "sil", d: poly(hull(cap)) }, grp);
    b.seam = mk("path", { class: "nf lo" }, grp);
    b.ax = spring(b.rest[0]); b.ay = spring(b.rest[1]); b.drawn = "";
  }

  function draw(b) {
    const ax = b.ax.x, ay = b.ay.x, key = ax.toFixed(4) + ay.toFixed(4);
    if (key === b.drawn) return;
    b.drawn = key;
    const th = Math.hypot(ax, ay), s = Math.sin(th);
    const n = th < 1e-6 ? [0, 0, 1] : [s * ax / th, s * ay / th, Math.cos(th)];
    const e1 = unit(Math.abs(n[2]) > 0.99 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), e2 = cross(n, e1);
    let d = "", pen = false;
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2, p = e1.map((c, j) => Math.cos(t) * c + Math.sin(t) * e2[j]);
      const z = CZ + R * p[2], ok = p[0] * V[0] + p[1] * V[1] + p[2] * V[2] > 0 && z > TOP + 0.4;
      if (ok) { const q = P(b.x + R * p[0], b.y + R * p[1], z); d += (pen ? "L" : "M") + q[0].toFixed(2) + "," + q[1].toFixed(2); }
      pen = ok;
    }
    b.seam.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of balls) { if (stepS(b.ax, dt)) m = true; if (stepS(b.ay, dt)) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const b of balls) {
      if (!over) { b.ax.t = b.rest[0]; b.ay.t = b.rest[1]; continue; }
      const dx = over[0] - b.x, dy = over[1] - b.y, d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; near = b; }
      const f = d < 6 ? 1 : Math.max(0.09, Math.exp(-(((d - 6) / 22) ** 2)));
      const th = Math.min(175, 160 * f * amt) * D, u = d < 1e-3 ? [1, 0] : [dx / d, dy / d];
      b.ax.t = th * u[0]; b.ay.t = th * u[1];
    }
    for (const b of balls) b.sil.classList.toggle("hi", over ? b === near : b.k === FAV);
    read.textContent = near ? Math.round(Math.hypot(near.ax.t, near.ay.t) / D) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      over = x < -14 || y < -14 || x > W + 14 || y > H + 14 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "takoyakipan",
  means: "A takoyaki pan of twelve cups: every batter ball turns over in its cup toward the pointer, the nearest most.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1.1],
  tour: [[241, 159], [196, 168], [158, 186], null],
  mount,
});
