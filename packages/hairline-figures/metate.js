/**
 * Metate: a grinding slab on three stubby legs, its top worn into a shallow
 * trough, and the mano, a long round stone, lying across it. The pointer is
 * where the grinding goes: the mano rolls along the slab toward it on a
 * spring, a line on its face turning as it rolls. At rest the mano lies near
 * the far end, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide (terrain's spring, on one position); the hit
 * is on the slab's top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SX = 44, SY = 22, Z0 = 9, Z1 = 17, R = 6, HL2 = 19, REST = -18, MAXX = 30;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-SX, -SY, 0], [SX, SY, 0], [SX, -SY, 0], [-SX, SY, 0], [0, 0, Z1 + 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // three legs, far to near
  for (const [x, y] of [[-34, -12], [-34, 12], [34, 0]]) put(solid(g), prism(P, front, disc(x, y, 4.5), disc(x, y, 3.6), 0, Z0 + 1));
  // the slab and its worn trough
  const [sr, si] = rings(-SX, -SY, SX, SY, 10, 2);
  put(solid(g), prism(P, front, sr, si, Z0, Z1));
  const [tr] = rings(-SX + 8, -SY + 6, SX - 8, SY - 6, 12, 1);
  mk("path", { class: "nf lo", d: poly(tr.map((q) => P(q.u, q.v, Z1))) }, g);
  // the mano: a round stone lying across the slab, along y
  const sil = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g), line = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const end = (x, y) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2;
    return P(x + R * Math.cos(t), y, Z1 + R + R * Math.sin(t));
  });

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    // rounded ends: the stone narrows a little toward each end
    const a = end(x, -HL2), b = end(x, HL2);
    const a2 = a.map((p, i) => [lerpP(p, P(x, -HL2 - 2, Z1 + R), 0.25, 0), lerpP(p, P(x, -HL2 - 2, Z1 + R), 0.25, 1)]);
    const b2 = b.map((p) => [lerpP(p, P(x, HL2 + 2, Z1 + R), 0.25, 0), lerpP(p, P(x, HL2 + 2, Z1 + R), 0.25, 1)]);
    sil.setAttribute("d", poly(hull(a.concat(b, a2, b2))));
    cap.setAttribute("d", poly(b2));
    const phi = -x / R, nx = Math.cos(phi), nz = Math.sin(phi);
    const vis = 0.61 * nx + 0.5 * nz > 0.15;
    line.setAttribute("d", vis ? seg(P(x + R * nx, -HL2 + 3, Z1 + R + R * nz), P(x + R * nx, HL2 - 3, Z1 + R + R * nz)) : "");
  }
  const lerpP = (p, c, t, j) => p[j] + (c[j] - p[j]) * t;

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round((over + SX) * 0.8) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z1);
      over = Math.abs(y) > SY + 26 || Math.abs(x) > SX + 20 ? null : clamp(x, -MAXX, MAXX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "metate",
  means: "A metate grinding slab on three legs: the round mano stone rolls along the slab toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 90], [221, 120], [245, 150], null],
  mount,
});
