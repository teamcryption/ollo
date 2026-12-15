/**
 * Attic room: the top of a house cut open under its pitched roof, with a bed
 * against the gable, a trunk under the slope and a roof window. The pointer's
 * x opens it up: the loft ladder drops from the floor's edge to the ground,
 * and the window turns on its middle. At rest both are part way, the ladder
 * bright. The slider is how wide the window turns.
 *
 * The pattern: two parts turning on hinges, driven by the pointer's x (a spring).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, lying barrels, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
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
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // a circle standing on the plane y = y, or on x = x
  const oy = (y, x, z, r) => circ(r, 28).map((q) => P(x + q.u, y, z + q.v));
  const ox = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  // the [x, z] under a screen point on the standing plane y = y
  const onY = (p, y) => {
    const x = (p[0] - C.ox) / C.S / Math.SQRT1_2 + y, q = P(x, y, 0), u = P(x, y, 1);
    return [x, (p[1] - q[1]) / (u[1] - q[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, front, g, line, box, post, pts, fy, fx, top, oy, ox, onY, shift };
}

const W = 96, D = 80, LOW = -32, KNEE = 18, RY = 40, RZ = 76, LEN = 36.5, DOWN = 60, REST = 0.26;
const SL = Math.hypot(RY, RZ - KNEE), UY = RY / SL, UZ = (RZ - KNEE) / SL;
const X0 = 24, X1 = 76, S0 = 11, S1 = 57, SM = 34;

/** A convex polygon cut by another, both in screen points. */
function clip(q, by) {
  let out = q;
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const way = Math.sign(turn(by[0], by[1], by[2]));
  by.forEach((a, i) => {
    const b = by[(i + 1) % by.length], now = out;
    out = [];
    now.forEach((p, k) => {
      const n = now[(k + 1) % now.length], d = way * turn(a, b, p), e = way * turn(a, b, n);
      if (d >= 0) out.push(p);
      if (d * e < 0) { const t = d / (d - e); out.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); }
    });
  });
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const { P, g, line, box, post, pts, fy, fx, ox } = kit(svg, 1.66, [[-8, D + 8, LOW - 4], [W + 40, -8, LOW - 4], [W + 40, D + 8, LOW - 4], [-4, RY, RZ + 3], [-4, -4, KNEE]]);
  // the ground, and the storey under the attic with its door and window
  box(g, -8, -8, W + 40, D + 8, LOW - 4, LOW, 4, 1.6);
  box(g, -4, -4, W, D, LOW, 0, 1.2, 1.4);
  line(g, fy(D, 14, LOW, 28, -8), ""); line(g, fy(D, 16.5, LOW + 12, 25.5, -10.5));
  for (const x of [42, 68]) { line(g, fy(D, x, -22, x + 16, -8), ""); line(g, seg(P(x + 8, D, -22), P(x + 8, D, -8)) + seg(P(x, D, -15), P(x + 16, D, -15))); }

  // the gable, and the back slope of the roof with its rafters
  const gable = [[0, 0], [0, KNEE], [RY, RZ], [D, KNEE], [D, 0]];
  line(g, poly(hull([-4, 0].flatMap((x) => gable.map(([y, z]) => P(x, y, z))))), "sil");
  line(g, open(pts([[0, D, 0], [0, D, KNEE], [0, RY, RZ]])) + poly(ox(0, RY, 50, 9)) + seg(P(0, RY - 9, 50), P(0, RY + 9, 50)) + seg(P(0, RY, 41), P(0, RY, 59)));
  const on = (x, s, d = 0) => P(x, UY * s + UZ * d, KNEE + UZ * s - UY * d);
  line(g, poly([P(0, 0, 0), P(W, 0, 0), P(W, 0, KNEE), P(0, 0, KNEE)]), "");
  line(g, poly([on(0, 0), on(W, 0), on(W, SL), on(0, SL)]), "sil");
  line(g, [11, 86].map((x) => seg(on(x, 0), on(x, SL))).join("") + seg(on(50, 0), on(50, S0 - 2.5)) + seg(on(50, S1 + 2.5), on(50, SL)));
  line(g, poly(pts([[W, -4, 0], [W, 0, 0], [W, 0, KNEE], [W, RY, RZ], [W, RY - 2, RZ + 3.4], [W, -4, KNEE + 2]])), "sil");

  // the roof window: its opening, the half that swings out behind, the half that swings in
  const hole = [on(X0, S0), on(X1, S0), on(X1, S1), on(X0, S1)];
  line(g, poly([on(X0 - 2.5, S0 - 2.5), on(X1 + 2.5, S0 - 2.5), on(X1 + 2.5, S1 + 2.5), on(X0 - 2.5, S1 + 2.5)]), "");
  line(g, poly(hole), "");
  const out = line(g, "", "lo"), sash = line(g, "", "sil"), pane = line(g, "");

  // under the roof: the trunk, the bed, a rug
  box(g, 62, 9, 88, 25, 0, 10, 1.2, 0.8);
  const lid = (x) => [[9, 10], [10, 14], [13, 16.4], [21, 16.4], [24, 14], [25, 10]].map(([y, z]) => P(x, y, z));
  line(g, poly(hull(lid(62).concat(lid(88)))), "");
  line(g, open(lid(67)) + open(lid(83)) + seg(P(62, 25, 10), P(88, 25, 10)) + fy(25, 73, 7, 77, 12));
  line(g, poly(ringAt(P, disc(72, 50, 15, 48), 0)) + poly(ringAt(P, disc(72, 50, 11.5, 48), 0)));
  box(g, 1, 30, 4, 66, 0, 24, 1.4, 0.8);
  box(g, 4, 32, 52, 64, 2, 8, 2, 0.8);
  box(g, 4, 32.5, 51, 63.5, 8, 14, 4, 1.4);
  box(g, 6, 36, 17, 60, 14, 18, 4, 1.6);
  box(g, 21, 31.6, 52.4, 64.4, 6, 16, 3.6, 1.4);
  line(g, open(pts([[28, 33, 16], [28, 64.4, 16], [28, 64.4, 7]])));
  // the night stand and its lamp
  box(g, 2, 69, 12, 78, 0, 11, 1.2, 0.7);
  line(g, seg(P(7, 73.5, 11), P(7, 73.5, 17)), "nf");
  line(g, poly(hull(ringAt(P, disc(7, 73.5, 4.6), 16).concat(ringAt(P, disc(7, 73.5, 2.6), 23)))), "");

  // the loft ladder: far rail, treads, near rail, hinged on the floor's edge
  const LY = [26, 52], rails = [line(g, "", "sil")], treads = [1, 2, 3, 4, 5].map(() => line(g, "", ""));
  rails.push(line(g, "", "sil"));
  rails.forEach((r) => r.classList.add("hi"));

  const sp = spring(REST);
  let last = "";
  function draw(t) {
    const key = t.toFixed(4) + wide;
    if (key === last) return;
    last = key;
    const a = (t * DOWN * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const l = (y, d, n) => P(W + d * c + n * s, y, -1 - d * s + n * c);
    rails.forEach((r, k) => r.setAttribute("d", poly(fillet([l(LY[k], 0, 1.6), l(LY[k], LEN, 1.6), l(LY[k], LEN, -1.6), l(LY[k], 0, -1.6)], [1, 1, 1, 1], 3))));
    treads.forEach((r, k) => { const d = 3.5 + k * 7; r.setAttribute("d", poly([l(LY[0], d, 1), l(LY[1], d, 1), l(LY[1], d + 2.6, 1), l(LY[0], d + 2.6, 1)])); });
    const b = (t * wide * Math.PI) / 180, cb = Math.cos(b), sb = Math.sin(b);
    const w = (x, d) => on(x, SM + d * cb, d * sb);
    const face = (i, lo, hi) => [w(X0 + i, lo), w(X1 - i, lo), w(X1 - i, hi), w(X0 + i, hi)];
    const back = clip(face(0.8, S0 - SM + 0.8, 0), hole);
    out.setAttribute("d", back.length > 2 ? poly(back) : "");
    sash.setAttribute("d", poly(face(0.8, 0, S1 - SM - 0.8)));
    pane.setAttribute("d", poly(face(3.4, 1.6, S1 - SM - 3.4)));
  }
  draw(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(L.unregister);
  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 200, 0, 1) : REST;
    read.textContent = p ? Math.round(sp.t * DOWN) + "°" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; L.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "atticroom",
  means: "An attic bedroom cut open under its roof: the pointer drops the loft ladder to the ground and turns the roof window open.",
  rules: [1, 3, 5, 6],
  range: [55, 80, 90],
  tour: [[110, 170], [200, 120], [300, 210], null],
  mount,
});
