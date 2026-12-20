/**
 * Flea market: a trestle table under a scalloped parasol, two fringed rugs on
 * the ground, and the odds and ends for sale on them: lamps, a gramophone, a
 * clock, a chair, a crate of records, a globe. What the pointer is over lifts
 * off its rug and what stands near it lifts less. At rest all stand on
 * their places, the gramophone bright. The slider is how high they lift.
 *
 * The pattern: a falloff over a field (terrain), one spring per thing; the hit
 * is each thing's resting place on screen.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, ringAt, rings, rrect, run, seg, solid, spring, stepS,
} = HL;

/** The base slab, with two back walls when H is given, and the few builders; every one is rounded and opaque. */
function kit(svg, S, W, D, H, top, cy, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(H ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : []), ...top], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => {
    const s = solid(p);
    put(s, prism(P, front, at(x, y, r), r > b * 2 ? at(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a solid whose top is smaller than its foot: [x0, y0, x1, y1] for each
  const taper = (p, f, t, z0, z1, r = 1.5, b = 0.9) => {
    const s = solid(p), a = rrect(...f, r, 4), c = rrect(...t, r, 4), i = rrect(t[0] + b, t[1] + b, t[2] - b, t[3] - b, r, 4);
    put(s, { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, c, z1)))), crease: open(ringAt(P, run(i, front), z1)) });
    return s;
  };
  // a solid of revolution: the hull of its rings [r, z]
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => ringAt(P, at(x, y, r), z)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const fz = (z, x0, y0, x1, y1, r = 0.8) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  box(g, -T, -T, W, D, -4, 0, 4, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz };
}

