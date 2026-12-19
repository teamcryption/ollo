/**
 * Venturi tube: a flanged pipe that narrows to a short throat and opens again
 * through a long diffuser, standing on two saddles, a dial gauge on a stem
 * over the throat. Air streams in from the far end. The pointer sets the flow:
 * the farther it is from the throat the faster the air, and the gauge needle
 * climbs on a spring with the throat's suction. At rest the needle sits low.
 * The slider is how quickly the needle follows.
 *
 * The pattern: a continuous value (terrain's spring, on one needle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 22, GX = -10, GZ = ZC + 37, GR = 13, REST = 6, MAX = 30;
const H = [Math.SQRT1_2, -Math.SQRT1_2, 0], N = [Math.SQRT1_2, Math.SQRT1_2, 0];
// stations along the pipe: [x, radius]
const PIPE = [[[-66, 18], [-62, 18]], [[-62, 14], [-48, 14]], [[-48, 14], [-18, 6.5]], [[-18, 6.5], [-2, 6.5]], [[-2, 6.5], [52, 14]], [[52, 18], [56, 18]]];
const vis = (t) => Math.cos(t) * 0.61 + Math.sin(t) * 0.5 > 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-96, 0, ZC], [96, 0, ZC], [-66, 18, ZC - 18], [56, 18, ZC - 18], [-66, -18, ZC + 18], [56, -18, ZC + 18], [GX, 0, GZ + GR + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return { t, p: P(x, r * Math.cos(t), ZC + r * Math.sin(t)) }; });
  // incoming air: streamlines, painted behind the pipe
  mk("path", { class: "nf dash", d: [-10, 0, 10].map((y) => seg(P(-98, y * 1.2, ZC + y * 0.3), P(-70, y * 0.8, ZC + y * 0.2))).join("") }, g);
  for (const x of [-56, 44]) {
    const [o, i] = rings(x - 4, -10, x + 4, 10, 2, 1);
    put(solid(g), prism(P, front, o, i, 0, ZC - 8));
  }
  PIPE.forEach(([[x0, r0], [x1, r1]], k) => {
    mk("path", { class: "sil", d: poly(hull(ring(x0, r0).map((q) => q.p).concat(ring(x1, r1).map((q) => q.p)))) }, g);
    if (k > 0 && k < PIPE.length - 1) mk("path", { class: "nf lo", d: open(ring(x0, r0, 40).filter((q) => vis(q.t)).map((q) => q.p)) }, g);
  });
  // the open mouth, and air leaving it
  mk("path", { class: "nf lo", d: poly(ring(56, 13, 40).map((q) => q.p)) }, g);
  const jet = mk("path", { class: "nf dash" }, g);
  // the gauge: a stem off the throat, a dial facing the viewer
  put(solid(g), prism(P, front, rings(GX - 1.4, -1.4, GX + 1.4, 1.4, 1.4, 0.5)[0], null, ZC + 6, GZ - GR + 1));
  const dial = (off, r, n = 40) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(GX + H[0] * r * Math.cos(t) + N[0] * off, H[1] * r * Math.cos(t) + N[1] * off, GZ + r * Math.sin(t));
  });
  mk("path", { class: "sil", d: poly(hull(dial(-3, GR).concat(dial(0, GR)))) }, g);
  mk("path", { class: "nf lo", d: poly(dial(0.1, GR - 1.6)) }, g);
  const at = (a, r) => P(GX + H[0] * r * Math.sin(a) + N[0] * 0.2, H[1] * r * Math.sin(a) + N[1] * 0.2, GZ + r * Math.cos(a));
  const ang = (v) => rad(-130 + (260 * v) / MAX);
  const ticks = [];
  for (let k = 0; k <= 6; k++) ticks.push(seg(at(ang((k * MAX) / 6), GR - 2.4), at(ang((k * MAX) / 6), GR - 4)));
  mk("path", { class: "nf lo", d: ticks.join("") }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "nf", d: poly(dial(0.3, 1.3, 12)) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const a = ang(clamp(sp.x, 0, MAX));
    needle.setAttribute("d", seg(at(a + Math.PI, 2), at(a, GR - 3)));
    const len = 6 + sp.x * 1.1;
    jet.setAttribute("d", [-6, 0, 6].map((y) => seg(P(60, y * 1.3, ZC + y * 0.3), P(60 + len, y * (1.3 + len / 40), ZC + y * 0.4))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(over) {
    if (over) {
      const v = clamp(3 + Math.hypot(over[0] - GX, over[1]) * 0.3, 0, MAX);
      sp.t = v;
      read.textContent = Math.round(v) + " inHg";
    } else { sp.t = REST; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(Math.abs(x) < 110 && Math.abs(y) < 70 ? [x, y] : null);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "venturitube",
  means: "A venturi tube with a dial over its throat: air streams through, and the suction gauge climbs as the pointer moves away.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[185, 267], [300, 235], [155, 104], null],
  mount,
});
