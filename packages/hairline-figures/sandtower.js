/**
 * Sand tower: a locomotive sanding tower, a round hopper with a coned bottom
 * and a low roof, up on four braced legs, with a swinging spout hinged under
 * the hopper. The pointer's place across the tower is how far the spout is
 * let down: it swings from stowed, raised beside the hopper, down towards a
 * loco's sand box, and once low enough sand pours from its nozzle, more the
 * lower it goes. At rest the spout is stowed, bright.
 *
 * The pattern: a continuous swing (one spring); the hit is the tower's fixed
 * screen box, read by x, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, ringAt, rings, prism, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const disc = (r, n = 16) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
const rodOf = (P) => (a, b, r) => {
  const d = sub(b, a), n = unit(d), U = unit(Math.abs(n[2]) > 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), V = cross(n, U);
  const at = (q, k) => P(...a.map((x, i) => x + U[i] * q[0] + V[i] * q[1] + d[i] * k));
  return { sil: poly(hull(disc(r).map((q) => at(q, 0)).concat(disc(r).map((q) => at(q, 1))))), crease: "" };
};

const R = [Math.SQRT1_2, -Math.SQRT1_2, 0], Q = [R[0] * 7, R[1] * 7, 56], SL = 36, REST = 0.1;
const ang = (t) => ((55 - 105 * t) * Math.PI) / 180;
const flow = (t) => clamp((t - 0.45) / 0.55, 0, 1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const at = (h, z) => [R[0] * h, R[1] * h, z];
  const ext = [[-19, -19, 0], [19, 19, 0], [19, -19, 0], [-19, 19, 0], [0, 0, 99], at(-17, 92), at(29, 88), at(36, 32), at(32, 25), at(20, 0), at(43, 0)];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), rod = rodOf(P);
  const sx = ext.map((p) => P(...p)), bx0 = Math.min(...sx.map((q) => q[0])), bx1 = Math.max(...sx.map((q) => q[0]));
  const by0 = Math.min(...sx.map((q) => q[1])), by1 = Math.max(...sx.map((q) => q[1]));
  const g = mk("g", {}, svg);
  const leg = (sx_, sy) => {
    const [fr, fi] = rings(sx_ * 16 - 3, sy * 16 - 3, sx_ * 16 + 3, sy * 16 + 3, 1, 0.6);
    put(solid(g), prism(P, front, fr, fi, 0, 2));
    put(solid(g), rod([sx_ * 16, sy * 16, 2], [sx_ * 11, sy * 11, 68], 1.4));
  };
  leg(-1, -1); leg(1, -1); leg(-1, 1);
  const H = circ(17, 48), seam = run(H, front);
  put(solid(g), { sil: poly(hull(ringAt(P, circ(5, 24), 54).concat(ringAt(P, H, 68), ringAt(P, H, 92)))), crease: open(ringAt(P, seam, 68)) });
  put(solid(g), { sil: poly(hull(ringAt(P, circ(18, 48), 92).concat(ringAt(P, circ(3, 16), 99)))), crease: open(ringAt(P, run(circ(18, 48), front), 93)) });
  const legAt = (sx_, sy, z) => { const s = (z - 2) / 66; return P(sx_ * (16 - 5 * s), sy * (16 - 5 * s), z); };
  mk("path", { class: "nf lo", d: open([legAt(1, -1, 8), legAt(1, 1, 60)]) + open([legAt(1, 1, 8), legAt(1, -1, 60)]) + open([legAt(-1, 1, 8), legAt(1, 1, 60)]) + open([legAt(1, 1, 8), legAt(-1, 1, 60)]) }, g);
  leg(1, 1);
  put(solid(g), prism(P, front, circ(3.4, 16).map((q) => ({ ...q, u: q.u + Q[0], v: q.v + Q[1] })), null, Q[2] - 2, Q[2] + 3));
  const pile = solid(g), spout = solid(g), nozzle = solid(g), sand = mk("path", { class: "nf dash" }, g);
  spout.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const a = ang(t), d = [R[0] * Math.cos(a), R[1] * Math.cos(a), Math.sin(a)], p = (s) => Q.map((x, i) => x + d[i] * s);
    put(spout, rod(Q, p(SL - 5), 2));
    put(nozzle, rod(p(SL - 6), p(SL), 2.9));
    const tip = p(SL + 0.5), f = flow(t);
    const fall = (o) => open([P(tip[0] + o, tip[1] - o, tip[2]), P(tip[0] + o * 1.6, tip[1] - o * 1.6, 7 * f)]);
    sand.setAttribute("d", f > 0 ? fall(-1.1) + fall(0) + fall(1.1) : "");
    const heap = circ(Math.max(0.5, 12 * f), 24).map((q) => ({ ...q, u: q.u + tip[0], v: q.v + tip[1] }));
    put(pile, { sil: f > 0.03 ? poly(hull(ringAt(P, heap, 0).concat([P(tip[0], tip[1], 7 * f)]))) : "", crease: "" });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(120 * flow(t))} kg`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > bx0 - 20 && p[0] < bx1 + 20 && p[1] > by0 - 20 && p[1] < by1 + 20;
      aim(inside ? clamp((p[0] - bx0) / (bx1 - bx0), 0, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sandtower",
  means: "A locomotive sand tower: its spout swings down from the hopper as the pointer crosses it, and sand pours once it is low.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 150], [260, 110], [205, 170], null],
  mount,
});
