/**
 * Pollen trap: a box that sits at the hive's door, a grid of slits on its lid
 * where the bees pass, an entrance on its face, and a collection drawer at
 * its foot with pollen pellets lying in it. The drawer slides out toward the
 * pointer on a spring, following it along the drawer's run. At rest it stands
 * a little open, bright. The slider is how far it may come out.
 *
 * The pattern: a continuous slide (terrain's spring, on one length); the hit
 * is on a fixed plane through the drawer's middle.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X1 = 54, Y1 = 36, Z1 = 40, DZ0 = 3, DZ1 = 13, DMAX = 38, REST = 12, MIN = 3;
const PEL = [[12, 0.25], [20, 0.55], [27, 0.32], [35, 0.7], [41, 0.42], [16, 0.82], [31, 0.9], [44, 0.18]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-3, -3, 0], [X1 + 3, -3, 0], [X1 + 3, Y1 + DMAX + 2, 0], [-3, Y1 + DMAX + 2, 0], [-3, -3, Z1 + 4], [X1 + 3, Y1 + 3, Z1 + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the body and its lid, with the slit grid the bees pass through
  const [br, bi] = rings(0, 0, X1, Y1, 3, 1.2);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, Z1 - 4));
  const [lr, li] = rings(-3, -3, X1 + 3, Y1 + 3, 3.5, 1.4);
  const lid = solid(g);
  put(lid, prism(P, front, lr, li, Z1 - 4, Z1));
  let grid = "";
  for (let i = 0; i < 6; i++) grid += poly(ringAt(P, rrect(8 + i * 7, 8, 11 + i * 7, Y1 - 8, 1.4, 3), Z1));
  mk("path", { class: "nf lo", d: grid }, lid.g);
  // the face: the bees' entrance, and the drawer's opening at the foot
  const fy = Y1 + 0.1, face = (x0, z0, x1, z1) => poly([P(x0, fy, z0), P(x1, fy, z0), P(x1, fy, z1), P(x0, fy, z1)]);
  mk("path", { class: "nf lo", d: face(12, 24, X1 - 12, 28) + face(4, DZ0 - 1, X1 - 4, DZ1 + 1) }, body.g);

  // the drawer: an open tray sliding out along y, with its pellets
  const dg = mk("g", {}, g);
  const tray = solid(dg), handle = mk("path", { class: "nf lo" }, dg);
  tray.sil.classList.add("hi");
  const pels = PEL.map(() => flatDot(dg, C, 1.3, "dot off"));
  const d = spring(REST);
  let last = NaN;

  function draw() {
    const v = Math.round(d.x * 20) / 20;
    if (v === last) return;
    last = v;
    const y0 = Y1 - 2, y1 = Y1 + v;
    const [r, i] = rings(5, y0, X1 - 5, y1, 1.5, 1.4);
    put(tray, prism(P, front, r, i, DZ0, DZ1));
    handle.setAttribute("d", seg(P(X1 / 2 - 6, y1 + 0.1, DZ0 + 5), P(X1 / 2 + 6, y1 + 0.1, DZ0 + 5)));
    PEL.forEach(([x, f], k) => place(pels[k], P(x, y0 + 2.5 + (v - 3) * f, DZ1)));
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);

  function slide(p) {
    const [x, y] = unproj(C, p[0], p[1], (DZ0 + DZ1) / 2);
    if (x < -14 || x > X1 + 14 || y < -10 || y > Y1 + DMAX + 30) return leave();
    const v = clamp(y - Y1, MIN, DMAX * max);
    d.t = v;
    read.textContent = Math.round(v * 0.6) + " g";
    B.wake();
  }
  function leave() { d.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move: slide, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "pollentrap",
  means: "A hive pollen trap: its collection drawer slides out toward the pointer, the pellets riding in the tray.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.9, 1],
  tour: [[150, 222], [86, 258], [230, 200], null],
  mount,
});
