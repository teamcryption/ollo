/**
 * Steering tiller: a child's cart, a tray body on four spoked wheels, with a
 * turning front axle and a long tiller ending in a T grip. The pointer is
 * where the cart should go: the tiller swings toward it on a spring and the
 * front axle, wheels and all, turns with it. At rest the tiller is left a
 * little to one side, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.4, AX = 28, HALF = 24, WR = 9, WW = 4, LEN = 46, MAX = 38, REST = -16;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
function tube(P, c, d, r0, r1, len, n = 24) {
  let u = [d[1], -d[0], 0], un = Math.hypot(...u);
  if (un < 1e-6) { u = [1, 0, 0]; un = 1; }
  u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const a = ring(0, r0), b = ring(len, r1);
  return { sil: poly(hull(a.concat(b))), a, b };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  const ext = [[-44, -28, 0], [-44, 28, 0], [AX + 14, -30, 0], [AX + 14, 30, 0], [-44, -22, 22], [16, 22, 22]];
  for (const a of [-MAX, MAX]) { const r = (a * Math.PI) / 180; ext.push([AX + LEN * Math.cos(r) + 8, LEN * Math.sin(r) + 8, 42], [AX + LEN * Math.cos(r) - 8, LEN * Math.sin(r) - 8, 42]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  function wheel(parent) {
    return { tyre: mk("path", { class: "sil" }, parent), face: mk("path", { class: "nf lo" }, parent), spokes: mk("path", { class: "nf lo" }, parent) };
  }
  function drawWheel(w, cx, cy, ax) {
    const d = [-Math.sin(ax), Math.cos(ax), 0], c = [cx - d[0] * WW / 2, cy - d[1] * WW / 2, WR];
    const t = tube(P, c, d, WR, WR, WW, 28);
    w.tyre.setAttribute("d", t.sil);
    const hub = [cx + d[0] * WW / 2, cy + d[1] * WW / 2, WR], inner = tube(P, hub, d, WR - 2.4, WR - 2.4, 0.01, 28);
    w.face.setAttribute("d", poly(inner.a));
    let sp = "";
    for (let k = 0; k < 5; k++) {
      const t2 = (k / 5) * Math.PI * 2 + 0.3, r = WR - 2.4;
      sp += seg(P(...hub), P(hub[0] - Math.sin(ax) * 0 + Math.cos(t2) * r * Math.cos(ax), hub[1] + Math.cos(t2) * r * Math.sin(ax), WR + Math.sin(t2) * r));
    }
    w.spokes.setAttribute("d", sp);
  }

  const farRear = wheel(g), farFront = wheel(g);
  drawWheel(farRear, -30, -HALF, 0);
  const [br, bi] = rings(-42, -20, 16, 20, 4, 2);
  put(solid(g), prism(P, front, br, bi, 12, 20));
  const [nr, ni] = rings(12, -5, AX + 2, 5, 3, 1.2);
  put(solid(g), prism(P, front, nr, ni, 11, 13.5));
  const beam = solid(g), nearRear = wheel(g);
  drawWheel(nearRear, -30, HALF, 0);
  const nearFront = wheel(g), tiller = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);
  const BEAM = rings(-2, -HALF + 2, 2, HALF - 2, 1.5, 0.6);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    put(beam, prism(P, front, turn(BEAM[0], r, AX, 0), turn(BEAM[1], r, AX, 0), WR - 1.5, WR + 1.5));
    drawWheel(farFront, AX + HALF * s, -HALF * c, r);
    drawWheel(nearFront, AX - HALF * s, HALF * c, r);
    const base = [AX + 3 * c, 3 * s, WR + 3], tip = [AX + LEN * c, LEN * s, 40];
    const dv = tip.map((x, j) => x - base[j]), dl = Math.hypot(...dv);
    tiller.setAttribute("d", tube(P, base, dv.map((x) => x / dl), 1.5, 1.5, dl, 16).sil);
    grip.setAttribute("d", tube(P, [tip[0] + 7 * s, tip[1] - 7 * c, tip[2]], [-s, c, 0], 1.9, 1.9, 14, 16).sil);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    tiller.classList.toggle("hi", true);
    grip.classList.toggle("hi", true);
    read.textContent = over === null ? "rest" : `${Math.round(over)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x - 10, y) > 100) { over = null; retarget(); return; }
      over = clamp((Math.atan2(y, x + 20) * 180) / Math.PI, -MAX, MAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "steeringtiller",
  means: "A cart's steering tiller: it swings toward the pointer and the front axle and wheels turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 200], [300, 260], [220, 270], null],
  mount,
});
