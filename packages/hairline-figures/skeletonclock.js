/**
 * Skeleton clock: an open Gothic-arch frame on an oval plinth, two fretted
 * plates with the wheels showing between them, an open chapter ring and one
 * hand. The hand turns on a spring to point at the pointer and the gear train
 * turns with it, each wheel by its own ratio. At rest the hand sits near ten.
 * The slider is how quickly the train follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * frame's own plane, which never moves.
 */
const {
  Cam, circ, facing, fit, fillet, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const NX = Math.cos(rad(30)), NY = Math.sin(rad(30)), Z0 = 9, HC = [0, 58], REST = rad(-58);
const OUT = [[-25, Z0], [25, Z0], [22, 52], [12, 74], [0, 83], [-12, 74], [-22, 52]];
const INN = [[-20, Z0 + 5], [20, Z0 + 5], [17.5, 51], [9, 68.5], [0, 75.5], [-9, 68.5], [-17.5, 51]];
const GEARS = [{ c: [0, 30], r: 11, n: 30 }, { c: [13.2, 41.1], r: 6.2, n: 17 }, { c: [-14.9, 23], r: 5.5, n: 15 }];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const W = (u, w, d) => [u * NY + d * NX, -u * NX + d * NY, w];
const oval = (a, b) => circ(1, 64).map((q) => {
  const nu = q.nu / a, nv = q.nv / b, l = Math.hypot(nu, nv), u = q.u * a, v = q.v * b;
  return { u: u * NY + v * NX, v: -u * NX + v * NY, nu: (nu * NY + nv * NX) / l, nv: (-nu * NX + nv * NY) / l };
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [W(-36, 0, 0), W(36, 0, 0), W(0, 0, -18), W(0, 0, 18), W(0, 84, 0)], 200, 166);
  const P = proj(C), front = facing(C);
  const F = (u, w, d) => P(...W(u, w, d));
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, oval(36, 17), oval(34.6, 15.6), 0, 4));
  put(solid(g), prism(P, front, oval(30, 13), oval(28.8, 11.8), 4, Z0));
  const cp = (c, r, d, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return F(c[0] + r * Math.sin(t), c[1] + r * Math.cos(t), d); });
  const frame = (d) => {
    const o = fillet(OUT, OUT.map(() => 3)), i = fillet(INN, INN.map(() => 2.5)).reverse();
    return poly(o.map(([u, w]) => F(u, w, d))) + poly(i.map(([u, w]) => F(u, w, d)));
  };
  mk("path", { class: "lo", d: frame(-3.5) }, g);
  // the wheels, between the plates: teeth outline, then rim and crossings
  const wheels = GEARS.map((gr) => ({ ...gr, body: mk("path", {}, g), x: mk("path", { class: "nf lo" }, g) }));
  mk("path", { class: "sil", d: frame(3.5) }, g);
  const ring = cp(HC, 14, 3.8).concat([]);
  mk("path", { d: poly(ring) + poly(cp(HC, 10.4, 3.8).reverse()) }, g);
  let ticks = "";
  for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); ticks += seg(F(HC[0] + 11.4 * s, HC[1] + 11.4 * c, 3.9), F(HC[0] + 13.2 * s, HC[1] + 13.2 * c, 3.9)); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const hand = mk("path", { class: "nf hi" }, g), boss = mk("circle", { class: "dot", r: 1.5 }, g);
  place(boss, F(HC[0], HC[1], 4.2));
  const O = F(HC[0], HC[1], 4.2), A = F(HC[0] + 1, HC[1], 4.2), Bv = F(HC[0], HC[1] + 1, 4.2);
  const ax = A[0] - O[0], ay = A[1] - O[1], bx = Bv[0] - O[0], by = Bv[1] - O[1], det = ax * by - ay * bx;

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(th.x - last) < 1e-4) return;
    last = th.x;
    const s = Math.sin(th.x), c = Math.cos(th.x);
    hand.setAttribute("d", seg(F(HC[0] - 3 * s, HC[1] - 3 * c, 4.2), F(HC[0] + 12.5 * s, HC[1] + 12.5 * c, 4.2)));
    const a0 = th.x / 4;
    wheels.forEach((wh, k) => {
      const ang = k === 0 ? a0 : -a0 * (GEARS[0].r / wh.r) + (k === 1 ? 0.1 : 0.15), st = (Math.PI * 2) / wh.n, pts = [];
      for (let j = 0; j < wh.n; j++) {
        const a = ang + j * st;
        for (const [o, r] of [[-0.32, wh.r - 1.4], [-0.16, wh.r], [0.16, wh.r], [0.32, wh.r - 1.4]]) pts.push(F(wh.c[0] + r * Math.sin(a + o * st), wh.c[1] + r * Math.cos(a + o * st), 0));
      }
      wh.body.setAttribute("d", poly(pts));
      let x = poly(cp(wh.c, wh.r - 2.6, 0, 32)) + poly(cp(wh.c, 1.4, 0, 12));
      for (let j = 0; j < 4; j++) { const a = ang + (j * Math.PI) / 2; x += seg(F(wh.c[0] + 1.4 * Math.sin(a), wh.c[1] + 1.4 * Math.cos(a), 0), F(wh.c[0] + (wh.r - 2.6) * Math.sin(a), wh.c[1] + (wh.r - 2.6) * Math.cos(a), 0)); }
      wh.x.setAttribute("d", x);
    });
  }
  const L = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(L.unregister);

  const rest = () => { th.t = th.t + wrap(REST - th.t); read.textContent = "rest"; L.wake(); };
  bag.add(pointer(stage, {
    move: (p) => {
      const x = p[0] - O[0], y = p[1] - O[1], u = (x * by - y * bx) / det, w = (ax * y - ay * x) / det, d = Math.hypot(u, w);
      if (d > 85 || d < 1) return rest();
      const aim = Math.atan2(u, w);
      th.t = th.t + wrap(aim - th.t);
      read.textContent = Math.round(((aim * 180) / Math.PI + 360) % 360) + "°";
      L.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "skeletonclock",
  means: "A skeleton clock: the hand turns to point at the pointer and the open gear train behind it turns along, each wheel by its ratio.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[203, 88], [270, 170], [104, 200], null],
  mount,
});
