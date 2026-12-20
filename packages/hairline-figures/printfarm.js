/**
 * 3D print farm: a two-shelf rack of eight open-frame printers, each with a
 * spool on its frame, a bed, a print head on its cross rail and a part half
 * grown on the bed: vases, a cone, a goblet, a twist. The pointer picks a
 * printer: its part grows to full height under the rising head, and the
 * parts around it grow less, staggered from it. At rest every part stands at
 * its own height, one taller, bright. The slider is the stagger.
 *
 * The pattern: one of many on a face (lockers); the hit is read on the
 * rack's front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.95, NC = 4, NR = 2, CW = 31, RH = 46, D = 30, Z0 = 8, W = NC * CW, FULL = 18.5, FAV = 5;
const REST = [0.62, 0.45, 0.75, 0.4, 0.5, 0.88, 0.58, 0.7];
// a part's radius at t, 0 at its foot and 1 at its top
const PART = [
  (t) => 3.4 + 3.2 * Math.sin(0.5 + t * 3.4), (t) => 6.4 - 5 * t, (t) => 4.6 + 1.3 * Math.cos(t * 12), (t) => 2 + 4.4 * Math.abs(t - 0.35) ** 0.7 * 1.3,
  (t) => 5.6 - 2.4 * Math.sin(t * Math.PI), (t) => 3 + 3.6 * Math.sin(0.35 + t * 3.1), (t) => 3.4 + 2.8 * t, (t) => 6.3 * Math.sqrt(Math.max(0.03, 1 - (t * 0.96) ** 2)),
];

/** Small builders on one camera: boxes, round posts, round bars, lines and flat outlines. */
function kit(C, P) {
  const front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.9) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.9) => { put(s, prism(P, front, at(circ(r, 28), x, y), at(circ(r - b, 28), x, y), z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * C.S * Math.cos(i * Math.PI / 8), b + r * C.S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const flat = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, to);
  return { box, cyl, bar, line, flat };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-3, -2, 0], [W + 11, D + 2, 0], [W + 11, -2, 0], [-3, D + 2, 0], [0, 4, Z0 + 2 * RH - 6], [W, 4, Z0 + 2 * RH - 6]], 200, 166);
  const P = proj(C), front = facing(C), { box, bar, line } = kit(C, P);
  const g = mk("g", {}, svg);
  const post = (x, y, z0, z1) => box(g, x - 1.3, y - 1.3, x + 1.3, y + 1.3, z0, z1, 0.6, 0.4);
  const disc = (to, x, y, z, r, cls) => mk("path", { class: cls, d: poly(circ(r, 24).map((q) => P(x + q.u, y, z + q.v))) }, to);

  const units = [];
  for (let r = 0; r < NR; r++) {
    const z = Z0 + r * RH;
    // the shelf, its far posts, the printers left to right, its near posts
    box(g, -3, -2, W + 11, D + 2, r ? z - 3 : 0, z, 2, 1);
    if (!r) for (const x of [-1, W + 9]) post(x, 0, z, z + RH - 3);
    for (let c = 0; c < NC; c++) {
      const cx = c * CW + CW / 2, grp = mk("g", {}, g);
      // the spool behind the frame's top, then base, frame and bed
      const back = circ(5, 24).map((q) => P(cx + q.u, 3.5, z + 34 + q.v)), fore = circ(5, 24).map((q) => P(cx + q.u, 6.5, z + 34 + q.v));
      mk("path", { d: poly(hull(back.concat(fore))) }, grp); disc(grp, cx, 6.5, z + 34, 1.6, "nf lo");
      box(grp, cx - 12.5, 3, cx + 12.5, 27, z, z + 3.4, 2, 0.9);
      for (const s of [-1, 1]) box(grp, cx + s * 10.5 - 1.3, 6, cx + s * 10.5 + 1.3, 9, z + 3.4, z + 28, 0.6, 0.4);
      box(grp, cx - 12.2, 5.8, cx + 12.2, 9.2, z + 28, z + 30.4, 0.8, 0.5);
      const rail = mk("path", {}, grp);
      box(grp, cx - 8.5, 10, cx + 8.5, 26, z + 4, z + 5.4, 1.5, 0.8);
      const part = mk("path", { class: "sil" }, grp), lay = mk("path", { class: "nf lo" }, grp), tip = mk("path", {}, grp), head = solid(grp);
      units.push({ c, r, cx, z, rail, part, lay, tip, head, t: tween(REST[units.length]), last: NaN, f: PART[units.length] });
    }
    if (!r) for (const x of [-1, W + 9]) post(x, D, z, z + RH - 3);
  }

  function draw(u, t) {
    if (t === u.last) return;
    u.last = t;
    const Y = 18, z0 = u.z + 5.4, h = FULL * t, n = 18, L = [], R = [];
    const at = (s) => { const [x, y] = P(u.cx, Y, z0 + FULL * s); return [x, y, u.f(s) * S]; };
    const half = (s, a, b) => { const [x, y, r] = at(s); return Array.from({ length: 11 }, (_, i) => { const e = (a + (b - a) * i / 10) * Math.PI; return [x + r * Math.cos(e), y + r * 0.5 * Math.sin(e)]; }); };
    for (let i = 0; i <= n; i++) { const [x, y, r] = at(t * i / n); L.push([x - r, y]); R.push([x + r, y]); }
    u.part.setAttribute("d", poly([...half(0, 0, 1), ...L, ...half(t, 1, 2), ...R.reverse()]));
    let d = open(half(t, 0, 1));
    for (let s = 0.2; s < t - 0.08; s += 0.2) d += open(half(s, 0.1, 0.9));
    u.lay.setAttribute("d", d);
    const z = z0 + h;
    u.rail.setAttribute("d", bar([[u.cx - 10, 9, z + 4], [u.cx + 10, 9, z + 4]], 0.9));
    u.tip.setAttribute("d", poly(hull([P(u.cx - 1.6, Y, z + 2.4), P(u.cx + 1.6, Y, z + 2.4), P(u.cx + 0.4, Y, z + 0.3), P(u.cx - 0.4, Y, z + 0.3)])));
    put(u.head, prism(P, front, ...rings(u.cx - 3.2, 9.5, u.cx + 3.2, 20.5, 1.2, 0.7), z + 2.2, z + 7));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const u of units) { draw(u, tval(u.t, now)); if (!tdone(u.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  /** The printer under the point, read on the plane through the beds' middles, which never moves. */
  const Y = 18, O = P(0, Y, 0), UX = P(1, Y, 0), UZ = P(0, Y, 1);
  function hit([sx, sy]) {
    const x = (sx - O[0]) / (UX[0] - O[0]), z = (sy - O[1] - x * (UX[1] - O[1])) / (UZ[1] - O[1]);
    if (x < -4 || x > W + 4 || z < 0 || z > Z0 + NR * RH + 2) return -1;
    return clamp(Math.floor((z - Z0) / RH), 0, NR - 1) * NC + clamp(Math.floor(x / CW), 0, NC - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    const gapTo = (u, k) => Math.abs(u.c - units[k].c) + Math.abs(u.r - units[k].r);
    units.forEach((u, i) => {
      const n = a < 0 ? 0 : gapTo(u, a);
      tset(u.t, a < 0 ? REST[i] : n === 0 ? 1 : n === 1 ? 0.5 : n === 2 ? 0.24 : 0.1, now, from < 0 ? 0 : gapTo(u, from) * stag);
      u.part.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : 180 + a * 20 + " layers";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "printfarm",
  means: "A rack of eight 3D printers: the part under the pointer grows to full height, and the parts around it grow less, outward from it.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 120],
  tour: [[126, 104], [212, 218], [254, 240], null],
  mount,
});
