/**
 * Electron microscope: a scanning microscope on its desk console, two
 * pedestals under a top, the sample chamber on the left with the stepped
 * column standing on it, a monitor and keyboard on the right. The pointer's
 * place over the desk draws the chamber door out on its rails to it, the
 * stage riding behind; at rest the door stands a crack open, bright. The
 * slider is the rails' reach.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 62, ZD = 38, CX = 26, CY = 18, YF = 34, REST = 5;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [CX, CY, 138], [0, 0, 138], [W, 0, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (r, z0, z1) => put(solid(g), prism(P, front, disc(CX, CY, r), disc(CX, CY, r - 1.4), z0, z1));

  // the console: two pedestals under one top, a drawer line on each
  const pl = box(2, 4, 36, D - 2, 0, ZD - 4, 3, 1);
  mk("path", { class: "nf lo", d: seg(P(8, D - 2, ZD - 14), P(30, D - 2, ZD - 14)) }, pl.g);
  const pr = box(W - 36, 4, W - 2, D - 2, 0, ZD - 4, 3, 1);
  mk("path", { class: "nf lo", d: seg(P(W - 30, D - 2, ZD - 14), P(W - 8, D - 2, ZD - 14)) }, pr.g);
  box(0, 0, W, D, ZD - 4, ZD, 4, 1.4);
  // the chamber, and the column stepping up from it
  const ch = box(4, 2, 48, YF, ZD, 70, 5, 1.6);
  mk("path", { class: "nf lo", d: poly(circ(3, 16).map((q) => P(48, 12 + q.u, 58 + q.v))) }, ch.g);
  cyl(13, 70, 76);
  cyl(10.5, 76, 102);
  cyl(8, 102, 126);
  cyl(5.5, 126, 138);
  // the monitor on its neck, facing the operator
  box(76, 6, 82, 10, ZD, 48, 1.5, 0.5);
  box(60, 5, 98, 9, 46, 74, 2.5, 0.8);
  // the stage and rails ride out with the door
  const rails = mk("path", { class: "nf lo" }, g), stg = mk("path", { class: "nf" }, g);
  const door = solid(g);
  door.sil.classList.add("hi");
  const handle = mk("path", { class: "nf" }, door.g);
  box(62, 34, 96, 46, ZD, ZD + 1.6, 2, 0.6);

  const sp = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const yd = YF + s;
    const [a, i] = rings(8, yd, 40, yd + 3, 1.5, 0.6);
    put(door, prism(P, front, a, i, ZD + 2, 68));
    handle.setAttribute("d", seg(P(16, yd + 3, 61), P(32, yd + 3, 61)));
    rails.setAttribute("d", s < 0.5 ? "" : seg(P(42.5, YF, ZD + 3), P(42.5, yd, ZD + 3)) + seg(P(45.5, YF, ZD + 3), P(45.5, yd, ZD + 3)));
    const y0 = Math.max(YF, yd - 14);
    stg.setAttribute("d", yd - y0 < 1 ? "" : poly([P(14, y0, 52), P(44, y0, 52), P(44, yd, 52), P(14, yd, 52)]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);
  read.textContent = "rest";

  // the hit: the pointer on the fixed plane of the stage, read along the rails
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 52);
    if (x < -24 || x > 70 || y < -30 || y > D + 30) return leave();
    const s = clamp(y - YF - 3, 0, reach);
    sp.t = s;
    read.textContent = Math.round(s * 4) + " mm";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "electronmicro",
  means: "An electron microscope on its desk console: the sample chamber door slides out on its rails to the pointer.",
  rules: [1, 3, 5, 8],
  range: [12, 22, 26],
  tour: [[168, 172], [148, 189], [160, 150], null],
  mount,
});
