/**
 * Apartment balcony: a slab hung on the building's wall, with a railing, a
 * bistro table and two chairs, planters, and a sliding glass door into the
 * flat. The pointer draws the door along its track, over the fixed pane, and
 * shows the room behind it: a sofa, a lamp and a picture. At rest it stands a
 * hand's width open, bright. The slider is how quickly the door follows.
 *
 * The pattern: one part on a slide, following the pointer's x on the wall's
 * plane (a spring).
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

const W = 120, D = 64, H = 68, A = 8, M = 53, Z = 98, ZT = 58, MAX = 43, REST = 5, RAIL = 23;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, post, pts, fy, fx, oy, onY, shift } = kit(svg, 1.9, [[-6, 0, H], [W + 6, -6, H], [0, D, -6], [W, D, -6], [W + 6, 0, -34], [0, D, RAIL]]);
  // the building's wall, running on below the slab, and a bracket under it
  box(g, -6, -6, W + 6, 0, -34, H, 0.8, 0.8);
  line(g, poly(pts([[W - 8, 0, -6], [W - 8, 24, -6], [W - 8, 0, -26]])) , "");

  // the opening and the room behind it: floor, far wall, sofa, lamp, picture
  const round = (q, r) => fillet(q, q.map(() => r), 4), w = (x, z) => P(x, 0, z);
  line(g, fy(0, A - 2, 0, Z + 2, ZT + 2), "sil");
  line(g, fy(0, A, 0.6, Z, ZT, 0.5), "");
  line(g, seg(w(A, 12), w(M, 12)) + seg(w(A, 12), w(A, 12)));
  line(g, fy(0, 26, 35, 47, 52), ""); line(g, fy(0, 29, 38, 44, 49));
  line(g, seg(w(15.5, 5), w(15.5, 36)) + seg(w(11.5, 5), w(19.5, 5)), "nf");
  line(g, poly(round([w(10, 34), w(21, 34), w(18.5, 45), w(12.5, 45)], 1.6)), "");
  line(g, fy(0, 25, 12, 52.5, 26, 2.8), ""); line(g, fy(0, 23, 5, 52.5, 14, 2), "");
  line(g, fy(0, 22, 4, 28, 19, 2.4), ""); line(g, seg(w(41, 14), w(41, 25)) + seg(w(41, 6), w(41, 13)));
  line(g, poly(round([w(29, 14.5), w(37, 14.5), w(37, 22), w(29, 22)], 1.6)), "");

  // a pane: its frame, its glass and two glints
  const pane = (p, x0, x1, y) => {
    const s = box(p, x0, y - 1.4, x1, y, 0.8, ZT - 0.4, 0.5, 0.4);
    line(p, fy(y, x0 + 3, 4, x1 - 3, ZT - 3.4, 0.6), "");
    const q = (x, z) => P(x, y, z);
    line(p, seg(q(x0 + 9, 24), q(x0 + 21, 44)) + seg(q(x0 + 15, 24), q(x0 + 23, 37.4)));
    return s;
  };
  pane(g, M - 1.5, Z - 0.4, 0.2);
  // the slab, its tiles, the door's track
  box(g, 0, 0, W, D, -6, 0, 1.6, 1.4);
  line(g, [24, 48, 72, 96].map((x) => seg(P(x, 4, 0), P(x, D - 2, 0))).join("") + [22, 43].map((y) => seg(P(2, y, 0), P(W - 2, y, 0))).join(""));
  line(g, seg(P(A - 2, 3.4, 0), P(Z + 2, 3.4, 0)));
  const door = mk("g", {}, g), leaf = pane(door, A, M + 1, 2.6);
  line(door, fy(2.6, A + 0.9, 21, A + 2.3, 32, 0.6), "");
  leaf.sil.classList.add("hi");

  // a wall lamp, a tall pot with leaves
  box(g, 106, 0, 112, 5, 45, 54, 1.4, 0.8);
  const leafOf = (x, y, z, dx, dz, t) => line(g, poly(hull([P(x, y, z), ...oy(y, x + dx * 0.6, z + dz * 0.62, t), P(x + dx, y, z + dz)])), "");
  const pot = (x, y, r0, r1, h) => line(g, poly(hull([...ringAt(P, disc(x, y, r0), 0), ...ringAt(P, disc(x, y, r1), h)])), "sil") && line(g, poly(ringAt(P, disc(x, y, r1 - 1.2), h)));
  pot(106, 15, 4.6, 6.6, 12);
  for (const [dx, dz, t] of [[-13, 17, 2], [13, 16, 2], [-8, 24, 2.3], [8, 23, 2.3], [0, 28, 2.6], [-11, 9, 1.8], [11, 8, 1.8]]) leafOf(106, 15, 12, dx, dz, t);

  // the railing: posts, balusters, a top rail
  const bar = (p, a, b) => { const s = box(p, Math.min(a[0], b[0]) - 1.1, Math.min(a[1], b[1]) - 1.1, Math.max(a[0], b[0]) + 1.1, Math.max(a[1], b[1]) + 1.1, RAIL - 2, RAIL, 0.6, 0.5); return s; };
  const bal = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n; return seg(P(x, y, 0), P(x, y, RAIL - 2)); }).join("");
  const NW = [2.5, 2], SW = [2.5, D - 2.5], SE = [W - 2.5, D - 2.5], NE = [W - 2.5, 2];
  line(g, bal(NW, SW, 9)); bar(g, NW, SW);

  // the bistro set: a chair, the round table, a chair facing it
  const chair = (x, y, s) => {
    const legs = [[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([a, b]) => seg(P(x + a, y + b, 0), P(x + a, y + b, 11))).join("");
    line(g, legs, "nf");
    const back = () => { line(g, fx(x + s * 5.5, y - 5.5, 15, y + 5.5, 26, 2), ""); line(g, [-2.4, 2.4].map((d) => seg(P(x + s * 5.5, y + d, 15.5), P(x + s * 5.5, y + d, 25.5))).join("") + seg(P(x + s * 5.5, y - 4.5, 12), P(x + s * 5.5, y - 4.5, 15)) + seg(P(x + s * 5.5, y + 4.5, 12), P(x + s * 5.5, y + 4.5, 15))); };
    if (s < 0) back();
    box(g, x - 6, y - 6, x + 6, y + 6, 11, 13, 2.4, 0.8);
    if (s > 0) back();
  };
  chair(20, 33, -1);
  post(g, 43, 34, 6, 0, 1.4, 1); post(g, 43, 34, 1, 1.4, 17, 0); post(g, 43, 34, 12, 17, 19, 1);
  post(g, 37, 36, 1.8, 19, 22.4, 0.6); post(g, 48, 32, 1.8, 19, 22.4, 0.6);
  chair(66, 34, 1);

  // the long planter in the corner, full of round shrubs
  box(g, 86, 42, 114, 54, 0, 10, 1.4, 1);
  const shrub = (x, y, z, r) => { const c = P(x, y, z), k = Math.SQRT1_2 * 1.9; const ring = (q, a0, a1) => Array.from({ length: 25 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 24; return [c[0] + q * k * Math.cos(a), c[1] + q * k * Math.sin(a)]; }); line(g, poly(ring(r, 0, Math.PI * 2)), ""); line(g, open(ring(r * 0.62, -1.3, 0.5))); };
  shrub(93, 48, 11.5, 6); shrub(100, 48, 12.5, 6.6); shrub(107, 48, 11.5, 6);

  line(g, bal(NE, SE, 9)); bar(g, NE, SE);
  line(g, bal(SW, SE, 18)); bar(g, SW, SE);

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), sp = spring(REST, opt(value));
  let last = NaN;
  const draw = () => { if (sp.x !== last) { last = sp.x; shift(door, last, 0, 0); } };
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(L.unregister);
  function aim(p) {
    sp.t = p ? clamp(onY(p, 2.6)[0] - A - 4, 0, MAX) : REST;
    read.textContent = p ? Math.round(sp.t * 3) + " cm" : "rest";
    L.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(sp, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "balconyplan",
  means: "An apartment balcony with a bistro set and planters: the pointer slides the glass door open and shows the room behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 110], [185, 130], [215, 150], null],
  mount,
});
