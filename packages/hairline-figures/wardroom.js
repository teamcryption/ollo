/**
 * Hospital room: a two-wall ward bay with a raised bed, a drip stand, a
 * bedside locker, a visitor's chair and a curtain on a rail round the bed. The
 * pointer is the hand on the curtain: its leading edge runs along the rail to
 * it, the folds opening out as it goes. At rest the curtain is gathered near
 * the wall, its leading edge bright. The slider is how deep the folds are.
 *
 * The pattern: a continuous length (a spring); the hit is the rail's own
 * resting line, read along the screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 78;

/** The room's kit: boxes, drums, wall panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const shell = (to) => {
    box(to, -W - 4, -W - 4, W, W, -5, 0, 2);
    box(to, -W - 4, -W - 4, -W, W, 0, H, 0.8);
    box(to, -W, -W - 4, W, -W, 0, H, 0.8);
  };
  return { P, front, box, drum, onX, onY, line, bar, shell, at };
}
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

const S = 1.8, RX0 = -32, RX1 = 30, RY = 32, RZ = 70, HEM = 7, REST = 0.18, FOLDS = 11;
const SIDE = RY + W, LEN = SIDE + RX1 - RX0;
/** The rail: out from the back wall, round the corner, along the bed's foot. */
const rail = (s) => {
  const q = 8, c = Math.PI * q / 2, a = SIDE - q;
  if (s <= a) return [RX1, -W + s, 1, 0];
  if (s <= a + c) { const t = (s - a) / q; return [RX1 - q + q * Math.cos(t), RY - q + q * Math.sin(t), Math.cos(t), Math.sin(t)]; }
  return [RX1 - q - (s - a - c), RY, 0, 1];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const { P, box, drum, onX, onY, line, bar, shell } = kit(C, S);
  const g = mk("g", {}, svg);
  let depth = value;
  shell(g);
  // a wide window on the left wall, with its sill
  onX(g, -W, 0, 26, 44, 64, 1);
  for (const y of [14.7, 29.3]) line(g, [[-W, y, 27], [-W, y, 63]]);
  box(g, -W, -2, -W + 5, 46, 23, 26, 0.8);
  // the service panel over the bed, with its sockets and reading lamp
  onY(g, -W, -26, 42, 24, 52, 1.5);
  for (const x of [-18, -10, 10]) onY(g, -W, x, 45, x + 4, 49, 1, "nf lo");
  // the far leg of the rail, then locker and drip stand
  const railPts = [];
  for (let i = 0; i <= 60; i++) railPts.push(rail((i / 60) * (LEN - 4)).slice(0, 2));
  railPts.push([RX0, RY]);
  line(g, [[RX0, -W, RZ], [RX0, RY, RZ]], "nf");
  box(g, -52, -56, -34, -38, 0, 24);
  for (const z of [8, 16]) line(g, [[-50, -38, z], [-36, -38, z]]);
  drum(g, -46, -48, 2.6, 24, 32);
  box(g, -24, -30, -14, -20, 0, 2, 4);
  drum(g, -19, -25, 1, 2, 62);
  line(g, [[-25, -25, 62], [-13, -25, 62]], "nf sil");
  mk("path", { class: "sil", d: bar([[-25, -25, 57], [-25, -25, 48]], 3) }, g);
  // the bed: frame on wheels, mattress, raised back, pillow, turned-down blanket
  const bed = [-10, 20];
  for (const [x, y] of [[-7, -46], [17, -46], [-7, 16], [17, 16]]) drum(g, x, y, 2, 0, 6);
  box(g, bed[0] - 2, -W + 2, bed[1] + 2, -W + 5, 6, 38, 1);
  box(g, bed[0], -52, bed[1], 20, 8, 13, 2);
  box(g, bed[0] + 1, -28, bed[1] - 1, 18, 13, 19, 3);
  mk("path", { class: "sil", d: bar([[bed[0] + 3, -28, 16], [bed[1] - 3, -28, 16], [bed[0] + 3, -48, 31], [bed[1] - 3, -48, 31]], 3) }, g);
  mk("path", { class: "sil", d: bar([[0, -40, 31], [10, -40, 31], [0, -46, 36], [10, -46, 36]], 2.6) }, g);
  box(g, bed[0] - 1, -18, bed[1] + 1, 19, 11, 21, 3);
  line(g, [[bed[0], -12, 21], [bed[1], -12, 21], [bed[1] + 1, -12, 12]]);
  box(g, bed[0] - 2, 20, bed[1] + 2, 23, 6, 28, 1);
  line(g, [[bed[0] + 2, 23, 22], [bed[1] - 2, 23, 22]]);
  // the curtain and the rail it hangs from
  const cloth = mk("path", { class: "sil" }, g), folds = mk("path", { class: "nf lo" }, g), edge = mk("path", { class: "nf hi" }, g);
  line(g, railPts.map(([x, y]) => [x, y, RZ]), "nf sil");
  // the visitor's chair, outside the curtain
  for (const [x, y] of [[-52, 24], [-37, 24], [-52, 40], [-37, 40]]) drum(g, x, y, 1, 0, 14);
  box(g, -54, 22, -50, 42, 14, 34, 1.5);
  box(g, -52, 22, -35, 42, 14, 18, 2.5);

  const len = spring(REST);
  let last = "", over = null;
  function draw() {
    const key = len.x.toFixed(4) + depth;
    if (key === last) return;
    last = key;
    const L = len.x * (LEN - 6), amp = Math.min(2.4, 1.1 + 34 / L) * (0.5 + depth / 2), n = FOLDS * 12, top = [], foot = [], f = [];
    for (let i = 0; i <= n; i++) {
      const [x, y, nx, ny] = rail((i / n) * L), w = Math.sin((i / 12) * Math.PI * 2) * amp;
      top.push(P(x + nx * w * 0.5, y + ny * w * 0.5, RZ - 1));
      foot.push(P(x + nx * w, y + ny * w, HEM));
      if (i % 12 === 3 && i < n) f.push(open([P(x + nx * w * 0.5, y + ny * w * 0.5, RZ - 3), P(x + nx * w, y + ny * w, HEM)]));
    }
    cloth.setAttribute("d", poly(top.concat(foot.slice().reverse())));
    folds.setAttribute("d", f.join(""));
    edge.setAttribute("d", open([top[n], foot[n]]));
  }
  const B = register(stage, (dt) => { const m = stepS(len, dt); draw(); return m; });
  bag.add(B.unregister);
  const sx = Array.from({ length: 101 }, (_, i) => { const [x, y] = rail((i / 100) * (LEN - 6)); return P(x, y, 40)[0]; });
  function retarget() {
    len.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let k = 0;
      sx.forEach((x, i) => { if (Math.abs(x - p[0]) < Math.abs(sx[k] - p[0])) k = i; });
      over = clamp(k / 100, 0.16, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { depth = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wardroom",
  means: "A hospital room: the privacy curtain runs along its rail round the bed, as far as the pointer draws it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.5],
  tour: [[190, 200], [130, 170], [290, 130], null],
  mount,
});
