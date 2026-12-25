/**
 * Commercial kitchen plan: a restaurant kitchen with two far walls standing. A
 * walk-in cold room fills the corner, the cook line runs down one wall, the pot
 * wash stands on the other, the prep island holds the middle and the pass with
 * its heat lamps closes the front. The station under the pointer lifts off its
 * footprint, its neighbours a little. At rest all stand in place, the cold room
 * bright. The slider is the reach, in world units.
 *
 * The pattern: a continuous field (terrain) over five stations; the hit is on a
 * fixed plane over the floor.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 138, D = 118, T = 4, HF = 30, LIFT = 24;
const ROOMS = [
  { name: "cold room", b: [6, 6, 46, 42], rest: 0 },
  { name: "cook line", b: [56, 6, 130, 24], rest: 0 },
  { name: "pot wash", b: [6, 52, 22, 106], rest: 0 },
  { name: "prep", b: [44, 54, 104, 76], rest: 0 },
  { name: "pass", b: [40, 98, 122, 108], rest: 0 },
];
const falloff = (u) => (u >= 1 ? 0 : 0.42 * (1 - u) ** 1.5);
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[0, 0, HF + 14], [W, 0, HF], [0, D, HF], [W, D, -5], [W, 0, -5], [0, D, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (b, r, z0, z1, parent) => { const s = solid(parent); put(s, extrude(P, round(b.length === 4 && !b[0].length ? rect(...b) : b, r), z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, parent) => { const s = solid(parent); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - 0.8), z0, z1)); return s; };
  const lines = (d, parent) => mk("path", { class: "nf lo", d }, parent);
  const ring = (x, y, r, z) => poly(circ(r, 28).map((q) => P(x + q.u, y + q.v, z)));
  // a panel on a face: at x for the faces looking down-right, at y for the ones looking down-left
  const onX = (x, y0, z0, y1, z1, r = 1) => poly(fillet([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], [r, r, r, r]).map((q) => P(x, q[0], q[1])));
  const onY = (y, x0, z0, x1, z1, r = 1) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r]).map((q) => P(q[0], y, q[1])));

  // the floor, the two far walls, and each station's footprint marked on the floor
  block([0, 0, W, D], 2.5, -5, 0, g);
  block([[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], 0.8, 0, HF, g);
  for (const s of ROOMS) lines(poly(round(rect(...s.b), 1.5).map((p) => P(p[0], p[1], 0))), g);

  const build = [
    (o) => { // the cold room: a tall insulated box, its heavy door with a long handle and a porthole, the chiller on top
      const s = block([6, 6, 46, 42], 1.6, 0, 33, o);
      lines(onY(42, 14, 1, 36, 29, 1.4) + onY(42, 16, 3, 34, 27, 1), s.g);
      mk("path", { class: "nf sil", d: seg(P(31, 42, 10), P(31, 42, 18)) }, o);
      lines(poly(circ(3.6, 24).map((q) => P(23 + q.u, 42, 20 + q.v))), o);
      lines(seg(P(46, 18, 1), P(46, 18, 32)) + seg(P(46, 30, 1), P(46, 30, 32)), o);
      block([14, 12, 38, 28], 1.4, 33, 40, o);
      lines(ring(21, 20, 5, 40) + ring(31, 20, 5, 40), o);
      return [s];
    },
    (o) => { // the cook line: six burners over oven doors, a griddle, and pans on the flames
      const s = block([56, 6, 130, 24], 1.2, 0, 15, o);
      let d = "";
      for (const x of [58, 82, 106]) { d += onY(24, x, 2, x + 22, 10) + seg(P(x + 4, 24, 8), P(x + 18, 24, 8)); for (const a of [5, 11, 17]) d += poly(circ(1.1, 12).map((q) => P(x + a + q.u, 24, 12.5 + q.v))); }
      for (const x of [65, 79, 93]) for (const y of [10.5, 19]) d += ring(x, y, 3.6, 15);
      d += poly(round(rect(104, 8, 127, 21), 1).map((p) => P(p[0], p[1], 15)));
      lines(d, s.g);
      drum(65, 11, 5, 15, 24, o); drum(93, 12, 4.4, 15, 20, o); drum(79, 18.5, 4.6, 15, 17.4, o);
      mk("path", { class: "nf sil", d: seg(P(79, 23.1, 17), P(79, 31, 18)) }, o);
      return [s];
    },
    (o) => { // the pot wash: two deep sinks, a drainer, and a tall sprung tap
      const s = block([6, 52, 22, 106], 1.2, 0, 14, o);
      let d = "";
      for (const y of [55, 72]) d += poly(round(rect(9, y, 19.5, y + 14), 2).map((p) => P(p[0], p[1], 14))) + poly(round(rect(11, y + 2.4, 18, y + 12.4), 1.4).map((p) => P(p[0], p[1], 14)));
      for (let y = 91; y < 104; y += 3) d += seg(P(9, y, 14), P(19, y, 14));
      d += onX(22, 54, 2, 78, 11) + onX(22, 80, 2, 104, 11);
      lines(d, s.g);
      const tap = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); tap.push(P(11.5 + 4 * Math.cos(a), 70.5, 27 + 4 * Math.sin(a))); }
      mk("path", { class: "nf sil", d: open([P(7.5, 70.5, 14), ...tap, P(15.5, 70.5, 22)]) }, o);
      return [s];
    },
    (o) => { // the prep island: a steel top on an open undershelf, a board with a knife, a stack of bowls
      block([46, 56, 102, 74], 1, 3, 4.6, o);
      for (const [x, y] of [[46, 56], [100, 56], [46, 72], [100, 72]]) block([x, y, x + 2, y + 2], 0.4, 0, 14, o);
      drum(60, 66, 5, 4.6, 10, o); drum(74, 66, 5, 4.6, 10, o); drum(88, 66, 5, 4.6, 10, o);
      const s = block([44, 54, 104, 76], 1.6, 14, 16.4, o);
      block([66, 58, 88, 71], 1.2, 16.4, 17.8, o);
      lines(poly(fillet([P(70, 64, 17.8), P(79, 64, 17.8), P(79, 66.6, 17.8), P(72, 66.6, 17.8)], [1, 1, 1, 3])) + seg(P(79, 65.2, 17.8), P(84, 65.2, 17.8)), o);
      drum(54, 65, 6, 16.4, 21.5, o); lines(ring(54, 65, 4, 21.5), o);
      drum(96, 64, 3.6, 16.4, 25, o);
      return [s];
    },
    (o) => { // the pass: a long counter with plates on it, under a rail of three heat lamps
      const s = block([40, 98, 122, 108], 1.4, 0, 13, o);
      lines(onY(108, 43, 2, 67, 10.5) + onY(108, 69, 2, 93, 10.5) + onY(108, 95, 2, 119, 10.5), s.g);
      for (const x of [56, 81, 106]) { drum(x, 103, 4.2, 13, 13.9, o); lines(ring(x, 103, 2.2, 13.9), o); }
      mk("path", { class: "nf sil", d: open([P(42, 103, 13), P(42, 103, 31), P(120, 103, 31), P(120, 103, 13)]) }, o);
      for (const x of [56, 81, 106]) {
        const top = circ(1, 20).map((q) => P(x + q.u, 103 + q.v, 28)), rim = circ(3.8, 20).map((q) => P(x + q.u, 103 + q.v, 23.5));
        lines(seg(P(x, 103, 31), P(x, 103, 28)), o);
        mk("path", { class: "sil", d: poly(hull(top.concat(rim))) }, o);
      }
      return [s];
    },
  ];
  const st = ROOMS.map((s, k) => { const el = mk("g", {}, g); return { ...s, k, el, hi: build[k](el), sp: spring(s.rest, { eps: 0.002 }), drawn: NaN }; });

  const O = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of st) {
      if (stepS(s.sp, dt)) m = true;
      if (s.sp.x === s.drawn) continue;
      s.drawn = s.sp.x;
      s.el.setAttribute("transform", `translate(0 ${r2(P(0, 0, s.drawn * LIFT)[1] - O[1])})`);
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  const far = (s) => Math.hypot(Math.max(s.b[0] - over[0], 0, over[0] - s.b[2]), Math.max(s.b[1] - over[1], 0, over[1] - s.b[3]));
  function retarget() {
    const near = over && st.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const s of st) {
      s.sp.t = !over ? s.rest : s === near ? 1 : falloff(far(s) / reach);
      for (const h of s.hi) h.sil.classList.toggle("hi", over ? s === near : s.k === 0);
    }
    read.textContent = near ? near.name : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 13); over = q[0] > -16 && q[0] < W + 14 && q[1] > -16 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "restaurantkitchenplan",
  means: "A restaurant kitchen plan: the station under the pointer lifts off its footprint, and its neighbours stir.",
  rules: [1, 3, 5, 6],
  range: [30, 60, 100],
  tour: [[186, 100], [270, 130], [196, 237], null],
  mount,
});
