/**
 * Biosafety cabinet: a lab cabinet on four legs, a base with the work tray,
 * a chamber between two side panels, a deep header with the exhaust collar
 * on top, and a sloped front glass sash. The pointer's height over the
 * cabinet slides the sash up or down to it; at rest it stands a hand's width
 * open, bright. The slider is the widest opening.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, D = 36, ZB = 34, ZW = 50, ZF = 102, ZT = 128, SH = 50, REST = 16;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const sy = (z) => D - 2 - (z - ZW) * 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxO = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, ZT], [W, D, ZT], [0, D, ZT], [W, 0, ZT], [W / 2, D / 2, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the stand: legs from the far corner to the near one, a foot rail at the back
  box(2, 2, 7, 7, 0, ZB, 1.5, 0.6);
  box(2, D - 7, 7, D - 2, 0, ZB, 1.5, 0.6);
  box(5, 3, W - 5, 6, 8, 11, 1.2, 0.5);
  box(W - 7, 2, W - 2, 7, 0, ZB, 1.5, 0.6);
  box(W - 7, D - 7, W - 2, D - 2, 0, ZB, 1.5, 0.6);
  // the base, with the tray's front lip
  const base = box(0, 0, W, D, ZB, ZW, 4, 1.6);
  mk("path", { class: "nf lo", d: seg(P(6, D, ZB + 6), P(W - 6, D, ZB + 6)) }, base.g);
  // the chamber: back wall, far side panel, then the sash, then the near panel
  const back = box(4, 0, W - 4, 7, ZW, ZF, 1.5, 0.6);
  mk("path", { class: "nf lo", d: seg(P(8, 7, ZW + 8), P(W - 8, 7, ZW + 8)) }, back.g);
  box(0, 0, 4, D, ZW, ZF, 1.6, 0.6);
  const sash = mk("path", { class: "sil nf hi" }, g), lip = mk("path", { class: "nf lo" }, g), bar = mk("path", { class: "nf" }, g);
  box(W - 4, 0, W, D, ZW, ZF, 1.6, 0.6);
  // the header over it all, and the exhaust collar
  const head = box(0, 0, W, D, ZF, ZT, 5, 1.8);
  mk("path", { class: "nf lo", d: seg(P(W - 22, D, ZT - 10), P(W - 8, D, ZT - 10)) }, head.g);
  put(solid(g), prism(P, front, disc(W / 2, D / 2, 10), disc(W / 2, D / 2, 8.6), ZT, ZT + 6));

  const sp = spring(REST);
  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    const z0 = ZW + o, z1 = Math.min(z0 + SH, ZT - 3), Q = (x, z) => P(x, sy(z), z);
    sash.setAttribute("d", poly(fillet([Q(4.5, z0), Q(W - 4.5, z0), Q(W - 4.5, z1), Q(4.5, z1)], [2, 2, 2, 2])));
    lip.setAttribute("d", seg(Q(6, z0 + 2.4), Q(W - 6, z0 + 2.4)));
    bar.setAttribute("d", seg(P(W / 2 - 14, sy(z0) + 1.6, z0 + 4), P(W / 2 + 14, sy(z0) + 1.6, z0 + 4)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);
  read.textContent = "rest";

  // the hit: a fixed column over the cabinet; height read on its front edge
  const y0 = P(W / 2, D, 0)[1], dz = y0 - P(W / 2, D, 1)[1];
  const xl = P(0, D, 0)[0] - 8, xr = P(W, 0, 0)[0] + 8;
  function move([x, y]) {
    if (x < xl || x > xr || y < 6 || y > 314) return leave();
    const o = clamp((y0 - y) / dz - ZW, 0, maxO);
    sp.t = o;
    read.textContent = Math.round(o) + " cm";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxO = v; }, destroy: bag.dispose };
}

hairline({
  name: "biosafety",
  means: "A biosafety cabinet on its stand: the sloped glass sash slides up or down to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [20, 38, 48],
  tour: [[190, 205], [179, 131], [200, 165], null],
  mount,
});
