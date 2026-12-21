/**
 * Till receipt: a thermal receipt printer on the end of a shop counter, its
 * lid hump at the back, a feed button and a light on top, the paper slot on
 * its front face. The receipt curls out of the slot, lands on the counter
 * and hangs over the counter's front edge, its rows of print and a torn
 * zigzag end. The pointer's place on the counter or down its front face is
 * how far the receipt has fed: it follows there on a spring. At rest a short
 * receipt sits just over the edge, bright. The slider is the spring's
 * stiffness.
 *
 * The hit is on two fixed planes, the counter top and its front face.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX0 = -6, CX1 = 58, CY0 = -6, CY1 = 50, CH = 26, PX0 = 16, PX1 = 40, YF = CY1 + 0.6;
const REST = 17, LMIN = 10, ROWS = [18, 11, 15, 8, 19, 13, 6, 16, 10, 17];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[CX0, CY0, 0], [CX1, CY1, 0], [CX1, CY0, 0], [CX0, CY1, -CH], [CX1, CY1, -CH], [10, 6, 21]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the counter, with a dim line where its top's lip meets the front
  const counter = solid(g);
  put(counter, prism(P, front, ...rings(CX0, CY0, CX1, CY1, 4, 1.4), -CH, 0));
  mk("path", { class: "nf lo", d: seg(P(CX0 + 3, CY1, -4), P(CX1 - 3, CY1, -4)) }, counter.g);

  // the printer: body, lid hump, slot on the front, feed button and light on top
  const body = solid(g);
  put(body, prism(P, front, ...rings(8, 4, 48, 32, 6, 1.4), 0, 15));
  const lid = solid(g);
  put(lid, prism(P, front, ...rings(11, 6, 45, 21, 7, 1.6), 15, 21));
  const onFront = (q) => P(q.u, 32, q.v);
  mk("path", { class: "nf lo", d: poly(rrect(14, 10.6, 42, 12.6, 1, 3).map(onFront)) + seg(P(12, 32, 4), P(44, 32, 4)) }, body.g);
  const btn = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; btn.push(P(39 + 2.4 * Math.cos(a), 27 + 2.4 * Math.sin(a), 15)); }
  mk("path", { class: "nf lo", d: poly(btn) }, body.g);
  const led = mk("circle", { class: "dot off", r: 1.6 }, body.g);
  const [lx, ly] = P(31, 27, 15);
  led.setAttribute("cx", lx); led.setAttribute("cy", ly);

  // the paper's path in the y–z plane: a curl out of the slot, along the counter, over the edge, down the front
  const path = [];
  const b = [[32, 11.6], [38, 13.6], [40, 0.6], [45, 0.6]];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, u = 1 - t;
    path.push([0, 1].map((k) => u * u * u * b[0][k] + 3 * u * u * t * b[1][k] + 3 * u * t * t * b[2][k] + t * t * t * b[3][k]));
  }
  path.push([49.4, 0.6]);
  for (let i = 1; i <= 6; i++) { const f = (i / 6) * Math.PI / 2; path.push([49.4 + 1.2 * Math.sin(f), -0.6 + 1.2 * Math.cos(f)]); }
  path.push([YF, -CH + 2]);
  const acc = [0];
  for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const LMAX = acc[acc.length - 1], LEDGE = acc[path.length - 2];
  function at(s) {
    let i = 1;
    while (i < acc.length - 1 && acc[i] < s) i++;
    const f = clamp((s - acc[i - 1]) / (acc[i] - acc[i - 1]), 0, 1), a = path[i - 1], c = path[i];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return { p: [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], t: [(c[0] - a[0]) / len, (c[1] - a[1]) / len], i };
  }

  const paper = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, paper), rows = mk("path", { class: "nf lo" }, paper);
  const sp = spring(REST);
  sp.k = 100 * value; sp.c = 18 * Math.sqrt(value);
  let last = NaN;
  function draw(L) {
    if (L === last) return;
    last = L;
    const e = at(L), pts = path.slice(0, e.i).concat([e.p]);
    const e0 = pts.map(([y, z]) => P(PX0, y, z)), e1 = pts.map(([y, z]) => P(PX1, y, z)).reverse();
    const zig = [];
    for (let k = 0; k <= 10; k++) {
      const x = PX0 + ((PX1 - PX0) * k) / 10, o = k % 2 ? 0.9 : 0;
      zig.push(P(x, e.p[0] + e.t[0] * o, e.p[1] + e.t[1] * o));
    }
    sil.setAttribute("d", poly(e0.concat(zig, e1)));
    let d = "";
    for (let s = 5, k = 0; s < L - 2.5; s += 2.6, k++) {
      const { p: [y, z] } = at(s), w = ROWS[k % ROWS.length];
      d += seg(P(PX0 + 2, y, z), P(PX0 + 2 + w * 0.7, y, z));
      if (k % 3 !== 2) d += seg(P(PX1 - 6, y, z), P(PX1 - 2, y, z));
    }
    rows.setAttribute("d", d);
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  /** How far the receipt should feed for a pointer: read on the counter top, then on its front face. Both planes are fixed. */
  function hit([sx, sy]) {
    const o = P(0, YF, 0), ex = P(1, YF, 0), ez = P(0, YF, 1);
    const ax = ex[0] - o[0], ay = ex[1] - o[1], bx = ez[0] - o[0], by = ez[1] - o[1], det = ax * by - ay * bx;
    const fx = ((sx - o[0]) * by - (sy - o[1]) * bx) / det, fz = (ax * (sy - o[1]) - ay * (sx - o[0])) / det;
    if (fx >= CX0 && fx <= CX1 && fz >= -CH && fz <= 0) return clamp(LEDGE - fz, LMIN, LMAX);
    const [x, y] = unproj(C, sx, sy, 0);
    if (x >= CX0 && x <= CX1 && y >= CY0 && y <= CY1) return clamp((y - 30) * 1.25, LMIN, LEDGE);
    return -1;
  }

  let act = -2;
  function setActive(L) {
    if (L === act) return;
    act = L;
    sp.t = L < 0 ? REST : L;
    led.setAttribute("class", L < 0 ? "dot off" : "dot m");
    read.textContent = L < 0 ? "rest" : Math.round(L / 2) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "receiptroll",
  means: "A till receipt printer on a counter: the receipt feeds out of the slot and down the counter's front as far as the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 192], [145, 216], [145, 231], null],
  mount,
});
