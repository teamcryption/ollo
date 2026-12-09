/**
 * Turbo trainer: a bike's rear wheel clamped by its axle in an A-frame stand
 * on four feet, the tyre pressed on a roller with the resistance unit beside
 * it. The pointer near the stand is effort: the wheel spins round, further
 * and the power higher the closer it comes. At rest the wheel idles, its
 * valve a bright dot. The slider is the spring's stiffness.
 *
 * The pattern: one value follows the pointer (a spring on how close); the hit
 * is the pointer's distance on the ground plane, which never moves.
 */
const {
  Cam, clamp, flatDot, fit, hull, lerp, open, place, poly, proj, rad, rings, prism, facing, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 38, RW = 30, YL = 14, REST = 0.1, XR = -17, ZR = 8.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-32, -YL - 4, 0], [30, YL + 4, 0], [30, -YL - 4, 0], [-32, YL + 4, 0], [-RW, 0, ZC + RW], [RW, 0, ZC + RW]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const W = (a, r, y, x0 = 0, z0 = ZC) => P(x0 + r * Math.cos(a), y, z0 + r * Math.sin(a));
  const circle = (r, y, x0, z0, n = 40) => Array.from({ length: n }, (_, i) => W((i / n) * Math.PI * 2, r, y, x0, z0));
  const side = (y) => {
    for (const x of [-26, 22]) { const [o, i] = rings(x - 4, y - 3, x + 4, y + 3, 2, 0.7); put(solid(g), prism(P, front, o, i, 0, 3)); }
    mk("path", { class: "nf sil", d: seg(P(0, y, ZC), P(-26, y, 3)) + seg(P(0, y, ZC), P(22, y, 3)) + seg(P(0, y, ZC), P(0, 0, ZC)) }, g);
  };
  side(-YL);
  mk("path", { class: "sil", d: poly(hull(circle(RW, -2, 0, ZC, 64).concat(circle(RW, 2, 0, ZC, 64)))) }, g);
  mk("path", { class: "nf lo", d: poly(circle(RW - 4, 2, 0, ZC, 64)) + poly(circle(3, 2, 0, ZC, 16)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g), valve = flatDot(g, C, 1.6, "dot");
  mk("path", { class: "sil", d: poly(hull(circle(4, 0, XR, ZR, 20).concat(circle(4, 6, XR, ZR, 20)))) }, g);
  mk("path", { class: "sil", d: poly(hull(circle(7, 6, XR, ZR, 28).concat(circle(7, 11, XR, ZR, 28)))) }, g);
  mk("path", { class: "nf lo", d: poly(circle(4.5, 11, XR, ZR, 20)) }, g);
  side(YL);

  let last = NaN;
  function draw(t) {
    t = Math.round(t * 1e4) / 1e4;
    if (t === last) return;
    last = t;
    const phi = rad(lerp(-60, 480, t));
    let d = "";
    for (let k = 0; k < 12; k++) { const a = phi + (k * Math.PI) / 6; d += seg(W(a + 0.2, 3, 2), W(a, RW - 4, 2)); }
    spokes.setAttribute("d", d);
    place(valve, W(phi + 0.26, RW - 4.6, 2));
  }

  const sp = spring(REST);
  sp.k = 100 * value; sp.c = 18 * Math.sqrt(value);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  function rest() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  rest();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), d = Math.hypot(x, y);
      if (d > 90) return rest();
      sp.t = clamp(1.15 - d / 60, 0.2, 1);
      read.textContent = Math.round(lerp(60, 420, sp.t)) + "W";
      B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "turbotrainer",
  means: "A turbo trainer holding a bike's rear wheel on its roller: the wheel spins round and the power climbs as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[240, 290], [202, 264], [202, 243], null],
  mount,
});
