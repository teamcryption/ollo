/**
 * Hatch cover: a raised coaming on a deck plate, closed by two hinged leaves
 * that meet over the middle. The pointer is where the hatch opens: the leaf
 * on its side folds up on its hinge, the other follows a little, each on its
 * own spring. At rest the left leaf stands ajar, bright. The slider is the
 * widest fold.
 *
 * The pattern: a continuous fold (a spring per leaf); the hit is on the
 * coaming's top plane, which never moves.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, run, unproj, clamp, rad, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 40, W = 50, H = 12, T = 3, REST = [28, 6];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  const VW = [Math.sin(C.az) * Math.sqrt(1 - C.k * C.k), Math.cos(C.az) * Math.sqrt(1 - C.k * C.k), C.k];
  fit(C, [[-18, -16, -3], [98, 66, -3], [98, -16, -3], [-18, 66, -3], [0, 25, H + L], [80, 25, H + L]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-18, -16, 98, 66, 6, 2);
  put(solid(g), prism(P, front, dr, di, -3, 0));
  const [cr, ci] = rings(-4, -4, 84, 54, 4, 1.5);
  put(solid(g), prism(P, front, cr, ci, 0, H));
  mk("path", { class: "nf lo", d: poly(rings(0, 0, 80, 50, 2, 1)[0].map((q) => P(q.u, q.v, H))) }, g);
  // hinge knuckles, dim dots along both outer edges
  for (const x of [0, 80]) for (const y of [8, 42]) place(flatDot(g, C, 1.3, "dot off"), P(x, y, H + 0.5));
  const LEAF = rings(-L / 2, -W / 2, L / 2, W / 2, 3, 1.2);
  const leaves = [0, 1].map((k) => ({ k, s: solid(g), sp: spring(REST[k], { k: 100, c: 18 }), last: NaN }));

  /** A leaf of the hinge at x = hx, opened by a degrees, folding inward (sgn). */
  function draw(lf) {
    const a = rad(lf.sp.x);
    if (a === lf.last) return;
    lf.last = a;
    const sg = lf.k === 0 ? 1 : -1, hx = lf.k === 0 ? 0 : 80;
    const U = [sg * Math.cos(a), 0, Math.sin(a)], N = [-sg * Math.sin(a), 0, Math.cos(a)], V = [0, 1, 0];
    const o = [hx + U[0] * L / 2, W / 2, H + U[2] * L / 2];
    const at = (q, z) => P(o[0] + U[0] * q.u + V[0] * q.v + N[0] * z, o[1] + U[1] * q.u + V[1] * q.v + N[1] * z, o[2] + U[2] * q.u + V[2] * q.v + N[2] * z);
    const zt = dot3(N, VW) >= 0 ? T : 0;
    const keep = (q) => dot3([U[0] * q.nu, q.nv, U[2] * q.nu], VW) > 0;
    lf.s.sil.setAttribute("d", poly(hull(LEAF[0].map((q) => at(q, 0)).concat(LEAF[0].map((q) => at(q, T))))));
    lf.s.cr.setAttribute("d", open(run(LEAF[1], keep).map((q) => at(q, zt))));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const lf of leaves) { if (stepS(lf.sp, dt)) m = true; draw(lf); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let act = 0;
    if (over === null) { leaves.forEach((lf, k) => { lf.sp.t = REST[k]; }); }
    else {
      const t = clamp(over / 80, 0, 1);
      leaves[0].sp.t = max * clamp(1 - t * 1.4, 0.06, 1);
      leaves[1].sp.t = max * clamp(t * 1.4 - 0.4, 0.06, 1);
      act = leaves[1].sp.t > leaves[0].sp.t ? 1 : 0;
    }
    leaves.forEach((lf, k) => lf.s.sil.classList.toggle("hi", k === act));
    read.textContent = over === null ? "rest" : Math.round(leaves[act].sp.t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      over = x < -20 || x > 100 || y < -20 || y > 70 ? null : x;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hatchcover",
  means: "A folding hatch cover on its coaming: the leaf on the pointer's side folds up on its hinge, the other follows.",
  rules: [1, 3, 5, 8],
  range: [60, 95, 115],
  tour: [[166, 156], [250, 196], [208, 176], null],
  mount,
});
