/**
 * Pointing machine: a sculptor's measuring stand, a round foot, an upright
 * post, a clamp collar holding a square sleeve out from the post, and a
 * needle sliding in the sleeve. The pointer is the point to be taken: the
 * needle slides out of its sleeve until its tip reaches the pointer, on a
 * spring. At rest it shows a little needle, the clamp bright. The slider is
 * how quickly the needle follows.
 *
 * The pattern: a continuous reach (terrain's spring, on one length); the hit
 * is on the fixed plane through the needle's axis.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 49, X0 = 44, TIP = 10, REST = 3, MAXE = 40;
const SLEEVE = [rrect(5, AZ - 3.2, X0, AZ + 3.2, 2, 4), rrect(5.6, AZ - 2.4, X0 - 0.8, AZ + 2.4, 1.3, 4)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-18, -18, 0], [18, 18, 0], [18, -18, 0], [-18, 18, 0], [0, 0, 64], [X0 + MAXE + TIP, 0, AZ], [X0 + MAXE, 2, AZ - 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(18, 48), circ(16.6, 48), 0, 4));
  put(solid(g), prism(P, front, circ(2.6, 24), circ(1.8, 24), 4, 64));
  const collar = solid(g);
  put(collar, prism(P, front, ...rings(-5.5, -5.5, 5.5, 5.5, 2.2, 1), AZ - 6, AZ + 6));
  // the sleeve: a profile in the x–z plane given a thickness along y, one crease on its near face
  const at = (q, y) => P(q.u, y, q.v);
  const vis = (q) => 0.612 * q.nu + 0.5 * q.nv > 0;
  const sl = [];
  for (const q of SLEEVE[0]) sl.push(at(q, -3.4), at(q, 3.4));
  const sleeve = solid(g);
  sleeve.sil.setAttribute("d", poly(hull(sl)));
  sleeve.cr.setAttribute("d", open(run(SLEEVE[1], vis).map((q) => at(q, 3.4))));
  const needle = mk("path", { class: "sil" }, g), stop = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const e = sp.x;
    if (Math.abs(e - last) < 1e-4) return;
    last = e;
    const pts = [];
    for (const y of [-1.7, 1.7]) for (const [x, z] of [[X0 + 0.2, AZ - 1.7], [X0 + e, AZ - 1.7], [X0 + e + TIP, AZ], [X0 + e, AZ + 1.7], [X0 + 0.2, AZ + 1.7]]) pts.push(P(x, y, z));
    needle.setAttribute("d", poly(hull(pts)));
    stop.setAttribute("d", open([P(X0 + e, -1.7, AZ + 1.7), P(X0 + e, 1.7, AZ + 1.7), P(X0 + e, 1.7, AZ - 1.7)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? REST : over;
    collar.sil.classList.toggle("hi", over == null);
    needle.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(over) + "mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], AZ);
      over = x > -12 && x < X0 + MAXE + 30 && Math.abs(y) < 34 ? clamp(x - X0 - TIP, 2, MAXE) : null;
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
  name: "pointingmachine",
  means: "A sculptor's pointing machine: the needle slides out of its sleeve on the post until its tip reaches the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[325, 196], [250, 150], [372, 219], null],
  mount,
});
