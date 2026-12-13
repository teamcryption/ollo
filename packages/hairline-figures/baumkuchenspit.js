/**
 * Baumkuchen spit: a long cake of batter on a spit, held on two posts over a
 * drip tray, in front of a tall heater with its glowing bars. The pointer
 * turns the spit: the further right across the oven, the more turns, on a
 * spring; the crank swings round, a seam turns on the cake, and every turn
 * lays on another layer, so the cake grows fatter. At rest a slim cake sits
 * on the spit, bright. The slider is the top speed in the read-out.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = 32, YA = 6, ZA = 30, XC = 24, R0 = 8, REST = 0.3, TMAX = 3;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.5);
  const pts = [[-36, -16, 0], [36, 24, 0], [36, -16, 0], [-36, 24, 0], [-30, -16, 54], [30, -10, 54], [44, YA + 10, ZA + 10], [44, YA - 10, ZA - 10]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ringX = (x, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, YA + r * Math.cos(t), ZA + r * Math.sin(t)); });
  const rod = (x0, x1, r = 1.3) => mk("path", { class: "sil", d: poly(hull(ringX(x0, r, 12).concat(ringX(x1, r, 12)))) }, g);

  box(-36, -16, 36, 24, 4, 1.8, 0, 3);
  // the heater, its bars on the face toward the spit
  box(-30, -16, 30, -10, 2.5, 1, 3, 54);
  const bars = [];
  for (let k = 0; k < 5; k++) { const z = 14 + k * 8; bars.push(seg(P(-25, -9.9, z), P(25, -9.9, z))); }
  mk("path", { class: "nf lo", d: bars.join("") }, g);
  rod(-36, -XS);
  box(-XS - 2, YA - 2, -XS + 2, YA + 2, 1.2, 0.5, 3, ZA + 3);
  rod(-XS + 2, XS - 2);
  const cake = solid(g), seam = mk("path", { class: "nf lo" }, g);
  cake.sil.classList.add("hi");
  box(XS - 2, YA - 2, XS + 2, YA + 2, 1.2, 0.5, 3, ZA + 3);
  rod(XS + 2, XS + 6);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN;
  const tube = (a, b, r) => {
    const ring = (c) => Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return P(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t) * 0.7, c[2] + r * Math.sin(t) * 0.7); });
    return poly(hull(ring(a).concat(ring(b))));
  };
  function draw(v) {
    const t = Math.round(v * 1000) / 1000;
    if (t === last) return;
    last = t;
    const r = R0 + Math.min(6, t * 1.9), a = 0.6 + t * Math.PI * 2;
    cake.sil.setAttribute("d", poly(hull(ringX(-XC, r, 40).concat(ringX(XC, r, 40)))));
    // the near end's rings of layers, and the near halves of the bands round the cake
    const ends = [], vis = (th) => V[1] * Math.cos(th) + V[2] * Math.sin(th) > 0;
    for (let rr = r - 1.6; rr > 2.5; rr -= 2.2) ends.push(open(ringX(XC, rr, 32).concat([ringX(XC, rr, 32)[0]])));
    for (let x = -XC + 8; x < XC; x += 8) {
      const q = [];
      for (let i = 0; i <= 32; i++) { const th = -0.886 + (i / 32) * Math.PI; q.push(P(x + 0.8 * Math.sin(th * 3 + a), YA + r * Math.cos(th), ZA + r * Math.sin(th))); }
      ends.push(open(q));
    }
    if (vis(a)) ends.push(seg(P(-XC + 1, YA + r * Math.cos(a), ZA + r * Math.sin(a)), P(XC - 1, YA + r * Math.cos(a), ZA + r * Math.sin(a))));
    cake.cr.setAttribute("d", ends.join(""));
    seam.setAttribute("d", "");
    const end = [XS + 6, YA + 9 * Math.cos(a), ZA + 9 * Math.sin(a)];
    arm.setAttribute("d", tube([XS + 6, YA, ZA], end, 1.3));
    knob.setAttribute("d", poly(hull([...Array(12)].flatMap((_, i) => { const th = (i / 12) * Math.PI * 2, c = 1.8 * Math.cos(th), s = 1.8 * Math.sin(th); return [P(end[0], end[1] + c, end[2] + s), P(end[0] + 7, end[1] + c, end[2] + s)]; }))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 10) / (X1 - X0 - 20), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * TMAX;
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 2) * 2 + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "baumkuchenspit",
  means: "Baumkuchen spit: the pointer turns the batter-coated spit before the heater, and with every turn its layers grow.",
  rules: [1, 3, 5, 8],
  range: [6, 12, 30],
  tour: [[120, 200], [214, 146], [274, 176], null],
  mount,
});
