/**
 * Gel imager: a lab cabinet with a viewing window on its front, a camera
 * standing on its top, and a drawer at its foot carrying an agarose gel
 * with six lanes. The pointer pulls the drawer out on its spring and the
 * bright band slides across to the lane under it. At rest the drawer is
 * ajar and the band glows in lane three. The slider is how far it opens.
 *
 * The pattern: one part answering where the pointer stands (terrain); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 50, H = 58, AJAR = 13, DZ0 = 7, DZ1 = 19, GX0 = 14, GX1 = 46, NL = 6, LW = (GX1 - GX0) / NL, REST = 2;
const LADDER = [[4, 9], [7, 12], [5, 14], [8, 11], [6, 13], [4, 10]];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const lx = (l) => GX0 + (l + 0.5) * LW;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [W, D + 44, 0], [W, 0, 0], [0, D + 44, 0], [0, 0, H + 22], [W, D, H + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the cabinet, its window and the drawer's opening on the front
  const [cr, ci] = rings(0, 0, W, D, 6, 1.8);
  put(solid(g), prism(P, front, cr, ci, 0, H));
  const face = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 3).map(([x, z]) => P(x, D, z)));
  mk("path", { class: "nf lo", d: face(6, DZ0 - 2, W - 6, DZ1 + 3, 1.5) + face(11, 29, W - 11, 50, 3) }, g);

  // the camera on top: a collar, the body, a focus ring
  put(solid(g), prism(P, front, disc(W / 2, D / 2, 10), disc(W / 2, D / 2, 8.8), H, H + 3));
  const [kr, ki] = rings(W / 2 - 9, D / 2 - 8, W / 2 + 9, D / 2 + 8, 3, 1.2);
  put(solid(g), prism(P, front, kr, ki, H + 3, H + 16));
  put(solid(g), prism(P, front, disc(W / 2, D / 2, 4.5), disc(W / 2, D / 2, 3.6), H + 16, H + 21));

  // the drawer: its tray, the gel on it, the lanes' faint bands, the bright band, the front panel
  const tray = solid(g), gel = solid(g), lanes = mk("path", { class: "nf lo" }, g), band = mk("path", { class: "nf hi" }, g);
  const panel = solid(g), handle = mk("path", { class: "nf lo" }, panel.g);
  const sp = spring(AJAR), bx = spring(lx(REST));
  let last = "";
  function draw(s, b) {
    const key = s.toFixed(2) + "," + b.toFixed(2);
    if (key === last) return;
    last = key;
    const yf = D + s, gy1 = yf - 3, gy0 = Math.max(D + 1, gy1 - 28);
    put(tray, prism(P, front, ...rings(8, D, W - 8, yf, 1.2, 0.8), DZ0, DZ1));
    put(gel, prism(P, front, ...rings(GX0, gy0, GX1, gy1, 1.2, 0.6), DZ1, DZ1 + 1.4));
    let d = "";
    for (let l = 0; l < NL; l++) for (const o of LADDER[l]) {
      const y = gy1 - o;
      if (y > gy0 + 1) d += seg(P(lx(l) - LW * 0.32, y, DZ1 + 1.4), P(lx(l) + LW * 0.32, y, DZ1 + 1.4));
    }
    lanes.setAttribute("d", d);
    band.setAttribute("d", seg(P(b - LW * 0.4, gy1 - 2.2, DZ1 + 1.4), P(b + LW * 0.4, gy1 - 2.2, DZ1 + 1.4)) + seg(P(b - LW * 0.4, gy1 - 1.6, DZ1 + 1.4), P(b + LW * 0.4, gy1 - 1.6, DZ1 + 1.4)));
    put(panel, prism(P, front, ...rings(5, yf, W - 5, yf + 3, 1.2, 0.8), DZ0 - 2, DZ1 + 2));
    handle.setAttribute("d", seg(P(W / 2 - 8, yf + 3, DZ1 - 4), P(W / 2 + 8, yf + 3, DZ1 - 4)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt) | stepS(bx, dt); draw(sp.x, bx.x); return !!m; });
  bag.add(B.unregister);
  draw(AJAR, lx(REST));

  // the hit: the pointer on the ground; its depth opens the drawer, its x picks the lane
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ1);
    if (x < -25 || x > W + 25 || y < -40 || y > D + 50) return leave();
    const l = clamp(Math.floor((x - GX0) / LW), 0, NL - 1);
    sp.t = AJAR + (reach - AJAR) * clamp(0.4 + (y + 20) / (D + 60), 0.4, 1);
    bx.t = lx(l);
    read.textContent = "lane " + (l + 1);
    B.wake();
  }
  function leave() { sp.t = AJAR; bx.t = lx(REST); read.textContent = "rest"; B.wake(); }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "gelimager",
  means: "A gel imager: the pointer slides the drawer out and the bright band moves to the gel lane under it.",
  rules: [1, 3, 5, 6],
  range: [24, 36, 42],
  tour: [[111, 227], [183, 213], [155, 248], null],
  mount,
});
