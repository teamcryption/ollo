/**
 * Architect's scale: a triangular ruler on a drawing sheet, each of its
 * three faces ticked at another spacing. The pointer's place across the
 * sheet picks where the ruler should lie: it rolls there over its edges,
 * a third of a turn per side, and the next face turns up. At rest it lies
 * at the sheet's far side with the drawn plan clear in front of it. The
 * slider is how many rolls it may take.
 *
 * The pattern: one solid travelling between stops; the hit is on the sheet.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L0 = 5, L1 = 119, SIDE = 25, Y0 = 4, STOPS = 4, Z = 2.5, H = SIDE * Math.sqrt(3) / 2;
const W = 124, D = 110, GAP = [10, 4, 6.5], NAME = ["1:200", "1:50", "1:100"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [L0, 14, Z + SIDE + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(0, 0, W, D, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, 0, Z));
  // the plan drawn on the sheet: outer walls, two partitions, a door's swing
  const at = (x, y) => P(x, y, Z), line = (...q) => q.slice(1).map((b, i) => seg(at(...q[i]), at(...b))).join("");
  const swing = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; swing.push([62 + 14 * Math.sin(a), 98 - 14 * Math.cos(a)]); }
  mk("path", { class: "nf lo", d:
    poly([[16, 38], [108, 38], [108, 98], [16, 98]].map((q) => at(...q))) +
    line([19, 95], [19, 41], [105, 41], [105, 95], [76, 95]) + line([62, 95], [19, 95]) +
    line([62, 41], [62, 56]) + line([62, 68], [62, 98]) + line([62, 72], [105, 72]) +
    line([62, 98], [62, 84], ...swing) }, g);

  const rul = mk("g", {}, g), sil = mk("path", { class: "sil hi" }, rul), end = mk("path", { class: "nf lo" }, rul);
  const ridge = mk("path", { class: "nf" }, rul), ticks = mk("path", { class: "nf lo" }, rul);
  const roll = tween(0);
  let last = NaN;

  /** The triangle's three corners [y, z], in the ruler's own order, after p rolls. */
  function corners(p) {
    const n = Math.min(Math.floor(p), STOPS - 1), a = (p - n) * Math.PI * 2 / 3, by = Y0 + (n + 1) * SIDE;
    const turn = ([y, z]) => [by + (y - by) * Math.cos(a) + z * Math.sin(a), Z + z * Math.cos(a) - (y - by) * Math.sin(a)];
    const v = [];
    [[by - SIDE, 0], [by, 0], [by - SIDE / 2, H]].forEach((q, i) => { v[(n + i) % 3] = turn(q); });
    return v;
  }
  function draw(p) {
    const v = corners(p), tri = fillet(v, [1.6, 1.6, 1.6], 5);
    const near = tri.map(([y, z]) => P(L1, y, z));
    sil.setAttribute("d", poly(hull(near.concat(tri.map(([y, z]) => P(L0, y, z))))));
    end.setAttribute("d", poly(fillet(v.map(([y, z]) => [y * 0.86 + (v[0][0] + v[1][0] + v[2][0]) / 3 * 0.14, z * 0.86 + (v[0][1] + v[1][1] + v[2][1]) / 3 * 0.14]), [1.4, 1.4, 1.4], 4).map(([y, z]) => P(L1, y, z))));
    let r = "", t = "";
    const cy = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][1] + v[1][1] + v[2][1]) / 3;
    for (let f = 0; f < 3; f++) {
      const a = v[f], b = v[(f + 1) % 3], ny = (a[0] + b[0]) / 2 - cy, nz = (a[1] + b[1]) / 2 - cz;
      if (0.612 * ny + 0.5 * nz < 0.6) continue;
      const on = (x, s) => P(x, a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s);
      r += seg(on(L0 + 1, 0.42), on(L1, 0.42)) + seg(on(L0 + 1, 0.58), on(L1, 0.58));
      for (let x = L0 + 4, i = 0; x < L1 - 2; x += GAP[f], i++) {
        t += seg(on(x, 0.05), on(x, i % 5 ? 0.17 : 0.32));
        if (i % 2 === 0) t += seg(on(x, 0.95), on(x, i % 10 ? 0.83 : 0.68));
      }
    }
    ridge.setAttribute("d", r);
    ticks.setAttribute("d", t);
  }

  const B = register(stage, (_dt, now) => {
    const p = tval(roll, now);
    if (p !== last) { draw(p); last = p; }
    return !tdone(roll, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z);
    if (x < -12 || x > W + 8 || y < -22 || y > D + 8) return -1;
    return clamp(Math.floor((y - Y0) / SIDE), 0, STOPS - 1);
  }
  let act = -2;
  function setActive(a) {
    const to = a < 0 ? 0 : Math.min(a, Math.round(reach));
    tset(roll, to, performance.now(), 0);
    if (a === act) return B.wake();
    act = a;
    read.textContent = a < 0 ? "rest" : NAME[(to + 1) % 3];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "scaleruler",
  means: "An architect's triangular scale on a drawn plan: it rolls across the sheet to the pointer, turning up the next face of ticks.",
  rules: [1, 3, 5, 8],
  range: [1, 2.5, 3],
  tour: [[217, 168], [184, 184], [152, 200], null],
  mount,
});
