/**
 * Oxygen tent: a hospital bed on four legs, a mattress on its frame, and a
 * post at the head carrying an arm over the whole bed. From the arm hangs a
 * canopy with a roll at its leading edge. The pointer, laid on the bed,
 * says how far the canopy has unrolled from the head toward the foot; it
 * follows on a spring. At rest the canopy covers half the bed, bright. The
 * slider is how far it may reach.
 *
 * The pattern: a continuous reach (terrain's spring) along one axis; the
 * hit is the pointer on the mattress plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 84, W = 36, ZF = 16, ZM = 22, ZT = 28, ZC = 58, ZA = 62, REST = 0.5;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-9, -4, 0], [L + 4, W + 4, 0], [L + 4, -4, 0], [-9, W + 4, 0], [-9, 18, ZA + 4], [L, 18, ZA + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(parent), prism(P, front, o, i, z0, z1)); };

  box(-9, 16, -5, 20, 1.6, 0.6, 0, ZA + 4);
  for (const [x, y] of [[3, 3], [L - 3, 3], [3, W - 3], [L - 3, W - 3]]) {
    const r = disc(x, y, 2), ri = disc(x, y, 1.2);
    put(solid(g), prism(P, front, r, ri, 0, ZF));
  }
  box(0, 0, L, W, 3, 1.2, ZF, ZM);
  const tent = solid(g);
  const roll = mk("path", { class: "" }, g);
  const matt = solid(g);
  box(-9, 16, L, 20, 1.6, 0.6, ZA, ZA + 4);

  const f = spring(REST);
  let drawn = NaN;
  function draw() {
    const v = f.x;
    if (v === drawn) return;
    drawn = v;
    const x1 = -3 + v * (L + 6);
    const [o, i] = rings(-3, -3, x1, W + 3, 5, 2);
    put(tent, prism(P, front, o, i, ZM, ZC));
    const pts = [];
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2, cx = x1 + 0.5 + 3 * Math.cos(t), cz = ZC + 3 * Math.sin(t);
      pts.push(P(cx, -4, cz), P(cx, W + 4, cz));
    }
    roll.setAttribute("d", poly(hull(pts)));
    if (x1 > L - 6) { matt.sil.setAttribute("d", ""); matt.cr.setAttribute("d", ""); }
    else { const [mo, mi] = rings(Math.max(x1, 2), 1, L - 1, W - 1, 3, 1.4); put(matt, prism(P, front, mo, mi, ZM, ZT)); }
  }
  draw();
  tent.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      if (y > -12 && y < W + 12 && x > -12 && x < L + 12) { on = true; t = clamp((x + 3) / (L + 6), 0.12, reach); }
    }
    f.t = t;
    read.textContent = on ? Math.round(t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "oxygentent",
  means: "A bed under an oxygen tent: the canopy unrolls from the head toward the pointer along the bed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[175, 160], [242, 195], [150, 145], null],
  mount,
});
