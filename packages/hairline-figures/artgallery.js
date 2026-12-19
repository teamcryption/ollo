/**
 * Art gallery: two white walls hung with four pictures, a doorway to the next
 * room, a long bench and a pierced stone on a plinth. Each picture hangs by a
 * cord with its foot on the wall; the pointer tilts the nearest one off the
 * wall, its neighbours less, and the stone turns to look. At rest they lean
 * unevenly, one bright. The slider is how far they tilt.
 *
 * The pattern: a falloff from the chosen part, one spring each; pictures are
 * picked by their resting centres on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj,
  rings, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

// the run of a far rim that shows through the near one
const inside = (pg, [x, y]) => pg.reduce((c, a, i) => { const b = pg[(i + 1) % pg.length]; return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
const through = (near, far) => { const n = far.length, k = far.findIndex((q, i) => inside(near, q) && !inside(near, far[(i + n - 1) % n])); if (k < 0) return ""; const o = []; for (let i = 0; i < n && inside(near, far[(k + i) % n]); i++) o.push(far[(k + i) % n]); return o.length > 1 ? open(o) : ""; };
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, pills, marks on a wall. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // openings through the two walls, their far edges d behind the face
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, g, line, box, fx, fy, holeY };
}
const arc = (cx, cz, r, a0 = 0, a1 = 360, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
// pictures: wall, span along it, span up it, resting tilt, and what is painted, in the picture's own units
const ART = [
  { w: 1, u0: 20, u1: 43, z0: 24, z1: 60, rest: 7, art: [arc(11.5, 23, 6), [[4, 10], [9, 14], [13, 10], [19, 15]], [[4, 6], [19, 6]]] },
  { w: 0, u0: 22, u1: 60, z0: 24, z1: 58, rest: 15, art: [[[4, 9], [13, 20], [19, 13], [25, 24], [34, 9]], arc(10, 25.5, 3)] },
  { w: 1, u0: 49, u1: 73, z0: 28, z1: 54, rest: 12, art: [arc(12, 13, 7.5), arc(12, 13, 4)] },
  { w: 0, u0: 66, u1: 96, z0: 18, z1: 60, rest: 5, art: [arc(15, 28, 6.5), [[5, 5], [7, 13], [12, 17], [18, 17], [23, 13], [25, 5]]] },
];
const FAV = 1, SX = 84, SY = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, fx, fy, holeY } = kit(svg, 1.84, 108, 100, 74);
  let reach = value;

  // the doorway to the next room, and the skirting
  holeY(g, 0, 80, 0, 101, 54, 5);
  line(g, seg(P(0, 1, 4), P(0, 99, 4)) + seg(P(1, 0, 4), P(79, 0, 4)) + seg(P(102, 0, 4), P(107, 0, 4)));

  const at = (f, u, out, z) => (f.w ? P(f.u0 + u, out, z) : P(out, f.u0 + u, z));
  const pics = ART.map((f) => {
    const p = mk("g", {}, g), w = f.u1 - f.u0, h = f.z1 - f.z0;
    return { ...f, w2: w, h, cord: line(p, ""), body: line(p, "", "sil"), face: line(p, "", "lo"), in: line(p, "", ""), paint: f.art.map((_, i) => line(p, "", i ? "nf lo" : "nf")), c: at(f, w / 2, 3, (f.z0 + f.z1) / 2), a: spring(f.rest), last: NaN };
  });
  function hang(f) {
    const a = (f.a.x * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    const q = (u, v, d) => at(f, u, v * s + d * c, f.z0 + v * c - d * s);
    const ring = (b, d, r) => rrect(b, b, f.w2 - b, f.h - b, r, 4).map((e) => q(e.u, e.v, d));
    const hook = at(f, f.w2 / 2, 0, f.z1 + 7);
    f.cord.setAttribute("d", open([q(4, f.h - 1, 0), hook, q(f.w2 - 4, f.h - 1, 0)]));
    f.body.setAttribute("d", poly(hull(ring(0, 0, 1).concat(ring(0, 2.6, 1)))));
    f.face.setAttribute("d", poly(ring(0.7, 2.6, 0.8)));
    f.in.setAttribute("d", poly(ring(3, 2.6, 0.5)));
    f.art.forEach((l, i) => f.paint[i].setAttribute("d", open(l.map(([u, v]) => q(u, v, 2.6)))));
  }

  // the bench
  for (const y of [38, 76]) box(g, 42, y, 58, y + 3, 0, 11, 0.6, 0.4);
  box(g, 40, 34, 60, 83, 11, 16, 2, 1);
  line(g, seg(P(41, 50.3, 16), P(59, 50.3, 16)) + seg(P(41, 66.6, 16), P(59, 66.6, 16)));
  // the plinth and its pierced stone
  box(g, SX - 11, SY - 11, SX + 11, SY + 11, 0, 3, 1);
  box(g, SX - 9, SY - 9, SX + 9, SY + 9, 3, 24, 1);
  const body = line(g, "", "sil"), rim = line(g, ""), hole = line(g, "", ""), deep = line(g, "");
  const turn = spring(60);
  let lastT = NaN;
  function stone() {
    const a = (turn.x * Math.PI) / 180, nx = Math.cos(a), ny = Math.sin(a);
    const egg = (R, k, dz, d) => circ(R, 40).map((e) => P(SX + nx * d - ny * e.u, SY + ny * d + nx * e.u, 38.6 + dz + e.v * k));
    body.setAttribute("d", poly(hull(egg(12, 1.24, 0, -3.5).concat(egg(12, 1.24, 0, 3.5)))));
    rim.setAttribute("d", poly(egg(10.6, 1.24, 0, 3.5)));
    const near = egg(5, 1.25, 3, 3.5);
    hole.setAttribute("d", poly(near));
    deep.setAttribute("d", through(near, egg(5, 1.25, 3, -3.5)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const f of pics) {
      if (stepS(f.a, dt)) m = true;
      if (f.a.x !== f.last) { f.last = f.a.x; hang(f); }
    }
    if (stepS(turn, dt)) m = true;
    if (turn.x !== lastT) { lastT = turn.x; stone(); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const dist = (f) => Math.hypot(p[0] - f.c[0], p[1] - f.c[1]);
    const act = p ? pics.reduce((b, f, i) => (dist(f) < dist(pics[b]) ? i : b), 0) : FAV;
    pics.forEach((f, i) => {
      const d = p ? Math.hypot(f.c[0] - pics[act].c[0], f.c[1] - pics[act].c[1]) : 0;
      f.a.t = p ? Math.max(3, 40 * reach * Math.max(0.1, 1 - d / 190)) : f.rest;
      f.body.classList.toggle("hi", i === act);
    });
    turn.t = p ? clamp(45 - (p[0] - P(SX, SY, 40)[0]) * 0.28, 5, 95) : 60;
    read.textContent = p ? Math.round(pics[act].a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "artgallery",
  means: "An art gallery cut open: the picture nearest the pointer tilts off the wall on its cord and the stone turns to look.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.9, 1],
  tour: [[145, 125], [225, 115], [98, 150], null],
  mount,
});
