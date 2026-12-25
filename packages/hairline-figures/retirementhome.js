/**
 * Retirement home: a low U-shaped home under one hipped roof, its wings
 * folded round a garden with a tree in a round bed and benches, a ramp with
 * handrails up to the near door, and a long glazed sunroom on the inner side.
 * The pointer draws the blinds back, walls and roof, the nearest farthest, and shows the
 * armchairs behind them. At rest the blinds hang uneven, most of the way down,
 * one bright. The slider is how high they go.
 *
 * The pattern: a falloff over a field, one spring per blind; the hit is the
 * pointer's distance on screen to each window's fixed middle.
 */
const {
  Cam, circ, facing, fillet, fit, lerp, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZW = 17, ZR = 25, SX = 48, S0 = 30, SY = 78, G0 = 1.6, G1 = 15.4, FAV = 6;
const REST = [0.3, 0.12, 0.3, 0.2, 0.08, 0.26, 0.14, 0.24, 0.1, 0.1, 0.2, 0.06, 0.12, 0.24, 0.08, 0.22, 0.1, 0.3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-7, -7, 0], [121, -7, 0], [121, 94, -4], [-7, 94, -4], [13, 13, ZR]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // a slope of the roof, from two or three eave corners and its ridge, with courses along it
  const slope = (eave, ridge) => {
    face(g, [...eave.map(([x, y]) => [x, y, ZW]), ...ridge.map(([x, y]) => [x, y, ZR])], "", 0.4);
    const [a, b] = eave, d = ridge[0], c = ridge[ridge.length - 1], at = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(ZW, ZR, t)];
    lines(g, [0.25, 0.5, 0.75].map((t) => [at(a, c, t), at(b, d, t)]));
  };
  const fascia = (a, b) => face(g, [[...a, ZW - 2], [...b, ZW - 2], [...b, ZW], [...a, ZW]], "sil", 0.4);
  const blinds = [];
  // a window from a to b in plan, z0 to z1, and the blind hung in it: q(along, up) is a point of the pane
  const pane = (a, b, z0, z1, n) => hang((t, u) => P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(z0, z1, u)), n);
  const hang = (q, n) => {
    const par = mk("g", {}, g);
    const o = { k: blinds.length, q, n, at: q(0.5, 0.5), sil: mk("path", { class: "" }, par), sl: mk("path", { class: "nf lo" }, par), rim: mk("path", { class: "nf lo", d: poly([q(0.09, 0.07), q(0.91, 0.07), q(0.91, 0.86), q(0.09, 0.86)]) }, par), sp: spring(REST[blinds.length]), last: NaN };
    blinds.push(o);
  };
  const window_ = (a, b, z0, z1, n) => { face(g, [[...a, z0 - 1], [...b, z0 - 1], [...b, z1 + 1], [...a, z1 + 1]], "", 0.5); pane(a, b, z0, z1, n); };

  box(g, -7, -7, 121, 94, -4, 0, 8, 1.8);
  // the back and left wings, then the roof over them
  face(g, [[26, 26, 0], [86, 26, 0], [86, 26, ZW], [26, 26, ZW]]);
  face(g, [[26, 26, 0], [26, 82, 0], [26, 82, ZW], [26, 26, ZW]]);
  face(g, [[0, 82, 0], [26, 82, 0], [26, 82, ZW], [0, 82, ZW]]);
  for (const x of [53, 64]) face(g, [[x, 26, 4], [x + 7, 26, 4], [x + 7, 26, 12], [x, 26, 12]], "", 0.5);
  window_([5, 82.2], [21, 82.2], 4, 12.6, 5);
  slope([[-2, -2], [114, -2]], [[99, 13], [13, 13]]);
  slope([[-2, -2], [-2, 84]], [[13, 69], [13, 13]]);
  slope([[28, 28], [84, 28]], [[99, 13], [13, 13]]);
  fascia([28, 28], [84, 28]);
  slope([[28, 28], [28, 84]], [[13, 69], [13, 13]]);
  slope([[-2, 84], [28, 84]], [[13, 69]]);
  fascia([28, 28], [28, 84]);
  fascia([-2, 84], [28, 84]);

  // the sunroom: armchairs and a plant behind the glass
  face(g, [[26, S0, 0], [SX, S0, 0], [SX, SY, 0], [26, SY, 0]]);
  face(g, [[26, S0, 0], [26, SY, 0], [26, SY, G1 + 2.6], [26, S0, G1 + 2.6]], "");
  for (const y of [34, 48, 62]) {
    box(g, 32, y, 35, y + 10, 0, 10.5, 1.4, 0.8);
    box(g, 34, y, 43, y + 2.4, 0, 6.4, 1, 0.7);
    box(g, 35, y + 2.2, 43, y + 7.8, 0, 4.2, 1, 0.8);
    box(g, 34, y + 7.6, 43, y + 10, 0, 6.4, 1, 0.7);
  }
  for (let k = 0; k < 6; k++) pane([SX, S0 + k * 8 + 0.4], [SX, S0 + k * 8 + 7.6], G0, G1, 7);
  for (let k = 0; k < 2; k++) pane([26.6 + k * 10.7, SY], [37 + k * 10.7, SY], G0, G1, 7);
  lines(g, [...Array.from({ length: 7 }, (_, k) => [[SX, S0 + k * 8, 0], [SX, S0 + k * 8, G1 + 1]]), [[37, SY, 0], [37, SY, G1 + 1]], [[26, SY, 0], [26, SY, G1 + 1]], [[SX, S0, G0], [SX, SY, G0]], [[26, SY, G0], [SX, SY, G0]], [[SX, S0, 0], [SX, SY, 0]], [[26, SY, 0], [SX, SY, 0]]], "nf");
  // its glass roof, with blinds that draw back to the wing
  const zt = G1 + 2.6;
  for (let k = 0; k < 6; k++) hang((t, u) => P(lerp(SX, 26.6, u), S0 + k * 8 + lerp(0.4, 7.6, t), zt), 7);
  lines(g, Array.from({ length: 7 }, (_, k) => [[26, S0 + k * 8, zt], [SX, S0 + k * 8, zt]]), "nf");
  face(g, [[SX + 0.6, S0, G1 + 0.4], [SX + 0.6, SY + 0.6, G1 + 0.4], [SX + 0.6, SY + 0.6, zt], [SX + 0.6, S0, zt]], "sil", 0.4);
  face(g, [[26, SY + 0.6, G1 + 0.4], [SX + 0.6, SY + 0.6, G1 + 0.4], [SX + 0.6, SY + 0.6, zt], [26, SY + 0.6, zt]], "sil", 0.4);

  // the garden: benches, and a round bed with a tree
  const bench = (x, y) => {
    lines(g, [[[x + 2, y + 5, 4], [x + 2, y + 5, 0]], [[x + 16, y + 5, 4], [x + 16, y + 5, 0]], [[x + 16, y + 1, 4], [x + 16, y + 1, 0]]], "nf");
    box(g, x, y, x + 18, y + 1.2, 4, 10, 0.5, 0.5);
    box(g, x, y, x + 18, y + 6, 3.6, 5, 0.7, 0.8);
  };
  bench(54, 40);
  const tx = 79, ty = 69;
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(tx, ty, 14), 0)) }, g);
  put(solid(g), prism(P, front, disc(tx, ty, 10), disc(tx, ty, 8.4), 0, 4));
  lines(g, [[[tx - 0.8, ty + 0.8, 4], [tx - 0.8, ty + 0.8, 16]], [[tx + 0.8, ty - 0.8, 4], [tx + 0.8, ty - 0.8, 16]]], "nf");
  const [cx, cy] = P(tx, ty, 22), leaf = [];
  for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, r = 16.5 + 1.6 * Math.abs(Math.sin(a * 4)); leaf.push([cx + r * Math.cos(a), cy + r * 0.96 * Math.sin(a)]); }
  mk("path", { class: "sil", d: poly(leaf) }, g);
  mk("path", { class: "nf lo", d: open(Array.from({ length: 14 }, (_, i) => [cx + 11 * Math.cos(0.1 + i * 0.1), cy + 11 * Math.sin(0.1 + i * 0.1)])) }, g);
  bench(64, 85);

  // the near wing: its end door, its three outer windows, its hipped roof
  face(g, [[86, 48, 0], [112, 48, 0], [112, 48, ZW], [86, 48, ZW]]);
  face(g, [[112, 0, 0], [112, 48, 0], [112, 48, ZW], [112, 0, ZW]]);
  face(g, [[99, 48, 2.6], [109, 48, 2.6], [109, 48, 14], [99, 48, 14]], "", 0.5);
  lines(g, [[[104, 48, 2.6], [104, 48, 14]], [[105.4, 48, 7], [105.4, 48, 9]]]);
  for (const y of [4, 19, 34]) window_([112.2, y + 10.5], [112.2, y], 4, 12.6, 5);
  slope([[84, 28], [84, 50]], [[99, 35], [99, 13]]);
  slope([[114, -2], [114, 50]], [[99, 35], [99, 13]]);
  slope([[84, 50], [114, 50]], [[99, 35]]);
  fascia([84, 50], [114, 50]);
  fascia([114, -2], [114, 50]);
  // the landing and the ramp down from it, with a rail on each side
  box(g, 97, 48, 111, 57, 0, 2.6, 0.5, 0.6);
  const rail = (x) => lines(g, [[[x, 50, 9.6], [x, 57, 9.6]], [[x, 57, 9.6], [x, 85, 7]], ...[50, 57, 66, 75.5, 85].map((y) => { const z = y < 57 ? 2.6 : 2.6 * (85 - y) / 28; return [[x, y, z], [x, y, z + 7]]; })], "nf");
  rail(97.6);
  face(g, [[97, 57, 2.6], [111, 57, 2.6], [111, 86, 0], [97, 86, 0]], "sil", 0.6);
  face(g, [[111, 57, 0], [111, 57, 2.6], [111, 86, 0]], "", 0.3);
  rail(110.4);

  function draw(o) {
    const z = o.sp.x * 0.9, s = 1 / (o.n + 1);
    o.sil.setAttribute("d", poly([o.q(0, z), o.q(1, z), o.q(1, 1), o.q(0, 1)]));
    let d = "";
    for (let h = z + s * 0.8; h < 0.96; h += s) d += seg(o.q(0.04, h), o.q(0.96, h));
    o.sl.setAttribute("d", d);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const o of blinds) {
      if (stepS(o.sp, dt)) m = true;
      if (o.sp.x !== o.last) { o.last = o.sp.x; draw(o); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    const on = p && p[0] > 24 && p[0] < 376 && p[1] > 40 && p[1] < 306;
    let pick = FAV, best = 1e9;
    for (const o of blinds) {
      const d = on ? Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) : 0;
      if (on && d < best) { best = d; pick = o.k; }
      o.sp.t = on ? Math.min(1, reach * (0.62 + 0.38 * Math.exp(-d * d / 5200))) : REST[o.k];
    }
    for (const o of blinds) o.rim.setAttribute("class", o.k === pick ? "nf sil hi" : "nf lo");
    read.textContent = on ? Math.round(blinds[pick].sp.t * 100) + "%" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "retirementhome",
  means: "A U-shaped retirement home round a garden: the pointer draws the sunroom's blinds back, the nearest farthest, to show the armchairs.",
  rules: [1, 3, 5, 6],
  range: [0.6, 0.95, 1],
  tour: [[156, 166], [201, 143], [304, 181], null],
  mount,
});
