/**
 * Western saloon: a tall stepped false front on a plain shed, a boardwalk
 * under a porch roof, batwing doors, a hitch rail and a trough. The doors and
 * the upstairs shutters swing open near the pointer, the nearest widest. At
 * rest they stand ajar, each by its own bit, the doors bright. The slider is
 * how wide they swing.
 *
 * The pattern: a falloff over a few openings, one spring each; the hit is the
 * distance to each opening's fixed middle.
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
const F = 56, REST = [20, 8, 26, 14];
// the middle of each opening, half its width, its foot and head: the doors, then the upstairs windows
const OPEN = [[56, 13, 8, 25], [20, 12, 46, 63], [56, 12, 46, 63], [92, 12, 46, 63]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, fy, fx, path, face, block } = kit(svg, 1.84, [[-6, 92, -4], [118, -2, -4], [118, 92, -4], [-6, -2, -4], [56, F, 92]], 166);
  let reach = value;
  box(g, -6, -2, 118, 92, -4, 0, 5, 1.4);
  // the shed behind the front: plank side, low gable
  box(g, 8, 4, 104, F, 0, 46);
  for (const z of [10, 19, 28, 37]) line(g, path([104, 6, z], [104, F - 4, z]));
  for (const y of [14, 34]) { line(g, fx(104, y, 14, y + 11, 32), ""); line(g, path([104, y + 5.5, 14], [104, y + 5.5, 32])); }
  line(g, block([[4, 1, 46], [108, 1, 46], [56, 1, 62], [4, F, 46], [108, F, 46], [56, F, 62], [108, 1, 43], [108, F, 43]], 1.5), "sil");
  line(g, path([107, 2, 46], [107, F, 46]));
  for (const y of [14, 28, 42]) line(g, path([106, y, 46.6], [70, y, 57.6]));
  // the boardwalk, then the false front in three steps, each under a cornice
  box(g, -2, F - 4, 114, 70, 0, 4);
  box(g, 0, F - 4, 112, F, 4, 67);
  box(g, -1.5, F - 5, 113.5, F + 2, 67, 70);
  box(g, 18, F - 4, 94, F, 70, 79);
  box(g, 16.5, F - 5, 95.5, F + 2, 79, 82);
  const arch = (y) => Array.from({ length: 15 }, (_, i) => [56 - 22 * Math.cos(i * Math.PI / 14), y, 82 + 11 * Math.sin(i * Math.PI / 14)]);
  line(g, poly(hull(arch(F - 4).concat(arch(F)).map((q) => P(...q)))), "sil");
  line(g, path(...arch(F).slice(3, 15).map(([x, y, z]) => [56 + (x - 56) * 0.93, y, z - 0.9])));
  line(g, fy(F, 48, 83.6, 64, 89.4, 2.9), "");
  line(g, fy(F, 26, 72.2, 86, 77), "");
  // downstairs: two windows and the doorway
  for (const x of [9, 85]) { line(g, fy(F, x, 11, x + 18, 29), "sil"); line(g, path([x + 9, F, 11], [x + 9, F, 29])); line(g, path([x, F, 20], [x + 18, F, 20])); }
  line(g, fy(F, 41.5, 4, 70.5, 31, 1), "sil");
  line(g, path([41.5, F, 6.4], [67, F, 6.4], [67, F, 31]));
  // upstairs: the sashes the shutters uncover
  for (const [x, w, z0, z1] of OPEN.slice(1)) { line(g, fy(F, x - w, z0, x + w, z1, 1), ""); line(g, path([x, F, z0], [x, F, z1])); line(g, path([x - w, F, 54], [x + w, F, 54])); }

  const leafs = (p) => [0, 1].map(() => ({ s: line(p, "", "sil"), l: line(p, "") }));
  const parts = OPEN.map(([x, w, z0, z1], k) => ({ x, w, z0, z1, k, c: P(x, F, (z0 + z1) / 2), a: spring(REST[k]), leaf: null, last: NaN }));
  parts[0].leaf = leafs(mk("g", {}, g));
  // the porch: posts, roof
  cyl(g, 14, 64, 3.6, 4, 13);
  for (const x of [1, 39, 84, 111]) { box(g, x - 1.2, 65.6, x + 1.2, 68, 4, 40, 0.6, 0); line(g, path([x + 1.2, 68, 33], [x + 6, 68, 39]), "nf sil"); }
  const roof = [[-3, F, 43.5], [115, F, 43.5], [115, 70, 40.5], [-3, 70, 40.5]];
  line(g, block(roof.concat(roof.map(([x, y, z]) => [x, y, z - 2.2])), 1.5), "sil");
  line(g, path([-2, 69, 40.7], [114, 69, 40.7], [114, F, 43.5]));
  for (let x = 12; x < 112; x += 14) line(g, path([x, F + 1, 43.3], [x, 68.4, 40.8]));
  parts.slice(1).forEach((o) => { o.leaf = leafs(mk("g", {}, g)); });
  // the street: a step, the hitch rail, the trough
  box(g, 47, 70, 75, 75, 0, 2);
  for (const x of [8, 38]) box(g, x - 1.4, 82, x + 1.4, 84.8, 0, 14, 0.6, 0);
  line(g, block([[3, 82, 12], [43, 82, 12], [3, 84.8, 12], [43, 84.8, 12], [3, 84.8, 9.6], [43, 84.8, 9.6], [43, 82, 9.6], [3, 82, 9.6]], 1), "sil");
  box(g, 84, 78, 108, 87, 0, 8, 1.5);
  line(g, face([[86, 79.8, 8], [106, 79.8, 8], [106, 85.2, 8], [86, 85.2, 8]], 2), "");

  const swing = (o) => {
    const t = o.a.x * Math.PI / 180;
    o.leaf.forEach(({ s, l }, i) => {
      const d = i ? -1 : 1, hx = o.x - d * o.w, q = (u, z) => [hx + d * u * o.w * Math.cos(t), F + 0.4 + u * o.w * Math.sin(t), z];
      const m = o.z0 + (o.z1 - o.z0) * 0.5, dip = o.k ? 0 : 3.4;
      s.setAttribute("d", face([q(0.02, o.z0), q(0.97, o.z0 + dip * 0.6), q(0.97, o.z1 - dip), q(0.5, o.z1 - dip * 0.4), q(0.02, o.z1 + dip * 0.6)], 1.4));
      l.setAttribute("d", [-5, -2.5, 0, 2.5, 5].map((z) => path(q(0.2, m + z), q(0.8, m + z))).join(""));
    });
  };
  const B = register(stage, (dt) => {
    let m = false;
    for (const o of parts) {
      if (stepS(o.a, dt)) m = true;
      if (o.a.x !== o.last) { o.last = o.a.x; swing(o); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    const d = parts.map((o) => p ? Math.hypot(p[0] - o.c[0], p[1] - o.c[1]) : 0), act = p ? d.indexOf(Math.min(...d)) : 0;
    parts.forEach((o, k) => {
      o.a.t = p ? REST[k] + ((o.k ? 115 : 88) * reach - REST[k]) * Math.max(0.3, 1 - Math.max(0, d[k] - d[act]) / 170) : REST[k];
      for (const { s } of o.leaf) s.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round(parts[act].a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "westernsaloon",
  means: "A western saloon: the batwing doors and the upstairs shutters swing open near the pointer, the nearest widest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.95, 1],
  tour: [[180, 200], [120, 120], [260, 170], null],
  mount,
});
