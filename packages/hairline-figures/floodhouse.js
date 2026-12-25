/**
 * Flood defence: a house on dry ground inside a ring of barrier panels, with
 * the flood all round it and a rowing boat afloat. Higher with the pointer
 * and the water comes up; the barrier comes up with it and always stands a
 * little above. At rest the water is low and the barrier is bright. The
 * slider is how high the flood goes.
 *
 * The pattern: one spring from the pointer's height in the frame; water, boat
 * and barrier are all solved from it, so the top never falls below the water.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, turned boxes, drums, wall panels, lines and rods, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const set = (s, T, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, T(a), T(b), z0, z1));
    return s;
  };
  const box = (to, ...q) => set(solid(to), (r) => r, ...q);
  // a box in a frame of its own, turned by a and standing at cx, cy
  const turn = (cx, cy, a) => (ring) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const tube = (s, x, y, R, z0, z1) => { put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1)); return s; };
  const drum = (to, ...q) => tube(solid(to), ...q);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rodD = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const rod = (to, pts, r, cls = "sil") => path(to, rodD(pts, r), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, set, box, turn, at, tube, drum, onX, onY, line, rodD, rod, shell };
}
const X = 128, A = 23, B = 105, T = 4, LOW = 3, HIGH = 22, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, path, box, onX, onY, line } = kit(svg, 1.78, X, X, 26);
  let reach = value;
  box(g, -4, -4, X, X, -6, 0, 5);
  const full = rings(-2, -2, X - 2, X - 2, 4, 1.4), ring = rrect(A, A, B, B, 5, 6), inner = rrect(A + T, A + T, B - T, B - T, 3, 6);
  const solidW = { g, sil: path(g, "", "sil"), cr: path(g, "") }, wall = path(g, "", "sil hi"), well = path(g, "", ""), foot = path(g, "");

  // the house: walls, the gable, a deep roof with its verge, chimney, door, windows
  const x0 = 40, x1 = 90, y0 = 44, y1 = 84, ym = 64, ZE = 30, ZR = 54, h = mk("g", {}, g);
  box(h, 62, 50, 70, 57, 34, 63, 1);
  path(h, poly(hull([x0, x1].flatMap((x) => [[y0, 0], [y1, 0], [y1, ZE], [ym, ZR], [y0, ZE]].map(([y, z]) => P(x, y, z))))), "sil");
  line(h, [[x1, y1, 0], [x1, y1, ZE]]);
  const o = 4, sl = (ZR - ZE) / (y1 - ym), ey = y1 + o, ez = ZE - o * sl, TH = 3.6;
  path(h, poly([[y0 - o, ez], [ym, ZR], [ey, ez], [ey, ez + TH], [ym, ZR + TH], [y0 - o, ez + TH]].map(([y, z]) => P(x1 + 3, y, z))), "sil");
  path(h, poly([[x0 - 3, ey, ez], [x1 + 3, ey, ez], [x1 + 3, ey, ez + TH], [x1 + 3, ym, ZR + TH], [x0 - 3, ym, ZR + TH], [x0 - 3, ey, ez + TH]].map((p) => P(...p))), "sil");
  for (const k of [0, 0.25, 0.5, 0.75]) line(h, [x0 - 3, x1 + 3].map((x) => [x, lerp(ey, ym, k), lerp(ez, ZR, k) + TH]));
  onY(h, y1, 60, 0, 70, 19, 0.8);
  for (const x of [44, 75]) { onY(h, y1, x, 9, x + 11, 20, 0.8); line(h, [[x + 5.5, y1, 9], [x + 5.5, y1, 20]]); }
  for (const y of [49, 68]) { onX(h, x1, y, 9, y + 11, 22, 0.8); line(h, [[x1, y + 5.5, 9], [x1, y + 5.5, 22]]); line(h, [[x1, y, 15.5], [x1, y + 11, 15.5]]); }
  onX(h, x1, 60, 31, 68, 41, 0.8); line(h, [[x1, 64, 31], [x1, 64, 41]]);

  // the near half of the barrier, then the near water that hides its foot
  const nearFill = path(g, "", "fo"), seams = path(g, ""), nearIn = path(g, "", "nf sil hi"), nearOut = path(g, "", "nf sil hi");
  const seaFill = path(g, "", "fo"), seaTop = path(g, ""), seaOut = path(g, "", "nf sil"), lap = path(g, "", "nf sil"), waves = path(g, ""), boat = mk("g", {}, g);
  const gun = (z, k, w) => [[-13 * k, 0], [-8 * k, -w], [4 * k, -w], [11 * k, -w * 0.75], [11 * k, w * 0.75], [4 * k, w], [-8 * k, w]].map(([u, v]) => P(60 + u, 115 + v, z));
  path(boat, poly(hull(gun(0, 0.8, 3.4).concat(gun(5, 1, 5.4)))), "sil");
  path(boat, poly(gun(5, 1, 5.4)), "sil"); path(boat, poly(gun(4.4, 0.84, 4)));
  for (const u of [-5, 4]) line(boat, [[60 + u, 111, 4.6], [60 + u, 119, 4.6]], "nf sil");

  const out = run(ring, front), inn = run(inner, front), rim = run(full[0], front), rimIn = run(full[1], front);
  const s = spring(REST);
  let last = NaN;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const w = last, b = w * 1.12 + 5, q = (r, z) => ringAt(P, r, z);
    const p = prism(P, front, full[0], full[1], 0, w);
    solidW.sil.setAttribute("d", p.sil);
    wall.setAttribute("d", poly(hull(q(ring, 0).concat(q(ring, b)))));
    well.setAttribute("d", poly(q(inner, b)));
    foot.setAttribute("d", open([P(A + T, B - T - b * 1.24, 0), P(A + T, A + T, 0), P(B - T - b * 1.24, A + T, 0)]));
    const O0 = q(out, 0), Ob = q(out, b), Ib = q(inn, b);
    nearFill.setAttribute("d", poly([...O0, ...[...Ob].slice(-1), ...[...Ib].reverse(), Ob[0]]));
    nearIn.setAttribute("d", open(Ib));
    nearOut.setAttribute("d", seg(O0[0], Ob[0]) + seg(O0.at(-1), Ob.at(-1)));
    let d = open(Ob);
    for (let k = 1; k < 6; k++) { const u = lerp(A, B, k / 6); d += seg(P(u, B, 0), P(u, B, b)) + seg(P(B, u, 0), P(B, u, b)); }
    seams.setAttribute("d", d);
    const Ow = q(out, w), R0 = q(rim, 0), Rw = q(rim, w), flip = R0[0][0] > R0.at(-1)[0];
    const ends = [P(-2, B, w), P(B, -2, w)];
    seaFill.setAttribute("d", poly([...R0, Rw.at(-1), ends[flip ? 0 : 1], ...[...Ow].reverse(), ends[flip ? 1 : 0], Rw[0]]));
    lap.setAttribute("d", open(Ow));
    seaTop.setAttribute("d", open(q(rimIn, w)));
    seaOut.setAttribute("d", open([Rw[0], ...R0, Rw.at(-1)]));
    const rip = (x, y, n, ax) => open(Array.from({ length: n * 6 + 1 }, (_, i) => { const t = i * 0.9, v = 1.3 * Math.sin((i / 6) * Math.PI * 2); return ax ? P(x + t, y + v, w) : P(x + v, y + t, w); }));
    waves.setAttribute("d", [[8, 113, 4, 1], [84, 116, 4, 1], [22, 121, 3, 1], [116, 12, 4, 0], [112, 44, 5, 0], [119, 74, 4, 0], [113, 94, 2, 0]].map((a) => rip(...a)).join(""));
    boat.setAttribute("transform", `translate(0 ${(P(0, 0, w)[1] - P(0, 0, 0)[1]).toFixed(2)})`);
  }
  const L = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(L.unregister);
  function aim(p) {
    s.t = p ? LOW + (HIGH - LOW) * clamp((240 - p[1]) / 110, 0, 1) * reach : REST;
    read.textContent = p ? Math.round(s.t * 7) + " cm" : "rest";
    L.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "floodhouse",
  means: "A house ringed by a flood barrier: the water rises with the pointer, and the barrier rises with it, always a little above.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1],
  tour: [[200, 100], [300, 200], [200, 160], null],
  mount,
});
