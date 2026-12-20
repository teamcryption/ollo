/**
 * Plane cabin: a slice of an airliner's fuselage with its near wall and roof
 * cut away: three rows of paired seats, windows, and the overhead bins. The
 * pointer picks a row by where it stands: its seats recline and its bin
 * swings open, the rows beside it follow a little, staggered. At rest the
 * middle row leans back under its open bin, bright. The slider is the stagger.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, profiles run along x or y, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const round = (pr, r) => fillet(pr, pr.map(() => r), 4);
  // a convex profile [y, z] run along x, or [x, z] run along y: its silhouette and its near face
  const runX = (s, pr, x0, x1, r = 1) => {
    const q = round(pr, r), at = (x) => q.map(([y, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(x0).concat(at(x1)))), crease: poly(at(x1)) });
    return s;
  };
  const runY = (s, pr, y0, y1, r = 1) => {
    const q = round(pr, r), at = (y) => q.map(([x, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(y0).concat(at(y1)))), crease: poly(at(y1)) });
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const oy = (y, x, z, r) => circ(r, 32).map((q) => P(x + q.u, y, z + q.v));
  return { C, P, front, g, line, box, post, runX, runY, pts, fy, fx, top, oy };
}

const R = 46, ZC = 46, FL = 30, N = 3, PITCH = 37, L = N * PITCH + 3, FAV = 1;
const LEAN = [36, 15, 5], OPEN = [168, 20, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { P, g, line, box, runY, runX, pts, oy } = kit(svg, 1.86, [[-4, -R, ZC], [-4, R, ZC], [L, R, ZC], [L, 0, 0], [0, 0, 2 * R], [L, -R, ZC], [L, 0, 2 * R]]);
  const at = (x, a, r = R) => [x, r * Math.sin((a * Math.PI) / 180), ZC + r * Math.cos((a * Math.PI) / 180)];
  const arc = (x, a0, a1, r = R) => Array.from({ length: 25 }, (_, i) => P(...at(x, a0 + ((a1 - a0) * i) / 24, r)));

  // the bulkhead with its curtained doorway, then the far wall, the belly and the floor
  line(g, poly(hull(oyz(-4, R).concat(oyz(0, R)))), "sil");
  line(g, poly(oyz(0, R - 3)));
  function oyz(x, r) { return circ(r, 56).map((q) => P(x, q.u, ZC + q.v)); }
  line(g, open(pts([[0, -9, FL], [0, -9, 76], [0, 9, 76], [0, 9, FL]])) + [-5, -1, 3].map((y) => seg(P(0, y, FL), P(0, y, 75))).join(""));
  line(g, poly(arc(0, -40, -112).concat(arc(L, -112, -40))), "sil");
  line(g, poly(hull(arc(0, 104, 200).concat(arc(L, 104, 200)))), "sil");
  line(g, poly(arc(L, 104, 248)), "sil");
  line(g, poly(pts([[0, -42, FL], [L, -42, FL], [L, 43, FL], [0, 43, FL]])), "");
  line(g, seg(P(0, -4, FL), P(L, -4, FL)) + seg(P(0, 7, FL), P(L, 7, FL)) + open(pts([[L, -41, FL - 4], [L, 41, FL - 4]])));
  for (let x = 12; x < L; x += 18.5) line(g, poly(circ(1, 24).map((q) => P(...at(x + q.u * 4.2, -90 + q.v * 8, R - 1)))), "");

  // the bins: a long locker on the wall, its three doors drawn as they swing
  const bins = Array.from({ length: N }, (_, k) => {
    const x0 = k * PITCH + 2, x1 = x0 + PITCH - 1, b = mk("g", {}, g);
    runX(solid(b), [[-40, 67], [-28, 66], [-21, 80], [-29, 80]], x0, x1, 1);
    line(b, poly(pts([[x0 + 2, -27.2, 68], [x1 - 2, -27.2, 68], [x1 - 2, -21.6, 78.4], [x0 + 2, -21.6, 78.4]])), "");
    line(b, poly(pts([[x0 + 6, -27, 68.6], [x0 + 19, -27, 68.6], [x0 + 19, -23, 76], [x0 + 6, -23, 76]])) + seg(P(x0 + 23, -27, 68.6), P(x0 + 23, -23.6, 75)) + seg(P(x0 + 27, -27, 68.6), P(x0 + 27, -23.6, 75)));
    return { x0, x1, door: line(b, "", "sil"), grip: line(b, ""), t: tween(0), last: NaN };
  });

  // the seats, row by row: base, back, cushion, and an arm on the near side
  const rows = Array.from({ length: N }, (_, k) => {
    const x = k * PITCH + 18, r = mk("g", {}, g);
    const backs = [-34, -20, 10, 24].map((y) => {
      box(r, x + 3, y + 2, x + 13, y + 11, FL, 38, 1, 0);
      const s = solid(r), head = line(r, "");
      box(r, x, y, x + 17, y + 13, 37, 43, 2.5, 1.2);
      if (y === -20 || y === 24) box(r, x - 1, y + 12, x + 14, y + 14.5, 48, 50.5, 1, 0.5);
      return { y, s, head };
    });
    return { x, backs, t: tween(0), last: NaN };
  });
  // the cut end's hoop: one ring, its middle left open
  line(g, poly(oyz(L, R)) + poly(oyz(L, R - 2.4).reverse()), "sil");

  function drawRow(r, deg) {
    if (deg === r.last) return;
    r.last = deg;
    const a = ((deg + 6) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    const q = (d, n) => [r.x + 1 - d * s + n * c, 41 + d * c + n * s];
    for (const b of r.backs) {
      runY(b.s, [q(0, 0), q(25, 0), q(25, 5), q(0, 5)], b.y, b.y + 13, 2);
      const h = (d, y) => { const [x, z] = q(d, 5); return P(x, y, z); };
      b.head.setAttribute("d", poly([h(16, b.y + 2.5), h(23, b.y + 2.5), h(23, b.y + 10.5), h(16, b.y + 10.5)]));
    }
  }
  function drawBin(b, deg) {
    if (deg === b.last) return;
    b.last = deg;
    const a = ((deg - 27) * Math.PI) / 180, d = (x, l) => P(x, -21 + l * Math.sin(a), 80 - l * Math.cos(a));
    b.door.setAttribute("d", poly(fillet([d(b.x0 + 0.6, 0), d(b.x1 - 0.6, 0), d(b.x1 - 0.6, 15.5), d(b.x0 + 0.6, 15.5)], [1, 1, 3, 3], 4)));
    b.grip.setAttribute("d", seg(d(b.x0 + 14, 12.6), d(b.x0 + 22, 12.6)));
  }
  const B = register(stage, (_dt, now) => {
    rows.forEach((r) => drawRow(r, tval(r.t, now)));
    bins.forEach((b) => drawBin(b, tval(b.t, now)));
    return rows.concat(bins).some((r) => !tdone(r.t, now));
  });
  bag.add(B.unregister);

  const mids = rows.map((r) => P(r.x + 6, 0, 44)[0]);
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), c = a < 0 ? FAV : a;
    rows.forEach((r, k) => {
      const d = Math.abs(k - c), wait = act === -2 ? 0 : d * stag;
      tset(r.t, LEAN[d] * (a < 0 ? 0.6 : 1), now, wait);
      tset(bins[k].t, OPEN[d], now, wait);
      bins[k].door.classList.toggle("hi", k === c);
    });
    act = a;
    read.textContent = a < 0 ? "rest" : LEAN[0] + "°";
    B.wake();
  }
  setActive(-1);
  const hit = (sx) => mids.reduce((b, m, k) => (Math.abs(m - sx) < Math.abs(mids[b] - sx) ? k : b), 0);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p[0])), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "planecabin",
  means: "A slice of an airliner's cabin: the row under the pointer reclines its seats and its overhead bin swings open.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[130, 130], [200, 170], [270, 200], null],
  mount,
});
