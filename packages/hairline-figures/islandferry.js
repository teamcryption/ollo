/**
 * Island ferry: a small open-deck ferry lying at a slip, its wheelhouse on
 * the far side, one car aboard and three waiting on the quay under a palm.
 * As the pointer moves toward the ferry the ramp comes down onto the quay
 * and the cars roll aboard one after another. At rest the ramp hangs half
 * lowered, bright. The slider is how much of the queue is let on.
 *
 * The pattern: one continuous input driving a short sequence (a spring).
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

const REST = 0.045, HUL = 134, KC = 0.42, CW = 33, CY = 14, DZ = 10, GO = [107.5, 108, 108.5];
const FROM = [-42, -74, -106];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const K = kit(svg, 1.42, [[-112, 50, -6], [HUL + 12, -22, -6], [-112, -24, -6], [HUL + 12, 50, -6], [20, -10, 62]], 170), { P, g, grp, line, box, post, fy, fx, limb, shift, pts } = K;
  box(g, -116, -26, HUL + 12, 54, -6, 0, 12, 2);
  // ripples on the water
  const wave = (x, y, l) => { const r = []; for (let i = 0; i <= 12; i++) r.push(P(x + (l * i) / 12, y + 1.3 * Math.sin((i / 12) * Math.PI * 4), 0)); return open(r); };
  line(g, wave(12, 47, 30) + wave(62, 49, 24) + wave(104, 46, 22) + wave(96, -20, 26));
  // the quay, its lane line, the palm and the ticket hut
  box(g, -112, -22, -14, 42, 0, DZ, 7, 1.6);
  line(g, [0, 1, 2, 3, 4].map((i) => seg(P(-104 + i * 18, 34, DZ), P(-95 + i * 18, 34, DZ))).join(""));
  box(g, -52, -18, -30, -2, DZ, DZ + 20);
  line(g, fy(-2, -49, DZ + 9, -40, DZ + 16) + fy(-2, -37, DZ, -32, DZ + 15));
  box(g, -55, -20, -27, 2, DZ + 20, DZ + 23, 2);
  line(g, limb([[-84, -10, DZ], [-82, -10, DZ + 18]], 1.7), ""); line(g, limb([[-82, -10, DZ + 18], [-77, -10, DZ + 37]], 1.4), "");
  const [hx, hy] = P(-77, -10, DZ + 39);
  for (const [dx, dy] of [[-16, -9], [17, -10], [-24, 1], [25, 0], [-17, 13], [18, 12], [1, 16]]) {
    const n = Math.hypot(dx, dy), bx = (-dy / n) * 5, by = (dx / n) * 5, m = [hx + dx * 0.55, hy + dy * 0.55 - 6], s = by > 0 ? -1 : 1;
    line(g, poly(fillet([[hx, hy], [m[0] + bx * s * 0.6, m[1] + by * s * 0.6], [hx + dx * 1.1, hy + dy * 1.1 + 2], [m[0] - bx * s * 0.5, m[1] - by * s * 0.5]], [0.5, 8, 1, 8], 5)), "");
  }
  // the hull: a blunt stern at the slip, the bow drawn in, and the well of the car deck
  const plan = (o, b) => fillet([[o, -5 + o], [108, -5 + o], [HUL - b, 8], [HUL - b, 20], [108, 33 - o], [o, 33 - o]], [2, 12, 7, 7, 12, 2], 5);
  const hul = solid(g);
  hul.sil.setAttribute("d", poly(hull(plan(3, 5).map(([x, y]) => P(x, y, 0)).concat(plan(0, 0).map(([x, y]) => P(x, y, DZ))))));
  hul.cr.setAttribute("d", open(plan(0, 0).filter(([x, y]) => x + y > 27).map(([x, y]) => P(x, y, 6))));
  box(g, 2, -5, 106, -2, DZ, DZ + 7, 1, 0.5);
  // the wheelhouse stands on legs over the far side
  box(g, 44, -8, 76, 1, DZ, DZ + 25);
  line(g, fy(1, 48, DZ, 54, DZ + 14) + [60, 68].map((x) => poly(circ(2.4, 20).map((q) => P(x + q.u, 1, DZ + 12 + q.v)))).join(""));
  box(g, 41, -11, 81, 5, DZ + 25, DZ + 27.5, 2);
  box(g, 46, -8, 74, 3, DZ + 27.5, DZ + 41);
  line(g, [48, 57, 66].map((x) => fy(3, x, DZ + 32, x + 6.6, DZ + 38)).join("") + fx(74, -6, DZ + 32, 1, DZ + 38));
  box(g, 43, -10, 77, 5, DZ + 41, DZ + 43.5, 2);
  post(g, 52, -4, 3.4, DZ + 43.5, DZ + 53, 0.8);

  const work = grp(), ramp = solid(work), cars = [];
  ramp.sil.classList.add("hi");
  const auto = (x) => { const el = grp(work); return { x, el, sils: car(K, el, (l, w, z) => [x + l, CY - 7 + w, DZ + z], KC, CW) }; };
  for (const x of FROM) cars.push(auto(x));
  const aboard = auto(96);
  // the near bulwark and the bow rail
  box(g, 2, 30, 106, 33, DZ, DZ + 7, 1, 0.5);
  line(g, fy(33, 12, DZ - 6, 30, DZ - 2, 1.8) + fy(33, 76, DZ - 6, 94, DZ - 2, 1.8));

  const ease = (t) => t * t * (3 - 2 * t), LEN = 24;
  let last = NaN, down = null;
  const drop = (t) => clamp(t / 0.22, 0, 1), roll = (t, k) => ease(clamp((t - 0.22 - k * 0.14) / 0.5, 0, 1));
  function draw(t) {
    if (t === last) return;
    last = t;
    const th = (1 - drop(t)) * 1.35, c = Math.cos(th), s = Math.sin(th), y0 = 1, y1 = 27;
    const pt = (l, h, y) => P(1 - l * c + h * s, y, DZ + l * s + h * c);
    const end = (y) => [pt(0, 0, y), pt(LEN, 0, y), pt(LEN, 2, y), pt(0, 2, y)];
    ramp.sil.setAttribute("d", poly(fillet(hull(end(y0).concat(end(y1))), [1, 1, 1, 1, 1, 1, 1, 1], 3).filter((q) => q[0] === q[0])));
    ramp.cr.setAttribute("d", [0.25, 0.5, 0.75].map((f) => seg(pt(LEN * f, 2, y0 + 3), pt(LEN * f, 2, y1 - 3))).join(""));
    cars.forEach((e, k) => shift(e.el, roll(t, k) * GO[k], 0, 0));
    const d = drop(t) > 0.97;
    if (d !== down) {
      down = d;
      const q = [cars[2].el, cars[1].el, cars[0].el];
      (d ? [ramp.g, ...q] : [...q, ramp.g]).concat(aboard.el).forEach((el) => work.appendChild(el));
    }
  }
  const sp = spring(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 1e4) / 1e4); return m; });
  bag.add(L.unregister);

  const xa = P(-112, 42, 0)[0], xb = P(HUL, 8, 0)[0];
  function aim(p) {
    const on = p && p[0] > xa - 6 && p[0] < xb + 10 && p[1] > 30 && p[1] < 300;
    sp.t = on ? clamp(((p[0] - xa) / (xb - xa)) * 1.25 - 0.1, 0, 1) * max : REST;
    const n = cars.filter((_, k) => roll(sp.t, k) > 0.5).length;
    ramp.sil.classList.toggle("hi", n === 0);
    cars.forEach((e, k) => e.sils.forEach((s) => s.classList.toggle("hi", n > 0 && k === n - 1)));
    read.textContent = on ? n + 1 + (n ? " cars" : " car") : "rest";
    L.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "islandferry",
  means: "A small car ferry at its slip: the ramp comes down on the quay and the waiting cars roll aboard one by one.",
  rules: [1, 3, 5, 8],
  range: [0.7, 1, 1],
  tour: [[150, 150], [220, 190], [303, 205], null],
  mount,
});
