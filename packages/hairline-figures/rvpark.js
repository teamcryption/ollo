/**
 * RV park: three pitches side by side, a motorhome, a round silver trailer
 * and a teardrop with a fire pit before it. Each has an awning on a roller,
 * and the awnings roll out toward the pointer, the nearest furthest. At rest
 * they are out by uneven bits, the trailer's bright. The slider is how far
 * they roll.
 *
 * The pattern: a falloff along a row, one spring per part; the pitch is picked
 * by its fixed screen x.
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
// each awning: its ends along the pitch, the height of its roller, how far it rests
const A = [[10, 44, 24, 4], [72, 108, 22, 9], [130, 156, 17, 5]], F = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, fy, path, face, block, ext } = kit(svg, 1.8, [[-6, 72, -4], [168, -8, -4], [168, 72, -4], [-6, -8, 0], [20, 10, 38]], 166);
  let reach = value;
  box(g, -6, -8, 168, 72, -4, 0, 5, 1.4);
  // pines between the pitches
  const pine = (x, y, k) => {
    cyl(g, x, y, 1.2, 0, 8);
    for (const [r, z, h] of [[9, 7, 16], [7.4, 15, 15], [5.4, 23, 14]]) line(g, poly(fillet(hull(circ(r * k, 30).map((q) => P(x + q.u, y + q.v, z * k)).concat([P(x, y, (z + h) * k)])), Array(99).fill(0.5), 2)), "sil");
  };
  const wheel = (x, r, y = F) => { for (const [k, c] of [[r, "sil"], [r * 0.5, ""]]) line(g, poly(circ(k, 28).map((q) => P(x + q.u, y + 0.6, r + q.v))), c); };
  const win = (x0, z0, x1, z1, r = 1.4) => line(g, fy(F, x0, z0, x1, z1, r), "");
  pine(2, 0, 0.95);
  pine(64, -1, 1.05);
  pine(119, -1, 0.9);
  // the motorhome: cab, body, the bunk over the cab
  ext(g, [[44, 4], [61, 4], [61, 12], [56, 14.5], [52, 21], [44, 21]], 12, F - 1, 1.4);
  line(g, face([[56.6, 14, 14.6], [56.6, F - 3, 14.6], [53, F - 3, 20.4], [53, 14, 20.4]], 1), "");
  line(g, fy(F - 1, 46, 13.4, 52, 19.4, 1), "");
  ext(g, [[2, 4], [47, 4], [47, 30], [2, 30]], 10, F, 2.2);
  ext(g, [[40, 20.5], [57, 20.5], [59, 24], [56, 30], [40, 30]], 10, F, 1.6);
  win(51, 23, 55.5, 27.6, 1);
  box(g, 8, 16, 18, 25, 30, 32.5, 1);
  line(g, fy(F, 14, 5.5, 22, 22), "sil"); win(16, 13, 20, 19.6, 1); win(26, 12, 40, 20); win(5, 13, 11, 20);
  line(g, path([3, F, 8.5], [14, F, 8.5])); line(g, path([22, F, 8.5], [46, F, 8.5]));
  wheel(9, 4.2); wheel(53, 4.2, F - 1);
  // the silver trailer: a round loaf with ribs
  box(g, 110, 20, 120, 22, 4, 5.6, 0.6, 0);
  ext(g, [[66, 5], [112, 5], [114, 16], [109, 27], [71, 27], [64, 16]], 11, F, 8.5, 1.6);
  for (const x of [75, 103]) line(g, path([x, F, 5.6], [x, F, 25.4], [x, 12, 26.8]));
  line(g, fy(F, 78, 6.4, 86, 22, 2), "sil"); win(80, 14, 84, 19.6, 1.4); win(90, 12, 101, 19.4, 2.6); win(67.6, 12.4, 73, 19, 2.4); win(105, 12.4, 110.4, 19, 2.4);
  wheel(91, 3.6); wheel(99, 3.6);
  // the teardrop
  box(g, 155, 21, 164, 23, 3.4, 4.8, 0.6, 0);
  ext(g, [[124, 4], [156, 4], [159, 11], [155, 19.5], [146, 22], [135, 19]], 13, F, 5, 1.2);
  line(g, fy(F, 141, 5.6, 149.6, 18, 2.4), "sil"); win(143, 11, 147.6, 16, 1.8); win(152, 9.6, 156, 15, 1.8);
  wheel(135, 4.6);

  const tops = A.map(([x0, x1, z, r], k) => {
    const gr = mk("g", {}, g);
    return { x0, x1, z, r, k, sx: P((x0 + x1) / 2, F + 8, z)[0], legs: line(gr, "", "nf sil"), top: line(gr, "", "sil"), rib: line(gr, ""), val: line(gr, "", "sil"), out: spring(r), last: NaN };
  });
  // the fire pit, a ring of stones with logs, and two camp stools; a table for the motorhome
  cyl(g, 120, 58, 7, 0, 3.4);
  line(g, poly(circ(4.8, 28).map((q) => P(120 + q.u, 58 + q.v, 3.4))), "");
  for (const s of [1, -1]) line(g, block([[117, 58 - s * 3, 4], [123, 58 + s * 3, 5.4], [117, 58 - s * 3, 5.6], [123, 58 + s * 3, 7]], 1), "sil");
  for (const [w, h] of [[3, 13], [1.5, 7]]) line(g, poly(fillet([P(120 - w, 58 + w, 6), P(120 - w * 0.9, 58 + w * 0.9, 6 + h * 0.4), P(120, 58, 6 + h), P(120 + w, 58 - w, 6 + h * 0.45), P(120 + w * 0.7, 58 - w * 0.7, 5.6)], [3, 2, 0.5, 2, 3], 4)), h > 8 ? "sil" : "");
  for (const [x, y] of [[104, 62], [137, 61]]) cyl(g, x, y, 4, 0, 6);

  const draw = (o) => {
    const { x0, x1, z } = o, y = F + 1.5 + o.out.x, e = z - o.out.x * 0.16, n = 5, w = (x1 - x0) / n;
    o.legs.setAttribute("d", path([x0 + 1, y - 0.6, e], [x0 + 1, y - 0.6, 0]) + path([x1 - 1, y - 0.6, e], [x1 - 1, y - 0.6, 0]));
    o.top.setAttribute("d", face([[x0, F, z], [x1, F, z], [x1, y, e], [x0, y, e]], 0.8));
    o.rib.setAttribute("d", Array.from({ length: n - 1 }, (_, i) => path([x0 + w * (i + 1), F, z], [x0 + w * (i + 1), y, e])).join(""));
    // the scalloped valance hanging from the roller
    const v = [[x0, y, e], [x1, y, e]];
    for (let i = n; i > 0; i--) for (let j = 0; j <= 6; j++) v.push([x0 + w * (i - j / 6), y, e - 2 - 1.8 * Math.sin(j * Math.PI / 6)]);
    o.val.setAttribute("d", poly(v.map((q) => P(...q))));
  };
  const B = register(stage, (dt) => {
    let m = false;
    for (const o of tops) { if (stepS(o.out, dt)) m = true; if (o.out.x !== o.last) { o.last = o.out.x; draw(o); } }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    const d = tops.map((o) => p ? Math.abs(p[0] - o.sx) : 0), act = p ? d.indexOf(Math.min(...d)) : 1;
    tops.forEach((o, k) => {
      const max = k === 2 ? 23 : 33;
      o.out.t = p ? Math.max(2, max * reach * Math.max(0.1, 1 - (d[k] - d[act]) / 260)) : o.r;
      for (const q of [o.top, o.val]) q.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round(tops[act].out.t * 10) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "rvpark",
  means: "An RV park with three pitches: the awnings roll out toward the pointer, the nearest one furthest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.95, 1],
  tour: [[110, 140], [200, 190], [270, 220], null],
  mount,
});
