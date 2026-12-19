/**
 * Brutalist block: a concrete block stepping down in three masses beside a
 * blank stair tower, its front a grid of deep cell windows over an open ground
 * floor. The cells push out of the wall near the pointer. At rest they stand
 * out by uneven bits, one bright. The slider is how far they push.
 *
 * The pattern: a field with a falloff on a wall plane; the hit is on the
 * wall, which never moves.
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
const F = 46, CW = 22, CH = 14, G = 14, MASS = [[0, 5], [44, 3], [88, 1]], FAV = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, fy, fx, path } = kit(svg, 1.64, [[-28, 84, -4], [144, -6, -4], [144, 84, -4], [-28, -6, -4], [-12, 28, 96]], 166);
  let reach = value;
  box(g, -28, -6, 144, 84, -4, 0, 4, 1.4);
  // the stair tower, blank but for its slits, tied to the block by two bridges
  box(g, -22, 24, -8, 44, 0, 94, 2);
  for (const z of [18, 36, 54, 72]) line(g, fy(44, -17, z, -13, z + 11, 1.9), "");
  for (const z of [30, 62]) box(g, -9, 30, 1, 38, z, z + 8, 0.6);
  // the open ground floor: a dark recess and its piers
  line(g, fy(F, 1, 0, 131, G, 0.6), "sil");
  line(g, fx(132, 1, 0, F - 1, G, 0.6), "sil");
  line(g, path([8, F, 6.4], [131, F, 6.4]));
  for (let x = 0; x <= 132; x += 22) box(g, Math.min(x, 128), F - 4, Math.min(x, 128) + 4, F, 0, G, 0.5, 0);
  for (const y of [1, 21]) box(g, 128, y, 132, y + 4, 0, G, 0.5, 0);
  // the masses, far and tall to near and low, with their roof plant
  MASS.forEach(([x, n], k) => {
    const top = G + n * CH;
    box(g, x, 0, x + 44, F, G, top, 1.2, 1);
    line(g, path([x + 4, F - 5, top], [x + 39, F - 5, top], [x + 39, 4, top]));
    if (k === 0) { box(g, 12, 10, 30, 26, top, top + 9, 1.2); cyl(g, 36, 12, 3, top, top + 12); }
    // the bare end wall above the next step: deep vertical slots
    for (let y = 9; y < 40; y += 9) line(g, fx(x + 44, y, Math.max(top - 24, G + 2), y + 4, top - 4, 1), "");
  });
  // a flight of wide steps up to it, and two round trees in a planter
  for (let k = 0; k < 3; k++) box(g, 46, 47, 84, 80 - k * 6, k * 1.8, k * 1.8 + 1.8, 0.8);
  box(g, -22, 66, 14, 78, 0, 5, 1.4);
  for (const [x, r] of [[-12, 11], [5, 8]]) {
    cyl(g, x, 72, 1, 5, 13);
    const c = P(x, 72, 17);
    line(g, poly(circ(r, 40).map((q) => [c[0] + q.u, c[1] + q.v])), "sil");
    line(g, open(Array.from({ length: 8 }, (_, i) => { const a = -0.8 + i * 0.18; return [c[0] + (r - 2) * Math.cos(a), c[1] + (r - 2) * Math.sin(a)]; })));
  }

  // the cells: each column from the bottom up, columns toward the viewer
  const cells = [];
  MASS.forEach(([x, n]) => { for (let c = 0; c < 2; c++) for (let r = 0; r < n; r++) cells.push({ c: x / CW + c, r, x: x + c * CW, z: G + r * CH }); });
  cells.sort((a, b) => a.c - b.c || a.r - b.r);
  cells.forEach((q, i) => {
    q.s = solid(g); q.w = line(g, "", ""); q.l = line(g, "");
    q.rest = 4 + 2.6 * Math.sin(q.c * 1.9 + q.r * 2.3) + (i === FAV ? 4 : 0);
    q.d = spring(q.rest); q.last = NaN;
  });

  const draw = (q) => {
    const y = F + q.d.x, x0 = q.x + 1, x1 = q.x + CW - 1, z0 = q.z + 0.8, z1 = q.z + CH - 0.8;
    const [a, b] = rings(x0, F - 0.5, x1, y, 0.7, 0.8);
    put(q.s, prism(P, (s) => s.nu + s.nv > 0, a, b, z0, z1));
    q.w.setAttribute("d", fy(y, x0 + 2.4, z0 + 2.2, x1 - 2.4, z1 - 2.2, 0.8));
    // the reveal: how deep the glass sits, and one mullion
    q.l.setAttribute("d", path([x0 + 5, y, z1 - 2.2], [x0 + 5, y, z0 + 4.6], [x1 - 2.4, y, z0 + 4.6]) + path([x0 + 12, y, z1 - 2.2], [x0 + 12, y, z0 + 4.6]));
  };
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of cells) { if (stepS(q.d, dt)) m = true; if (q.d.x !== q.last) { q.last = q.d.x; draw(q); } }
    return m;
  });
  bag.add(B.unregister);
  const O = P(0, F, 0), ux = P(1, F, 0), uz = P(0, F, 1);
  function aim(p) {
    let act = FAV, wx = 0, wz = 0;
    if (p) {
      wx = (p[0] - O[0]) / (ux[0] - O[0]);
      wz = (p[1] - O[1] - wx * (ux[1] - O[1])) / (uz[1] - O[1]);
      const d = cells.map((q) => Math.hypot((wx - q.x - CW / 2) / CW, (wz - q.z - CH / 2) / CH));
      act = d.indexOf(Math.min(...d));
      wx = clamp(wx, 0, 132); wz = clamp(wz, G, 84);
    }
    cells.forEach((q, i) => {
      const d = Math.hypot((wx - q.x - CW / 2) / CW, (wz - q.z - CH / 2) / CH);
      q.d.t = p ? 2 + 20 * reach * Math.exp(-d * d / 3.4) : q.rest;
      for (const e of [q.s.sil, q.w]) e.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(cells[act].d.t * 10) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "brutalistblock",
  means: "A brutalist concrete block in three steps: its deep cell windows push out of the wall near the pointer.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.9, 1],
  tour: [[130, 130], [190, 170], [240, 200], null],
  mount,
});
