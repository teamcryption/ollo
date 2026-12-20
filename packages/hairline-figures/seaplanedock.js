/**
 * Seaplane dock: a plank pier on posts running out from a shore with a
 * gabled hut and three pines, and a high-wing floatplane on the water beside
 * it. The pointer's place on the water is where the plane drifts, turning
 * square to the pier as it comes in, its propeller winding round with the
 * distance. At rest it lies off at a slant. The plane, its wing and fuselage, is the bright mark.
 * The slider is how quickly it drifts.
 *
 * The pattern: a continuous drift on one spring; the hit is on the water
 * plane, which never moves.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 66, PX = [-42, -26], SH = -32, IN = 7, OUT = 46, REST = 0.85, YP = 25, rd = Math.PI / 180;
const disc = (u, r, v = 0, w = 0, n = 18) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [u, v + r * Math.cos(a), w + r * Math.sin(a)]; });
const box = (u0, u1, v0, v1, w0, w1) => { const o = []; for (const u of [u0, u1]) for (const v of [v0, v1]) for (const w of [w0, w1]) o.push([u, v, w]); return o; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-W, -W, -5], [W, W, -5], [W, -W, -5], [-W, W, -5], [-30, -56, 46]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d) => mk("path", { class: cls, d: d || "" }, g);
  const bx = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); };
  const H = (pts, r = 1.5) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r))); };
  const face = (pts) => poly(pts.map((p) => P(...p)));

  bx(-W, -W, W, W, -5, 0, 12, 1.6);
  // ripples
  const wave = (x, y, n) => open(Array.from({ length: n * 8 + 1 }, (_, i) => P(x + i * 1.1, y + 1.3 * Math.sin((i / 8) * Math.PI * 2), 0)));
  path("nf lo", wave(34, -18, 2) + wave(-20, 58, 1) + wave(50, -2, 1) + wave(-60, 34, 1) + wave(-60, 4, 1));
  // the shore, its edge wandering, its top a little smaller
  const edge = (k) => fillet([[-62, -62], [62, -62], [62 - k, -40 - k], [38, -32 - k], [4, -38 - k], [-18, SH + 4 - k], [-50, SH + 4 - k], [-62 + k, -38 - k]], [8, 8, 8, 12, 12, 10, 10, 8], 6);
  path("sil", poly(edge(0).map(([x, y]) => P(x, y, 0))));
  path("sil", poly(edge(2).map(([x, y]) => P(x, y, 5))));
  const pine = (x, y, h, r) => {
    const tier = (rr, z0, z1) => { const hh = hull(ringAt(P, circ(rr, 28).map((q) => ({ u: x + q.u, v: y + q.v })), z0).concat([P(x, y, z1)])); path("sil", poly(fillet(hh, hh.map(() => 1.2)))); };
    path("sil", H(box(x - 1.3, x + 1.3, y - 1.3, y + 1.3, 5, 12), 0.5));
    tier(r, 9, 9 + h * 0.5); tier(r * 0.8, 9 + h * 0.27, 9 + h * 0.75); tier(r * 0.58, 9 + h * 0.54, 9 + h);
  };
  pine(-4, -54, 36, 9.5);
  // the hut: a gable end over the pier's head, its ridge running back from it
  const [hx0, hx1, hy0, hy1, hw, hr] = [-48, -20, -60, -38, 19, 31], hm = (hx0 + hx1) / 2;
  path("sil", H(box(hx0, hx1, hy0, hy1, 5, hw).concat([[hm, hy0, hr], [hm, hy1, hr]]), 0.6));
  const dq = (x0, x1, z0, z1) => face([[x0, hy1, z0], [x0, hy1, z1], [x1, hy1, z1], [x1, hy1, z0]]);
  path("nf lo", dq(hm - 4, hm + 4, 5, 18) + dq(hm + 7, hm + 11.5, 10, 16) + dq(hm - 11.5, hm - 7, 10, 16));
  path("sil", H([[hm, hy0 - 2, hr + 1.5], [hm, hy1 + 3, hr + 1.5], [hx1 + 3, hy0 - 2, hw - 1], [hx1 + 3, hy1 + 3, hw - 1], [hm, hy1 + 3, hr - 0.5], [hx1 + 3, hy1 + 3, hw - 3]], 0.8));
  path("sil", H([[hm, hy1 + 3, hr + 1.5], [hm, hy1 + 3, hr - 0.7], [hx0 - 3, hy1 + 3, hw - 1], [hx0 - 3, hy1 + 3, hw - 3.2]], 0.5));
  pine(24, -52, 42, 11); pine(48, -50, 30, 9);
  // the pier: posts, the plank deck, two mooring posts
  for (const y of [-14, 8, 30, 50]) bx(PX[1] - 3, y, PX[1], y + 3, 0, 7, 1, 0.5);
  bx(PX[0] + 1, 50, PX[0] + 4, 53, 0, 7, 1, 0.5);
  bx(PX[0], SH - 2, PX[1], 54, 6, 9, 1.2);
  let pl = ""; for (let y = SH + 5; y < 52; y += 6) pl += seg(P(PX[0] + 1, y, 9), P(PX[1] - 1, y, 9));
  path("nf lo", pl);
  for (const y of [-6, 44]) bx(PX[1] - 4, y, PX[1] - 1, y + 3, 9, 14, 1.2, 0.5);

  const el = {};
  for (const k of ["wake", "stabF", "fin", "floatF", "strutF", "body", "glass", "stabN", "floatN", "strutN", "wing", "wl", "hub", "propA", "propB"]) el[k] = path(/strut|glass|wl|wake/.test(k) ? "nf lo" : "sil");
  el.body.classList.add("hi"); el.wing.classList.add("hi");
  const t = spring(REST, { k: 60 * value, c: 14 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const px = lerp(IN, OUT, t.x), a = (90 - 62 * t.x) * rd, c = Math.cos(a), s = Math.sin(a), Z = 17;
    // u runs to the nose, v to the left of it (so v < 0 is the near side), w up
    const T = ([u, v, w]) => P(px - 6 * t.x + u * c - v * s, YP - 6 * t.x + u * s + v * c, Z + w), set = (k, pts, r = 1) => { const h = hull(pts.map(T)); el[k].setAttribute("d", poly(fillet(h, h.map(() => r)))); };
    const F = Math.cos(a) - Math.sin(a) < -0.0 ? -1 : 1, far = -F, near = F; // which side of the plane is turned to us
    const flt = (v) => disc(-24, 1.6, v, -13).concat(disc(-8, 3.2, v, -14), disc(22, 3.6, v, -14), disc(32, 1.4, v, -12));
    const strut = (v) => open([[16, v, -11], [13, v * 0.3, -3]].map(T)) + open([[-6, v, -11], [-2, v * 0.3, -3]].map(T)) + open([[4, v * 0.45, -3], [6, v * 1.9, 9]].map(T));
    set("floatF", flt(10.5 * far)); set("floatN", flt(10.5 * near));
    el.strutF.setAttribute("d", strut(10.5 * far)); el.strutN.setAttribute("d", strut(10.5 * near));
    set("stabF", box(-38, -29, 0, 14 * far, 2, 3.2)); set("stabN", box(-38, -29, 0, 14 * near, 2, 3.2));
    set("fin", box(-39, -27, -0.6, 0.6, 3, 5).concat(box(-40, -34, -0.6, 0.6, 16, 18)), 2);
    set("body", disc(-39, 1.6, 0, 2.5).concat(disc(-14, 5.4, 0, 1.4), disc(4, 7, 0, 2), disc(20, 6.2, 0, 0.4), disc(26, 4.6)), 1.5);
    el.glass.setAttribute("d", poly([[15, 6.2 * near, 2], [15, 5 * near, 7], [2, 5.4 * near, 8], [2, 7 * near, 2]].map(T)) + seg(T([8, 6.8 * near, 2]), T([8, 5.4 * near, 7.6])));
    set("wing", box(-5, 10, -36, 36, 9, 11), 3);
    el.wl.setAttribute("d", seg(T([-1.5, -34, 11]), T([-1.5, 34, 11])));
    set("hub", disc(26, 2).concat(disc(30, 1)), 0.5);
    const q = 0.7 + t.x * 9;
    ["propA", "propB"].forEach((k, i) => { const cs = Math.cos(q) * (i ? -1 : 1), sn = Math.sin(q) * (i ? -1 : 1), pts = []; for (const [r, w] of [[1.5, 0.7], [7, 1.6], [13, 1.4], [14.5, 0.4]]) for (const m of [-w, w]) for (const u of [27.6, 28.8]) pts.push([u, r * cs - m * sn, r * sn + m * cs]); set(k, pts, 1); });
    el.wake.setAttribute("d", [-10.5, 10.5].map((v) => open([[-27, v - 2.5, -17], [-38, v - 4.5, -17]].map(T)) + open([[-27, v + 2.5, -17], [-38, v + 4.5, -17]].map(T))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    t.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(1 + t.t * 24) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); over = Math.abs(x) > 110 || Math.abs(y) > 110 ? null : clamp((x + 14) / 60, 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { t.k = 60 * v; t.c = 14 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "seaplanedock",
  means: "A seaplane by a wooden pier: it drifts in to where the pointer is on the water, squaring up to the dock as its propeller turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.8],
  tour: [[162, 187], [250, 231], [200, 205], null],
  mount,
});
