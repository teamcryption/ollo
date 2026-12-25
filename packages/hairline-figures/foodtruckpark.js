/**
 * Food truck park: a box truck, a round silver trailer and a small van with a
 * pop-up roof stand round picnic tables, with a string of lights over them. Each has a
 * serving hatch hinged at its top edge. The hatch nearest the pointer lifts
 * into an awning and the others lift less, staggered from it. At rest they
 * hang ajar, one bright. The slider is the stagger.
 *
 * The pattern: one of many, hinged. The pick is the nearest resting hatch.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 168, D = 140, REST = [6, 30, 8], FAV = 1, MAX = 108;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, 0, -4], [L, 0, 0], [0, D, 0], [L, D, -4], [0, 0, 52], [34, 0, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1.2) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (x, y, r, z0, z1, b = 0.8) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  // a side: M(u along it, o out of it, z); flip turns a truck to face +x
  const side = (flip, u0, o0) => (u, o, z) => (flip ? P(o0 + o, u0 + u, z) : P(u0 + u, o0 + o, z));
  const wheel = (M, u, r = 6.5) => {
    const w = circ(r, 28), f = (o, k) => w.map((q) => M(u + q.u * k, o, r + q.v * k));
    line(poly(hull([...f(-4, 1), ...f(1, 1)])), "sil");
    line(poly(f(1, 0.45)));
  };
  // an outline in the side's plane, run back w units: the trailer and the van
  const shell = (M, pts, r, w) => {
    const f = fillet(pts, r, 8);
    line(poly(hull([...f.map(([u, z]) => M(u, 0, z)), ...f.map(([u, z]) => M(u, -w, z))])), "sil");
    const cu = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    line(open(f.filter((p) => p[1] > cz - 4).map(([u, z]) => M(cu + (u - cu) * 0.97, 0, cz + (z - cz) * 0.95))));
  };
  const quad = (M, u0, u1, z0, z1, o = 0) => poly(fillet([M(u0, o, z0), M(u1, o, z0), M(u1, o, z1), M(u0, o, z1)], [2, 2, 2, 2]));
  const hatches = [];
  // the hatch: the opening with its jars, the counter, then the flap
  function hatch(M, flip, u0, u1, z0, z1) {
    line(quad(M, u0, u1, z0, z1), "");
    let d = "";
    for (let u = u0 + 6; u < u1 - 4; u += 7) d += quad(M, u, u + 3.6, z0 + 1, z0 + 8);
    line(d);
    const a = M(0, 0, 0);
    const c = [[u0 - 1, 0], [u1 + 1, 0], [u1 + 1, 6], [u0 - 1, 6]], s = [];
    for (const [u, o] of c) s.push(M(u, o, z0), M(u, o, z0 - 2));
    line(poly(fillet(hull(s), hull(s).map(() => 1.2))), "sil");
    const k = hatches.length;
    hatches.push({ M, u0, u1, z0, z1, h: z1 - z0 + 1, sil: line("", "sil"), cr: line(""), a: tween(REST[k]), last: NaN, mid: M((u0 + u1) / 2, 3, (z0 + z1) / 2), at: a });
  }

  box(0, 0, L, D, -4, 0, 10, 2);
  // the round trailer, at the back
  const T = side(false, 8, 36);
  wheel(T, 24); wheel(T, 38);
  shell(T, [[0, 8], [62, 8], [62, 42], [0, 42]], [8, 8, 17, 17], 28);
  hatch(T, false, 12, 50, 20, 36);
  // the box truck, its cab at the near end
  const B = side(false, 84, 36);
  wheel(B, 12); box(84, 6, 136, 36, 6, 48, 2.5, 1.6);
  box(135, 8, 158, 35, 6, 34, 6, 1.6);
  wheel(B, 12); wheel(B, 62);
  line(quad(B, 56, 69, 20, 30, -1));
  line(poly(fillet([P(158, 13, 20), P(158, 30, 20), P(158, 30, 30), P(158, 13, 30)], [2, 2, 2, 2])));
  hatch(B, false, 6, 46, 21, 42);
  // the little van with its roof popped up
  const V = side(true, 62, 34);
  shell(V, [[0, 6], [70, 6], [70, 22], [60, 38], [0, 38]], [4, 4, 5, 8, 8], 26);
  box(10, 68, 32, 112, 38, 45, 5, 1.4);
  wheel(V, 12); wheel(V, 58);
  line(quad(V, 54, 63, 22, 32));
  hatch(V, true, 8, 48, 18, 34);

  // the lights: a string of bulbs sagging between poles on two of the roofs
  const wire = (a, b, n) => {
    const at = (t) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 18 * t * (1 - t));
    line(open(Array.from({ length: 25 }, (_, i) => at(i / 24))));
    for (let i = 1; i < n; i++) { const [x, y] = at(i / n); mk("circle", { class: "dot m", r: 1.9, cx: x, cy: y + 2.4 }, g); }
  };
  // picnic tables: two benches and a top on legs
  for (const [x, y] of [[66, 62], [112, 74], [70, 102]]) {
    box(x, y, x + 34, y + 5, 5, 7, 1.2, 0.6);
    for (const u of [5, 27]) box(x + u, y + 9, x + u + 3, y + 18, 0, 11, 0.8, 0.5);
    box(x, y + 7.5, x + 34, y + 20, 11, 13, 1.6, 0.9);
    for (const u of [5, 27]) box(x + u, y + 23.5, x + u + 3, y + 27, 0, 5, 0.8, 0.5);
    box(x, y + 23, x + 34, y + 28, 5, 7, 1.2, 0.6);
  }
  const ends = [[22, 92, 68], [102, 30, 72]];
  can(22, 92, 1.1, 45, 68, 0.4);
  can(102, 30, 1.1, 48, 72, 0.4);
  wire(ends[0], ends[1], 14);

  function draw(h, deg) {
    if (deg === h.last) return;
    h.last = deg;
    const a = rad(deg), s = Math.sin(a), c = Math.cos(a), q = (u, t, n) => h.M(u, 0.4 + t * s + n * c, h.z1 - t * c + n * s);
    const f = (n, e) => [q(h.u0 + e, e, n), q(h.u1 - e, e, n), q(h.u1 - e, h.h - e, n), q(h.u0 + e, h.h - e, n)], k = hull([...f(0, 0), ...f(1.4, 0)]);
    h.sil.setAttribute("d", poly(fillet(k, k.map(() => 1.6))));
    h.cr.setAttribute("d", poly(fillet(f(1.4, 1.8), [2, 2, 2, 2])));
  }
  const R = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of hatches) { draw(h, tval(h.a, now)); if (!tdone(h.a, now)) moving = true; }
    return moving;
  });
  bag.add(R.unregister);

  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    hatches.forEach((h, k) => {
      tset(h.a, a < 0 ? REST[k] : k === a ? MAX : 86, now, a < 0 || k === a ? 0 : stag * (1 + (Math.abs(k - a) > 1 ? 1 : 0)));
      h.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : MAX + "°";
    R.wake();
  }
  choose(-1);
  bag.add(pointer(stage, {
    move: ([x, y]) => { const d = hatches.map((h) => Math.hypot(h.mid[0] - x, h.mid[1] - y)); const m = Math.min(...d); choose(m < 125 ? d.indexOf(m) : -1); },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "foodtruckpark",
  means: "Three food trucks round picnic tables: the serving hatch nearest the pointer lifts into an awning and the others follow.",
  rules: [2, 4, 5, 6],
  range: [0, 60, 120],
  tour: [[260, 156], [196, 120], [138, 148], null],
  mount,
});
