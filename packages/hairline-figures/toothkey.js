/**
 * Tooth key: the old dental key, a straight shaft with a cross handle at one
 * end and, at the other, a bolster carrying a hooked claw that swivels round
 * the shaft. The pointer is the tooth: the claw turns on its spring round the
 * shaft to hook toward it, clamped short of the shaft's underside, and the
 * read-out gives its angle. At rest the claw leans a little forward, bright.
 * The slider is how stiff the claw's spring is.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, proj, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const H = 58, X0 = -66, X1 = 34, RS = 3.4, XC = 44, ARC = 2.5, REST = 0.55;
const HOOK = [[-3, -2], [3, -2], [3, 15], [6, 20], [11, 20], [15, 24], [10, 31], [2, 30], [-3, 22]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const ext = [[X0 - 6, -30, H], [X0 - 6, 30, H], [XC + 4, 0, H + 46], [XC + 4, 0, H - 46], [XC, 46, H], [XC, -46, H], [X0, 0, H - 8]];
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // a cylinder from a to b (axis along x or y), radius r: its hull and its near end ring
  const ring = (axis, at, r, c, n = 28) => Array.from({ length: n }, (_, k) => {
    const t = (k / n) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
    return axis === "x" ? P(at, c[1] + a, c[2] + b) : P(c[0] + a, at, c[2] + b);
  });
  const cyl = (axis, a0, a1, r, c, crease) => {
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(ring(axis, a0, r, c).concat(ring(axis, a1, r, c)))));
    if (crease) s.cr.setAttribute("d", poly(ring(axis, a1, r * 0.72, c)));
  };
  // far to near: the cross handle, its boss on the shaft, the shaft, the bolster
  cyl("y", -30, 30, 4.6, [X0, 0, H], true);
  cyl("x", X0 - 5, X0 + 5, 6.5, [0, 0, H], true);
  cyl("x", X0 + 5, X1, RS, [0, 0, H], false);
  cyl("x", X1, XC - 2, 6, [0, 0, H], true);
  // the claw: a hooked plate, thickness along x, swivelled round the shaft's axis
  const outline = fillet(HOOK.map(([s, r]) => [s * 1.45, r * 1.45]), [1.4, 1.4, 4, 3, 3, 4, 4, 4, 4], 3);
  const back = mk("path", { class: "sil" }, g), face = mk("path", { class: "sil hi" }, g);
  const pivot = mk("path", { class: "sil", d: poly(ring("x", XC + 1.6, 2.2, [0, 0, H], 18)) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const t = sp.x, sn = Math.sin(t), cs = Math.cos(t);
    // radial (0, sn, cs), side (0, cs, -sn); a hook point (s, r) sits at r·radial + s·side
    const at = (x) => outline.map(([s, r]) => P(x, r * sn + s * cs, H + r * cs - s * sn));
    back.setAttribute("d", poly(at(XC - 2)));
    face.setAttribute("d", poly(at(XC + 1.5)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  pivot.parentNode.appendChild(pivot);
  const o = P(XC, 0, H), ey = P(XC, 1, H), ez = P(XC, 0, H + 1);
  const ay = [ey[0] - o[0], ey[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ay[0] * az[1] - ay[1] * az[0];

  let over = false;
  function retarget(p) {
    if (p) {
      const sx = p[0] - o[0], sy = p[1] - o[1];
      const dy = (sx * az[1] - sy * az[0]) / det, dz = (ay[0] * sy - ay[1] * sx) / det, r = Math.hypot(dy, dz);
      over = r < 95 && r > 4 && p[0] > o[0] - 150;
      if (over) sp.t = clamp(Math.atan2(dy, dz), -ARC, ARC);
    } else over = false;
    if (!over) sp.t = REST;
    read.textContent = over ? `${Math.round((sp.t * 180) / Math.PI)}°`.replace("-", "−") : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "toothkey",
  means: "A dental tooth key: shaft, cross handle and a hooked claw that swivels round the shaft toward the pointer; the read-out gives degrees.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[251, 150], [336, 153], [234, 204], null],
  mount,
});