const TOP = 22, FAV = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz } = kit(svg, 1.76, 124, 112, 0, [[20, 18, 86]], 168);
  let reach = value, last = null;
  const round = (p, M, r, cls) => line(p, poly(circ(r, 36).map((q) => M(q.u, q.v))), cls);

  // a rug with a fringe and one inner border
  const rug = (x0, y0, x1, y1) => {
    let f = "";
    for (let y = y0 + 2; y < y1; y += 3.4) f += seg(P(x0 - 2.6, y, 0), P(x0, y, 0)) + seg(P(x1, y, 0), P(x1 + 2.6, y, 0));
    line(g, f); line(g, fz(0, x0, y0, x1, y1, 1), ""); line(g, fz(0, x0 + 3, y0 + 3, x1 - 3, y1 - 3, 1));
  };
  rug(10, 60, 62, 102); rug(74, 44, 114, 102);

  // the parasol's foot and pole, then the table; its top is hung last, over the goods behind it
  cyl(g, 20, 14, 7, 0, 3); cyl(g, 20, 14, 1.3, 3, 70, 0);
  for (const [x, y] of [[8, 22], [66, 22], [8, 42], [66, 42]]) box(g, x, y, x + 3, y + 3, 0, TOP - 3, 0.8);
  box(g, 4, 18, 74, 48, TOP - 3, TOP, 1.6);

  // each thing: where it stands, how tall it is, and its drawing
  const DEF = [
    [93, 12, 0, 34, (p) => { // a standing mirror's frame on its feet
      for (const x of [84, 100]) box(p, x, 8, x + 2, 16, 0, 2, 0.8);
      line(p, poly(hull([...rrect(82, 2, 104, 42, 9, 6).flatMap((q) => [P(q.u, 12, q.v), P(q.u, 10, q.v)])])), "sil");
      line(p, poly(rrect(84.6, 4.6, 101.4, 39.4, 7, 6).map((q) => P(q.u, 12, q.v))) + seg(P(88, 12, 22), P(96, 12, 34)) + seg(P(91, 12, 20), P(97, 12, 29)));
    }],
    [44, 30, TOP, 22, (p) => { // a table lamp
      turn(p, 44, 30, [[4, TOP], [4, TOP + 1.4]]); turn(p, 44, 30, [[1.4, TOP + 1.4], [3.4, TOP + 5], [1.2, TOP + 10]], ""); turn(p, 44, 30, [[7, TOP + 10], [3.6, TOP + 20]]);
    }],
    [22, 30, TOP, 14, (p) => { // a mantel clock
      line(p, poly(hull([33, 27].flatMap((y) => [P(15, y, TOP), P(29, y, TOP), P(15, y, TOP + 3), P(29, y, TOP + 3), ...circ(6, 32).map((q) => P(22 + q.u, y, TOP + 8 + q.v))]))), "sil");
      round(p, (u, v) => P(22 + u, 33, TOP + 8 + v), 4.2); line(p, open([P(22, 33, TOP + 11), P(22, 33, TOP + 8), P(24, 33, TOP + 7)]));
    }],
    [14, 38, TOP, 12, (p) => { // a teapot
      line(p, open([P(18, 38, TOP + 2), P(24, 38, TOP + 5), P(26, 38, TOP + 9.4), P(24.4, 38, TOP + 9.6), P(22.6, 38, TOP + 6.6), P(18, 38, TOP + 5.6)]), "nf");
      turn(p, 14, 38, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [2.6 + 3 * Math.sin(0.2 + i * 0.34), TOP + i * 1.06])); turn(p, 14, 38, [[0.9, TOP + 8.6], [0.9, TOP + 10.4]], "");
    }],
    [66, 38, TOP, 9, (p) => { // a pile of books
      box(p, 59, 34, 71, 44, TOP, TOP + 3, 0.7); box(p, 60.6, 33, 70, 43, TOP + 3, TOP + 5.6, 0.7); box(p, 59.6, 35, 69, 44, TOP + 5.6, TOP + 8, 0.7);
    }],
    [92, 60, 0, 34, (p) => { // the gramophone: box, arm, horn
      box(p, 84, 52, 102, 70, 0, 9, 1.4); line(p, fy(70, 87, 2, 99, 7));
      turn(p, 93, 61, [[7, 9], [7, 10]], "");
      wire(p, [[87, 55, 9], [87, 55, 17], [89, 57, 20]], "nf sil");
      const c = P(102, 62, 31), m = circ(1, 48).map((q) => [c[0] + q.u * 16 - q.v * 2, c[1] + q.v * 14]), n = P(87, 56, 18);
      line(p, poly(hull([...m, [n[0] - 2, n[1]], [n[0] + 1, n[1] + 2]])), "sil");
      line(p, poly(m.map(([a, b]) => [c[0] + (a - c[0]) * 0.91, c[1] + (b - c[1]) * 0.91]))); line(p, poly(circ(1, 24).map((q) => [c[0] - 4 + q.u * 4, c[1] + 2 + q.v * 3.6])) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return seg([c[0] - 4 + 4.6 * Math.cos(a), c[1] + 2 + 4.2 * Math.sin(a)], [c[0] + 13.4 * Math.cos(a), c[1] + 11.6 * Math.sin(a)]); }).join(""));
    }],
    [22, 72, 0, 24, (p) => { // a bentwood chair
      for (const [x, y] of [[15, 66], [27, 66]]) box(p, x, y, x + 1.8, y + 1.8, 0, 12, 0.6);
      const hoop = (a) => [[15 + a, 12], [15 + a, 24], [22, 32 - a * 1.4], [29 - a, 24], [29 - a, 12]];
      const arc = (a) => fillet(hoop(a), [0.1, 5, 7, 5, 0.1], 5).map(([x, z]) => P(x, 67, z));
      line(p, poly(arc(0)), "sil"); line(p, poly(arc(2)) + seg(P(20.4, 67, 14), P(20.4, 67, 28)) + seg(P(23.6, 67, 14), P(23.6, 67, 28)));
      for (const [x, y] of [[15, 78], [27, 78]]) box(p, x, y, x + 1.8, y + 1.8, 0, 12, 0.6);
      box(p, 13.4, 65, 30.6, 81, 12, 14.4, 4);
    }],
    [47, 73, 0, 12, (p) => { // a crate of records
      box(p, 39, 65, 56, 81, 0, 10, 1);
      line(p, fz(10, 41, 67, 54, 79, 0.8), "");
      for (let i = 0; i < 4; i++) line(p, poly(hull([...rrect(41.6, 6, 53.4, 15 + (i % 2) * 2, 0.8, 3)].flatMap((q) => [P(q.u, 69 + i * 2.8, Math.max(q.v, 10)), P(q.u, 70 + i * 2.8, Math.max(q.v, 10))]))), "");
      line(p, poly([P(41, 79, 10), P(54, 79, 10), P(54, 81, 10), P(41, 81, 10)]), "fo");
      line(p, seg(P(39.6, 81, 5), P(55.4, 81, 5)) + seg(P(41, 79, 10), P(54, 79, 10)));
    }],
    [104, 86, 0, 18, (p) => { // a globe on its stand
      turn(p, 104, 86, [[5, 0], [5, 1.4]]); turn(p, 104, 86, [[1, 1.4], [1, 4]], "");
      const c = P(104, 86, 12);
      line(p, poly(circ(13, 48).map((q) => [c[0] + q.u, c[1] + q.v])), "sil");
      line(p, poly(circ(1, 40).map((q) => [c[0] + q.u * 12.6 * 0.9 - q.v * 2, c[1] + q.v * 4 + q.u * 4.6])) + poly(circ(1, 40).map((q) => [c[0] + q.u * 5 + q.v * 4, c[1] + q.v * 12.2])));
    }],
    [84, 88, 0, 20, (p) => { // a tall jug
      wire(p, [[80, 92, 15], [77, 95, 13], [80, 92, 6]], "nf");
      turn(p, 84, 88, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [2.6 + 4 * Math.sin(0.4 + i * 0.335), i * 1.9])); turn(p, 84, 88, [[2.6, 15], [4, 19]], ""); line(p, poly(ringAt(P, at(84, 88, 3), 19)));
    }],
    [24, 92, 0, 10, (p) => { // a suitcase
      box(p, 13, 86, 35, 98, 0, 9, 2.2); line(p, seg(P(15.4, 98, 5.4), P(33, 98, 5.4)) + fy(98, 17, 3.6, 19.4, 7) + fy(98, 29, 3.6, 31.4, 7)); line(p, fz(9, 20, 90, 28, 94, 1.6));
    }],
    [50, 92, 0, 12, (p) => { // a wireless with its dial
      box(p, 41, 87, 59, 97, 0, 12, 2); line(p, fy(97, 43, 2, 51, 10, 1) + seg(P(45, 97, 4.6), P(49, 97, 4.6)) + seg(P(45, 97, 7.2), P(49, 97, 7.2))); round(p, (u, v) => P(55 + u, 97, 6.4 + v), 2.4);
    }],
  ];
  const all = DEF.map(([x, y, z, h, f], i) => {
    const e = mk("g", {}, g);
    f(e);
    return { x, y, i, e, rest: 0, at: P(x, y, z + h * 0.45), s: spring(0), was: NaN, lit: [...e.querySelectorAll(".sil")] };
  });
  // the parasol's scalloped canopy, high over the table
  const RIB = 8, rim = (z) => Array.from({ length: RIB * 10 }, (_, i) => { const a = (i / (RIB * 10)) * 2 * Math.PI, c = 1 - 0.07 * Math.sin(a * RIB / 2) ** 2; return P(21 + 30 * c * Math.cos(a), 16 + 30 * c * Math.sin(a), z(Math.abs(Math.sin(a * RIB / 2)))); });
  const top = P(21, 16, 84), can = mk("g", {}, g);
  line(can, poly(rim((w) => 64 - 5.4 * w ** 0.6)), "");
  line(can, poly(hull([...rim(() => 64), top])), "sil");
  let ribs = "";
  for (let i = 0; i < RIB; i++) { const a = (i / RIB) * 2 * Math.PI; if (Math.cos(a - Math.PI / 4) > -0.5) ribs += seg(top, P(21 + 30 * Math.cos(a), 16 + 30 * Math.sin(a), 64)); }
  line(can, ribs); line(can, poly(circ(1.8, 16).map((q) => [top[0] + q.u, top[1] + q.v])), "");

  const B = register(stage, (dt) => {
    let m = false;
    for (const q of all) { if (stepS(q.s, dt)) m = true; if (q.s.x !== q.was) { q.was = q.s.x; q.e.setAttribute("transform", "translate(0 " + (P(0, 0, q.was)[1] - P(0, 0, 0)[1]).toFixed(2) + ")"); } }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    last = p;
    const far = (q) => Math.hypot(p[0] - q.at[0], p[1] - q.at[1]);
    const act = p ? all.reduce((a, q) => (far(q) < far(all[a]) ? q.i : a), 0) : FAV;
    let n = 0;
    for (const q of all) {
      const k = p ? clamp(1.12 - Math.hypot(q.x - all[act].x, q.y - all[act].y) / 58, 0, 1) : 0;
      q.s.t = p ? 17 * reach * k : q.rest;
      if (k > 0.25) n++;
      for (const e of q.lit) e.classList.toggle("hi", q.i === act);
    }
    read.textContent = p ? n + " items" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "fleamarket",
  means: "A flea market: the lamps, clocks and crates on the rugs lift off the ground near the pointer, the nearest highest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[160, 211], [231, 225], [200, 129], null],
  mount,
});
