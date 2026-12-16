/**
 * Smoke helmet: a fire brigade's smoke helmet on its shoulder plate, a domed
 * shell with a comb over the crown and a window visor hinged above the face
 * opening. The nearer the pointer, the further the visor flips up, on a
 * spring. At rest the visor stands a little open, bright.
 * The slider is how far up the visor may go.
 *
 * The pattern: a continuous falloff on a hinge, hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, proj, prism, rad, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RD = 20, ZN = 10, ZE = 24, HZ = 31, REST = 20;
const F = [Math.cos(rad(25)), Math.sin(rad(25))], W = [-F[1], F[0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = 105 * value;
  const C = Cam(45, 0.5, 3.2);
  const P = proj(C), front = facing(C);
  const hinge = [F[0] * (RD + 2.5), F[1] * (RD + 2.5), HZ];
  /** A point of the visor's frame: s across the hinge, t down the plate, o out of it, at angle a (degrees). */
  const vis = (a, s, t, o) => {
    const ca = Math.cos(rad(a)), sa = Math.sin(rad(a));
    const dir = [F[0] * sa, F[1] * sa, -ca], n = [F[0] * ca, F[1] * ca, sa];
    return [0, 1, 2].map((j) => hinge[j] + (W[j] ?? 0) * s + dir[j] * t + n[j] * o);
  };
  const ext = [[-28, -24, 0], [28, 24, 0], [28, -24, 0], [-28, 24, 0], [0, 0, ZE + RD + 4]];
  for (const a of [REST, 110]) for (const s of [-11, 11]) ext.push(vis(a, s, 20, 2));
  fit(C, ext, 200, 168);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, rrect(-28, -24, 28, 24, 20, 6), rrect(-26, -22, 26, 22, 18, 6), 0, 6));
  put(solid(g), prism(P, front, circ(RD, 48), circ(RD - 1.6, 48), 6, ZN));
  const dome = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); dome.push(...ringAt(P, circ(RD * Math.cos(t) + 0.01, 40), ZE + RD * Math.sin(t))); }
  mk("path", { d: poly(hull(dome.concat(ringAt(P, circ(RD, 40), ZN)))), class: "sil" }, g);
  // the comb: a thin arched fin over the crown, front to back
  const arc = (r) => Array.from({ length: 13 }, (_, i) => { const t = rad(25 + (i / 12) * 130), c = Math.cos(t) * r; return P(F[0] * c, F[1] * c, ZE + Math.sin(t) * r); });
  mk("path", { d: poly(arc(RD + 4).concat(arc(RD - 1).reverse())), class: "" }, g);
  // the face opening, on the plane the visor closes onto
  const face = rrect(-9, 13, 9, 29, 4, 4).map((q) => P(F[0] * (RD + 0.6) + W[0] * q.u, F[1] * (RD + 0.6) + W[1] * q.u, q.v));
  mk("path", { d: poly(face), class: "nf lo" }, g);
  const plate = mk("path", { class: "sil hi" }, g), pane = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const a = Math.round(sp.x * 20) / 20;
    if (a === last) return;
    last = a;
    const outline = rrect(-11, 0, 11, 20, 4, 4), win = rrect(-7, 4, 7, 15, 3, 4);
    const pts = outline.map((q) => P(...vis(a, q.u, q.v, 0))).concat(outline.map((q) => P(...vis(a, q.u, q.v, 1.8))));
    plate.setAttribute("d", poly(hull(pts)));
    const out = Math.cos(rad(a)) * F[0] + Math.cos(rad(a)) * F[1] + Math.sin(rad(a)) * 0.5 > 0;
    pane.setAttribute("d", out ? poly(win.map((q) => P(...vis(a, q.u, q.v, 1.8)))) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function lift(near) {
    sp.t = near === null ? REST : lerp(REST, top, near);
    read.textContent = near === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      lift(r > 120 ? null : clamp(1 - (r - 18) / 80, 0.05, 1));
    },
    leave: () => lift(null),
  }));
  bag.add(() => svg.replaceChildren());
  lift(null);
  draw();
  return { set: (v) => { top = 105 * v; }, destroy: bag.dispose };
}

hairline({
  name: "smokehelmet",
  means: "A fire brigade smoke helmet: the nearer the pointer comes, the further its window visor flips up off the face.",
  rules: [3, 4, 5, 8],
  range: [0.5, 1, 1.05],
  tour: [[223, 244], [191, 146], [209, 264], null],
  mount,
});
