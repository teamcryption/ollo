/**
 * Car repair garage: a roller door in one wall and a board of big tools on
 * the other, a tyre stack, a tool chest, and a car held by the arms of a
 * two-post lift over a drain pan. The pointer's height raises the lift: the
 * carriages climb the posts and the car goes up with its wheels hanging. At
 * rest it stands at knee height, bright. The slider is the lift's top.
 *
 * The pattern: one part on a slide, driven by the pointer's height (a spring).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, limbs, extruded profiles, outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const grp = (p = g) => mk("g", {}, p);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }), s = solid(p);
    put(s, prism(P, front, circ(r, 28).map(at), circ(r - b, 28).map(at), z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const soft = (d, r) => fillet(pts(d), d.map(() => r), 4);
  const face = (p, d, r = 1.5, cls = "lo") => line(p, poly(soft(d, r)), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // the outline round two or more world points, each a disc of radius r on screen
  const limb = (d, r) => poly(hull(d.flatMap((q) => { const c = P(...q); return circ(r * S, 20).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, S, front, g, grp, line, box, post, pts, soft, face, fy, fx, top, limb, shift };
}

/** A saloon 70 long and W wide before scaling by k; at(l, w, z) lays it along either axis. Returns its outlines. */
function car(K, p, at, k, W, wheels = true) {
  const q = (l, w, z) => K.P(...at(l * k, w * k, z * k)), path = (d, cls) => K.line(p, d, cls);
  const disc = (l, w, r) => circ(r, 24).map((e) => q(l + e.u, w, 6.6 + e.v));
  const wheel = (l, w) => { path(poly(hull(disc(l, w - 5, 6.6).concat(disc(l, w, 6.6)))), ""); path(poly(disc(l, w, 3.2)), "lo"); };
  if (wheels) { wheel(56, 5); wheel(15, 5); }
  const prof = fillet([[0, 6], [71, 6], [71, 15], [66, 18], [3, 19.5], [0, 17]], [2, 2, 3, 3, 3, 3], 4);
  const sils = [path(poly(hull([0, W].flatMap((w) => prof.map(([l, z]) => q(l, w, z))))), "sil")];
  path(open([q(1.5, W - 1, 18), q(64, W - 1, 16.8), q(69.5, W - 2, 14), q(69.5, 2, 14)]) + seg(q(1, W, 10.5), q(70, W, 10.5)), "nf lo");
  const at2 = (r, z) => r.map((e) => q(e.u, e.v, z));
  sils.push(path(poly(hull(at2(rrect(6, 1.5, 54, W - 1.5, 3), 18).concat(at2(rrect(14, 4, 40, W - 4, 3), 31)))), "sil"));
  const glass = (d) => path(poly(fillet(d.map((e) => q(...e)), d.map(() => 2 * k), 4)), "lo");
  glass([[10, W - 1.8, 19.4], [26, W - 1.8, 19.2], [26, W - 3.8, 29], [16, W - 3.8, 29]]);
  glass([[29, W - 1.8, 19.2], [49, W - 1.8, 18.8], [39, W - 3.8, 29], [29, W - 3.8, 29]]);
  glass([[53, W - 4, 19], [53, 4, 19], [41.5, 6, 29.4], [41.5, W - 6, 29.4]]);
  for (const w of [6, W - 6]) glass([[71, w - 3.4, 10.4], [71, w + 3.4, 10.4], [71, w + 3.4, 14], [71, w - 3.4, 14]]);
  if (wheels) { wheel(56, W + 0.6); wheel(15, W + 0.6); }
  return sils;
}

