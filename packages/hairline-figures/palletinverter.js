/**
 * Pallet inverter: a load on its pallet, clamped between two platens and
 * carried between two pedestals on a plinth. The clamped load rolls over on a
 * spring toward the side the pointer is on, up to a full turn over. At rest it
 * leans a little toward the viewer. The slider is how quickly it rolls.
 *
 * The pattern: a continuous roll about one horizontal axis; the hit is on the
 * ground plane, and the rolling parts are re-ordered by depth.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], H = 44, REST = -0.4;

/** A rounded box: centre c, axes E (three unit vectors), half sizes hs, corner r, crease inset b. */
function obox(P, s, c, E, hs, r, b) {
  const pt = (u, v, w) => P(...[0, 1, 2].map((j) => c[j] + E[0][j] * u + E[1][j] * v + E[2][j] * w));
  const ring = rrect(-hs[0], -hs[1], hs[0], hs[1], r, 4);
  s.sil.setAttribute("d", poly(hull(ring.map((q) => pt(q.u, q.v, hs[2])).concat(ring.map((q) => pt(q.u, q.v, -hs[2]))))));
  const w = E[2][0] * V[0] + E[2][1] * V[1] + E[2][2] * V[2] >= 0 ? hs[2] : -hs[2];
  const inner = rrect(-hs[0] + b, -hs[1] + b, hs[0] - b, hs[1] - b, Math.max(r - b, 0.5), 4);
  const faces = (q) => [0, 1, 2].reduce((a, j) => a + (E[0][j] * q.nu + E[1][j] * q.nv) * V[j], 0) > 0;
  s.cr.setAttribute("d", open(run(inner, faces).map((q) => pt(q.u, q.v, w))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-62, -40, 0], [62, 40, 0], [62, -40, 0], [-62, 40, 0], [-50, -40, H + 40], [50, 40, H + 40], [-50, 40, H + 40], [50, -40, H + 40]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(parent), prism(P, front, o, i, z0, z1)); };
  block(-62, -30, 62, 30, 6, 2, 0, 6);
  block(-58, -14, -46, 14, 4, 1.6, 6, H + 12);
  const mid = mk("g", {}, g);
  block(46, -14, 58, 14, 4, 1.6, 6, H + 12);
  // the rolling parts, in local (along x, across, up from the axis)
  const parts = [
    { w: 18, hs: [40, 29.5, 1.6], r: 4, b: 1.2 },
    { w: -18, hs: [40, 29.5, 1.6], r: 4, b: 1.2 },
    { w: -13.5, hs: [37, 28, 2.8], r: 2, b: 1 },
    { w: 2.5, hs: [35, 26, 13.5], r: 3, b: 1.4, hi: true },
  ].map((p) => { const s = solid(mk("g", {}, mid)); if (p.hi) s.sil.classList.add("hi"); return { ...p, s }; });

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const c = Math.cos(sp.x), s = Math.sin(sp.x), E = [[1, 0, 0], [0, c, s], [0, -s, c]];
    for (const p of parts) {
      p.c = [0, -p.w * s, H + p.w * c];
      obox(P, p.s, p.c, E, p.hs, p.r, p.b);
      p.d = p.c[1] * V[1] + p.c[2] * V[2];
    }
    [...parts].sort((a, b) => a.d - b.d).forEach((p) => mid.append(p.s.g));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function roll(a, txt) {
    sp.t = a;
    read.textContent = txt ?? Math.round(Math.abs(a) * 180 / Math.PI) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > 90 || Math.abs(y) > 90) return roll(REST, "rest");
      roll(-clamp(y / 40, -1, 1) * Math.PI);
    },
    leave: () => roll(REST, "rest"),
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "palletinverter",
  means: "A pallet inverter: the load clamped between two platens rolls over toward the side the pointer is on.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[172, 247], [255, 205], [145, 260], null],
  mount,
});
