/**
 * Maddox wing: a winged plate standing on its eyepiece, a row of scale dots
 * along the wing's top edge and a column of them down the stem, and a long
 * arrow needle pivoted in the stem. The pointer is where the eye sees the
 * line: the needle swings on its spring toward it, clamped across the wing,
 * and the read-out gives the deviation in prism dioptres. At rest the needle
 * leans a little right, bright. The slider is how stiff its spring is.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const D = 4, PZ = 52, LEN = 46, ARC = 1.0, REST = 0.22;
const WING = [[-62, 108], [62, 108], [62, 92], [14, 66], [14, 26], [-14, 26], [-14, 66], [-62, 92]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = WING.flatMap(([u, w]) => [[u, 0, w], [u, -D, w]]).concat([[0, 0, 0], [9, 9, 0], [-9, -9, 0]]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the eyepiece first, under the stem; then the plate's back face, then its front
  put(solid(g), prism(P, front, disc(0, -D / 2, 9), disc(0, -D / 2, 7.4), 0, 6));
  put(solid(g), prism(P, front, disc(0, -D / 2, 6.5), disc(0, -D / 2, 5.2), 6, 30));
  const outline = fillet(WING.map(([u, w]) => [u, w]), [6, 6, 4, 6, 3, 3, 6, 4], 4);
  mk("path", { class: "sil", d: poly(outline.map(([u, w]) => P(u, -D, w))) }, g);
  mk("path", { class: "sil", d: poly(outline.map(([u, w]) => P(u, 0, w))) }, g);
  // the scales: dots along the wing's top, and down the stem below the pivot
  for (let k = -6; k <= 6; k++) {
    const d = flatDot(g, C, k % 3 === 0 ? 1.5 : 1, k === 0 ? "dot m" : "dot off");
    place(d, P(k * 8.5, 0.2, 100));
  }
  for (let k = 1; k <= 3; k++) place(flatDot(g, C, 1, "dot off"), P(0, 0.2, PZ - 8 * k));
  const nd = mk("path", { class: "sil hi" }, g);
  const hub = mk("path", { class: "sil", d: poly(circ(3, 20).map((q) => P(q.u, 0.6, PZ + q.v))) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const t = sp.x, s = Math.sin(t), c = Math.cos(t), at = (a, b) => P(a * c + b * s, 0.4, PZ - a * s + b * c);
    // along b is the needle's length, a across it; the tip is an arrowhead
    nd.setAttribute("d", poly([at(-1.2, -6), at(1.2, -6), at(1.2, LEN - 7), at(3.6, LEN - 7), at(0, LEN), at(-3.6, LEN - 7), at(-1.2, LEN - 7)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, 0, PZ), ex = P(1, 0, PZ), ez = P(0, 0, PZ + 1);
  const ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ax[0] * az[1] - ax[1] * az[0];

  let over = false;
  function retarget(p) {
    if (p) {
      const sx = p[0] - o[0], sy = p[1] - o[1];
      const dx = (sx * az[1] - sy * az[0]) / det, dz = (ax[0] * sy - ax[1] * sx) / det;
      over = Math.hypot(dx, dz) < 100 && dz > -30;
      if (over) sp.t = clamp(Math.atan2(dx, Math.max(dz, 1)), -ARC, ARC);
    } else over = false;
    if (!over) sp.t = REST;
    read.textContent = over ? `Δ ${Math.round((sp.t / ARC) * 16)}`.replace("-", "−") : "rest";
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
  name: "maddoxwing",
  means: "A Maddox wing: a winged plate with scales on an eyepiece; its arrow needle swings toward the pointer, and the read-out gives Δ.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[156, 118], [280, 146], [200, 90], null],
  mount,
});
