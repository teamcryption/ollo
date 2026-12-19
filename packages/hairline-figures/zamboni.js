/**
 * Ice resurfacer: a boxy resurfacing machine on a rounded rink slab, a snow
 * hopper on its back, the driver's seat up front and a wide conditioner
 * trailing behind. The pointer is a spot on the ice: the machine drives
 * there and the fresh glossy strip it lays behind it stretches with it. At
 * rest it is a third of the way down the rink, its strip bright. The slider
 * is the spring's stiffness.
 *
 * The pattern: one part follows the pointer (a spring on its x); the hit is
 * the pointer on the ice plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 140, WD = 64, YC = 32, BW = 40, BL = 34, X0 = 30, X1 = L - BL - 4, REST = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, -4], [L, WD, -4], [L, 0, -4], [0, WD, -4], [L - 40, YC, 30], [40, YC, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the rink: one rounded slab, a dashed centre line and the centre circle on the ice
  put(solid(g), prism(P, front, rrect(0, 0, L, WD, 16, 14), rrect(1.6, 1.6, L - 1.6, WD - 1.6, 14.4, 14), -4, 0));
  const ring = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; ring.push(P(L / 2 + 9 * Math.cos(a), YC + 9 * Math.sin(a), 0)); }
  mk("path", { class: "dash", d: seg(P(L / 2, 3, 0), P(L / 2, WD - 3, 0)) }, g);
  mk("path", { class: "nf lo", d: poly(ring) }, g);

  // the fresh ice behind the machine: the bright mark
  const strip = mk("path", { class: "nf hi" }, g), gloss = mk("path", { class: "nf lo" }, g);
  const cond = solid(g), body = solid(g), wheels = mk("path", { class: "nf lo" }, body.g);
  const hop = solid(g), back = solid(g), seat = solid(g);

  const box = (el, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };
  const wheel = (x) => { const o = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push(P(x + 4 * Math.cos(a), YC + 16, 5.5 + 4 * Math.sin(a))); } return poly(o); };

  let last = NaN;
  function draw(X) {
    X = Math.round(X * 100) / 100;
    if (X === last) return;
    last = X;
    const xe = X - 9;
    strip.setAttribute("d", poly([P(4, YC - BW / 2, 0), P(xe, YC - BW / 2, 0), P(xe, YC + BW / 2, 0), P(4, YC + BW / 2, 0)]));
    const gl = [];
    for (let k = 1; k < 4; k++) { const x = 4 + ((xe - 4) * k) / 4; if (xe - 4 > 16) gl.push(open([P(x - 3, YC + BW / 2 - 6, 0), P(x + 3, YC - BW / 2 + 6, 0)])); }
    gloss.setAttribute("d", gl.join(""));
    box(cond, X - 9, YC - BW / 2, X + 1, YC + BW / 2, 1.5, 9, 3, 1);
    box(body, X, YC - 16, X + BL, YC + 16, 1.5, 16, 5, 1.4);
    wheels.setAttribute("d", wheel(X + 7) + wheel(X + BL - 7));
    box(hop, X + 2, YC - 14, X + 22, YC + 14, 16, 28, 4, 1.2);
    box(back, X + 24, YC + 2, X + 26.5, YC + 13, 16, 26, 1.2, 0.5);
    box(seat, X + 24, YC + 2, X + 31, YC + 13, 16, 20, 1.6, 0.6);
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
      const [x, y] = unproj(C, sx, sy, 0);
      if (x < -6 || x > L + 6 || y < -6 || y > WD + 6) return rest();
      sp.t = clamp(x - BL / 2, X0, X1);
      read.textContent = Math.round(((sp.t - 13) / L) * 60) + "m";
      B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "zamboni",
  means: "An ice resurfacer on a rink: it drives to the spot under the pointer, laying a glossy fresh strip of ice behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[184, 157], [248, 189], [243, 231], null],
  mount,
});
