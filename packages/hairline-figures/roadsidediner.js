/**
 * Roadside diner: a long chrome diner with round ends, a band of windows, three
 * steps to its door and a tall bulb-lit sign by the road. The roof tips open
 * toward the pointer, the near end highest, and shows the counter and its row
 * of stools. At rest it is shut and the sign is bright. The slider is how far
 * the roof comes up.
 *
 * The pattern: one rigid lid on two springs, one per end; the pointer is read
 * by screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, rounds, extrusions, roofs, marks on a face. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.8) : null, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v)));
  // world points as an open line, as a rounded face, and as the rounded hull of a solid
  const path = (...q) => open(q.map((a) => P(...a)));
  const soft = (v, r) => poly(fillet(v, Array(v.length).fill(r), 3));
  const face = (q, r = 1.5) => soft(q.map((a) => P(...a)), r);
  const block = (q, r = 2) => soft(hull(q.map((a) => P(...a))), r);
  // a convex outline in x and z, rounded, pulled from y0 to y1
  const ext = (p, prof, y0, y1, r = 2, b = 1) => {
    const v = fillet(prof, Array(prof.length).fill(r), 5), n = v.length, s = solid(p);
    const cx = v.reduce((a, q) => a + q[0], 0) / n, cz = v.reduce((a, q) => a + q[1], 0) / n;
    const ring = v.map((q, i) => {
      const a = v[(i + n - 1) % n], c = v[(i + 1) % n], d = Math.hypot(q[0] - cx, q[1] - cz);
      let nu = c[1] - a[1], nv = a[0] - c[0];
      if (nu * (q[0] - cx) + nv * (q[1] - cz) < 0) { nu = -nu; nv = -nv; }
      return { u: q[0] - (q[0] - cx) / d * b, v: q[1] - (q[1] - cz) / d * b, nu, nv };
    });
    put(s, {
      sil: poly(hull(v.flatMap((q) => [P(q[0], y0, q[1]), P(q[0], y1, q[1])]))),
      crease: open(run(ring, (q) => 0.612 * q.nu + 0.5 * q.nv > 0).map((q) => P(q.u, y1, q.v))),
    });
    return s;
  };
  return { C, P, front, g, line, box, disc, cyl, fy, fx, path, face, block, ext };
}
const X0 = 4, X1 = 112, Y0 = 6, Y1 = 46, R = 20, Z0 = 6, Z1 = 31, LEN = X1 - X0 - 2 * R, SA = -R * Math.PI / 4, SB = LEN + R * Math.PI * 0.75;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, box, cyl, fy, fx, path } = kit(svg, 1.93, [[-8, 66, -4], [136, -8, -4], [136, 66, -4], [-8, -8, 0], [10, 10, 70], [126, 10, 72]], 168);
  // a point s along the visible side: round the left end, down the front, round the right
  const at = (s, z, o = 0) => {
    const a = s < 0 ? s / R : s > LEN ? (s - LEN) / R : 0, cx = X0 + R + clamp(s, 0, LEN);
    return P(cx + (R - o) * Math.sin(a), Y1 - R + (R - o) * Math.cos(a), z);
  };
  const along = (s0, s1, z, o = 0, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(lerp(s0, s1, i / n), z, o));
  const pane = (s0, s1, z0, z1, cls) => line(g, poly(fillet(along(s0, s1, z0, 0, 5).concat(along(s0, s1, z1, 0, 5).reverse()), Array(12).fill(1.6), 3)), cls);

  box(g, -8, -8, 136, 66, -4, 0, 5, 1.4);
  // the body, open on top
  const out = rrect(X0, Y0, X1, Y1, R, 14), inn = rrect(X0 + 2.4, Y0 + 2.4, X1 - 2.4, Y1 - 2.4, R - 2.4, 14);
  line(g, poly(hull(ringAt(P, out, Z0).concat(ringAt(P, out, Z1)))), "sil");
  line(g, poly(ringAt(P, inn, Z1)), "");
  // inside: the back shelf, the counter, the stools
  box(g, 26, 9.5, 90, 13, Z0, 25, 0.8);
  box(g, 22, 18, 94, 24, Z0, 22, 2);
  box(g, 20.5, 16.5, 95.5, 25.5, 22, 24, 3, 1);
  for (const x of [30, 72]) { box(g, x, 18, x + 9, 23, 24, 30, 1.2); }
  for (const x of [50, 58]) cyl(g, x, 21, 2.2, 24, 28);
  for (let x = 28; x < 96; x += 12) { cyl(g, x, 33, 1.2, Z0, 18); cyl(g, x, 33, 4.4, 18, 20.6); }
  // the near wall over them, its plinth and its chrome bands
  line(g, poly(along(SA, SB, 0, 2).concat(along(SA, SB, Z0 + 0.5, 2).reverse())), "sil");
  line(g, poly(along(SA, SB, Z0).concat(along(SA, SB, Z1, 2.4).reverse())), "sil");
  line(g, open(along(SA + 1, SB - 1, Z1 - 0.6)));
  for (const z of [9, 11.5, 14]) line(g, open(along(SA + 1, SB - 1, z)));
  for (const [a, b] of [[-11, 1.5], [3.5, 14.5], [16.5, 27.5], [43.5, 54.5], [56.5, 67], [69, 81], [83, 95], [97, 109]]) pane(a, b, 16, 27.5, "sil");
  // the door and its three steps
  const dx = X0 + R + 29.5;
  for (const [k, z] of [[0, 2], [1, 4], [2, 6]]) box(g, dx - 2, Y1 - 1, dx + 14, Y1 + 15 - k * 5, z - 2, z, 1);
  line(g, fy(Y1, dx, Z0, dx + 12, 28, 1.2), "sil");
  line(g, fy(Y1, dx + 2.4, 11, dx + 9.6, 25.6, 3.4), "");
  for (const x of [dx - 2, dx + 14]) line(g, path([x, Y1 + 14, 2], [x, Y1 + 14, 11], [x, Y1 + 2, 16]), "nf sil");
  // the roof: two rounded tiers
  const tier = (o, r) => [rrect(X0 - o, Y0 - o, X1 + o, Y1 + o, r, 14), rrect(X0 - o + 1.4, Y0 - o + 1.4, X1 + o - 1.4, Y1 + o - 1.4, r - 1.4, 14)];
  const tiers = [[...tier(2.6, R + 2.6), 0, 4], [...tier(-4, R - 4), 4, 7.5], [...tier(-10, R - 10), 7.5, 10]].map((t) => ({ t, s: solid(g) }));
  // the sign by the road, facing it, with a ring of bulbs
  box(g, 124, 8.5, 127, 11.5, 0, 46, 0.8);
  const back = fx(123.6, -4, 42, 24, 70, 14);
  line(g, back, "sil");
  const sign = line(g, fx(127, -4, 42, 24, 70, 14), "sil");
  line(g, fx(127, 2.5, 48.5, 17.5, 63.5, 7.5), "");
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; place(mk("circle", { r: 1.5, class: "dot m" }, g), P(127, 10 + 10.8 * Math.cos(a), 56 + 10.8 * Math.sin(a))); }

  const h = [spring(0), spring(0)];
  let reach = value, last = "";
  const draw = () => {
    const [a, b] = h.map((s) => s.x), key = a.toFixed(2) + "," + b.toFixed(2);
    if (key === last) return;
    last = key;
    const up = (ring, z) => ring.map((q) => P(q.u, q.v, Z1 + z + lerp(a, b, (q.u - X0) / (X1 - X0))));
    for (const { t: [o, i, z0, z1], s } of tiers) put(s, { sil: poly(hull(up(o, z0).concat(up(o, z1)))), crease: open(up(run(i, front), z1)) });
  };
  const B = register(stage, (dt) => { const a = stepS(h[0], dt), b = stepS(h[1], dt); draw(); return a || b; });
  bag.add(B.unregister);
  const L = at(0, Z1)[0] - 30, E = at(LEN, Z1)[0] + 40;
  function aim(p) {
    const k = p ? clamp((p[0] - L) / (E - L), 0, 1) : 0;
    h[0].t = p ? reach * lerp(34, 13, k) : 0;
    h[1].t = p ? reach * lerp(13, 34, k) : 0;
    tiers[0].s.sil.classList.toggle("hi", !!p);
    sign.classList.toggle("hi", !p);
    read.textContent = p ? Math.round(Math.max(h[0].t, h[1].t) * 10) + " cm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "roadsidediner",
  means: "A chrome roadside diner: the roof tips open toward the pointer and shows the counter and its stools.",
  rules: [1, 3, 5, 9],
  range: [0.5, 0.9, 1],
  tour: [[110, 170], [200, 190], [290, 200], null],
  mount,
});