const W = 112, D = 108, H = 84, T = 4, REST = 12, LO = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const K = kit(svg, 1.72, [[-T, D, -5], [W, -T, -5], [W, D, -5], [-T, -T, H], [-T, D, H], [W, -T, H]]), { P, g, grp, line, box, post, pts, face, fy, fx, limb, shift } = K;
  box(g, -T, -T, W, D, -5, 0, 3, 1.4);
  box(g, -T, -T, W, 0, 0, H, 1, 0.8);
  box(g, -T, -T, 0, D, 0, H, 1, 0.8);
  // the roller door with its drum, half a metre open
  line(g, fy(0, 22, 0, 92, 62), "");
  line(g, [12, 20, 28, 36, 44, 52].map((z) => seg(P(24, 0, z), P(90, 0, z))).join("") + fy(0, 48, 37.5, 66, 42.5, 1.5));
  box(g, 19, 0, 95, 6, 62, 72, 2, 1);

  // the tool wall: an open spanner, a hammer and a saw, drawn large
  const on = (q, r = 1.2) => face(g, q.map(([y, z]) => [0, y, z]), r, "");
  line(g, fx(0, 18, 36, 100, 74, 2), "");
  on([[89, 41], [89, 58], [86, 61], [86, 69], [89.5, 70], [89.5, 64], [93.5, 64], [93.5, 70], [97, 69], [97, 61], [94, 58], [94, 41]], 1);
  on([[72, 41], [72, 59], [64, 59], [64, 68], [80, 68], [83, 62], [80, 59], [76, 59], [76, 41]]);
  on([[58, 54], [58, 69], [48, 69], [24, 58], [24, 53]]);
  line(g, fx(0, 50.5, 58, 55.5, 64.5, 1.5));
  for (const y of [30, 40, 50]) { line(g, fx(0, y - 2, 39, y + 2, 47, 1.6), ""); }

  // the tool chest on castors under the board
  box(g, 4, 66, 22, 98, 3, 30);
  line(g, [6, 12, 18, 24].map((z) => fx(22, 68.5, z, 95.5, z + 4.4)).join(""));
  box(g, 8, 72, 17, 90, 30, 36, 1.4, 0.7);

  // tyres stacked in the corner by the door
  for (const [k, dx, dy] of [[0, 0, 0], [1, 1, 0.6], [2, -0.6, 0], [3, 0.8, 0.8]]) post(g, 100 + dx, 13 + dy, 10, k * 6.6, k * 6.6 + 6.6, 1.8);
  line(g, poly(circ(4.8, 24).map((q) => P(100.8 + q.u, 13.8 + q.v, 26.4))));

  // the lift: a far post, the arms, the car, a near post; a drain pan on the floor
  const X0 = 36, X1 = 92, PY = 56, HP = 70;
  box(g, X0 - 5, PY - 8, X1 + 5, PY + 8, 0, 1.6, 2, 0.8);
  post(g, 64, 74, 9, 0, 3.6, 1.4);
  box(g, X0 - 3, PY - 5, X0 + 3, PY + 5, 1.6, HP, 1);
  const carr = grp();
  box(carr, X0 + 2, PY - 6.5, X0 + 6.5, PY + 6.5, 1, 13, 1, 0.6);
  for (const y of [32, 80]) line(carr, limb([[X0 + 5, PY, 3], [55, y, 3]], 1.5), "");
  for (const y of [32, 80]) line(carr, limb([[X1 - 5, PY, 3], [75, y, 3]], 1.5), "");
  const sils = car(K, carr, (l, w, z) => [45.5 + w, 20 + l, 3 + z], 1, 34);
  sils.forEach((s) => s.classList.add("hi"));
  box(g, X1 - 2.5, PY - 4, X1 + 2.5, PY + 4, 1.6, HP, 1);
  const near = grp();
  box(near, X1 - 4, PY - 5.5, X1 + 4, PY + 5.5, 1, 12, 1, 0.8);
  box(g, X1 - 4, PY - 5.5, X1 + 4, PY + 5.5, HP, HP + 3, 1.4, 0.8);

  const sp = spring(REST);
  let last = NaN;
  function draw(h) { if (h === last) return; last = h; shift(carr, 0, 0, h); shift(near, 0, 0, h); }
  draw(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(L.unregister);
  // the pointer's height, read on a plane that never moves
  const yLo = P(62, 56, 12)[1], yHi = P(62, 56, 70)[1];
  function aim(p) {
    const on = p && Math.abs(p[0] - 200) < 165 && p[1] > 8 && p[1] < 312;
    sp.t = on ? clamp(lerp(LO, max, (yLo - p[1]) / (yLo - yHi)), LO, max) : REST;
    read.textContent = on ? Math.round(sp.t * 5) + " cm" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "garagelift",
  means: "A repair garage with a two-post lift: the pointer's height raises the arms and the car rides up the posts.",
  rules: [1, 3, 5, 8],
  range: [30, 44, 50],
  tour: [[200, 120], [215, 220], [205, 160], null],
  mount,
});
