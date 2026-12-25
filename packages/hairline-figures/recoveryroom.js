/**
 * Recovery bay: a two-wall cutaway with a bed along the side wall, its back
 * raised, a gas panel over its head, a patient monitor on a jointed arm from
 * the back wall, a drip stand, and a straight ceiling rail across the open
 * side of the bay with a pleated curtain on it. The pointer is the hand on
 * the curtain: its leading edge runs along the rail to the pointer, the pleats
 * opening out as it goes. At rest it is drawn a third of the way, its leading
 * edge bright. The slider is how deep the pleats are.
 *
 * The pattern: a continuous length (a spring); the hit is the rail's own
 * resting line, read along the screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 52, H = 74, S = 2.0, XC = 24, RZ = 70, HEM = 10, REST = 0.32;
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => put(solid(to), prism(P, front, at(circ(R, 32), x, y), R > 3 ? at(circ(R - 1, 32), x, y) : null, z0, z1));
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const g = mk("g", {}, svg);
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // the gas panel over the bed's head, with its outlets
  onX(g, -W, -26, 38, 14, 48, 2);
  for (const y of [-20, -12, 2, 9]) mk("path", { class: "nf lo", d: poly(circ(1.8, 16).map((q) => P(-W, y + q.u, 43 + q.v))) }, g);
  // the monitor on its jointed arm, its screen showing a pulse trace
  box(g, -24, -W, -18, -W + 2, 44, 54, 1);
  mk("path", { class: "sil", d: bar([[-21, -W + 1, 49], [-21, -W + 12, 49]], 1.3) + bar([[-21, -W + 12, 49], [-29, -W + 18, 49]], 1.3) }, g);
  box(g, -40, -W + 18, -18, -W + 22, 42, 58, 1.5);
  onY(g, -W + 22, -38, 44, -20, 56, 1, "nf lo");
  line(g, [[-37, -W + 22, 50], [-32, -W + 22, 50], [-30.5, -W + 22, 54.5], [-29, -W + 22, 46.5], [-27.5, -W + 22, 50], [-21, -W + 22, 50]], "nf");
  // the drip stand, at the bed's head
  box(g, -12, -W + 4, -4, -W + 12, 0, 2, 4);
  drum(g, -8, -W + 8, 0.9, 2, 64);
  line(g, [[-13, -W + 8, 64], [-3, -W + 8, 64]], "nf");
  mk("path", { class: "sil", d: bar([[-12, -W + 8, 59], [-12, -W + 8, 51]], 2.6) }, g);
  // the bed: along the side wall, back raised, rails, blanket
  const y0 = -14, y1 = 12;
  for (const [x, y] of [[-W + 4, y0 + 3], [0, y0 + 3], [-W + 4, y1 - 3], [0, y1 - 3]]) drum(g, x, y, 2, 0, 6);
  box(g, -W, y0 - 2, -W + 3, y1 + 2, 6, 34, 1);
  box(g, -W + 3, y0, 4, y1, 8, 14, 2);
  mk("path", { class: "sil", d: bar([[-W + 26, y0 + 3, 17], [-W + 26, y1 - 3, 17], [-W + 7, y0 + 3, 31], [-W + 7, y1 - 3, 31]], 3) }, g);
  mk("path", { class: "sil", d: bar([[-W + 8, y0 + 8, 32], [-W + 8, y1 - 8, 32], [-W + 12, y0 + 8, 28], [-W + 12, y1 - 8, 28]], 2.4) }, g);
  box(g, -W + 22, y0 - 1, 5, y1 + 1, 12, 20, 3);
  line(g, [[-W + 30, y1 + 1, 20], [-W + 30, y1 + 1, 13]]);
  box(g, 4, y0 - 2, 7, y1 + 2, 6, 24, 1);
  line(g, [[-W + 6, y1 + 1.5, 24], [-W + 22, y1 + 1.5, 24]], "nf");
  // the ceiling rail, then the curtain
  line(g, [[XC, -W, RZ], [XC, W, RZ]], "nf sil");
  const cloth = mk("path", { class: "sil" }, g), folds = mk("path", { class: "nf lo" }, g), edge = mk("path", { class: "nf hi" }, g);

  const len = spring(REST);
  let last = "", over = null;
  function draw() {
    const key = len.x.toFixed(4) + depth;
    if (key === last) return;
    last = key;
    const L = len.x * 2 * W, amp = Math.min(3, 1 + 30 / L) * (0.5 + depth / 2), n = 120, top = [], foot = [], f = [];
    for (let i = 0; i <= n; i++) {
      const y = -W + (i / n) * L, w = Math.sin((i / 12) * Math.PI * 2) * amp;
      top.push(P(XC + w * 0.5, y, RZ - 1));
      foot.push(P(XC + w, y, HEM));
      if (i % 12 === 3) f.push(open([P(XC + w * 0.5, y, RZ - 3), P(XC + w, y, HEM)]));
    }
    cloth.setAttribute("d", poly(top.concat(foot.slice().reverse())));
    folds.setAttribute("d", f.join(""));
    edge.setAttribute("d", open([top[n], foot[n]]));
  }
  const B = register(stage, (dt) => { const m = stepS(len, dt); draw(); return m; });
  bag.add(B.unregister);
  const a = P(XC, -W, 40), b = P(XC, W, 40), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  function retarget() {
    len.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 240) + "cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = ((sx - a[0]) * dx + (sy - a[1]) * dy) / L2, ex = a[0] + dx * t, ey = a[1] + dy * t;
      over = t < -0.1 || t > 1.1 || Math.hypot(sx - ex, sy - ey) > 75 ? null : clamp(t, 0.12, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { depth = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "recoveryroom",
  means: "A recovery bay with a monitor on a jointed arm: the curtain runs along its straight rail as far as the pointer draws it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.5],
  tour: [[250, 160], [206, 188], [150, 215], null],
  mount,
});
