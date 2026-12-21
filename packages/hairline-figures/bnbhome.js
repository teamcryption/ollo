/**
 * Guest house: a small gabled house on its plot, a chimney on the roof, a
 * door up two steps in the gable end, two front windows with flower boxes
 * under them, and an iron bracket at the corner with a blank sign hung from
 * two chains. The pointer is a breeze: the sign swings on a spring toward the
 * side the pointer is on, farther the farther out it is. At rest it hangs a
 * little askew, bright. The slider is how far it may swing.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the pointer
 * is read in screen x against the bracket's fixed point, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X = 56, Y = 40, ZB = 2, ZW = 34, ZR = 54, t = 2.5, K = (ZR - ZW) / 20, REST = 12, AX = 53, AZ = 31;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-8, -8, 0], [X + 14, -8, 0], [X + 14, Y + 24, 0], [-8, Y + 24, 0], [X / 2, 20, ZR + 12]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const flat = (pts, r = 1, cls) => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))), ...(cls ? { class: cls } : {}) }, g);
  const at = (y) => ZR - K * Math.abs(y - 20);
  box(-8, -8, X + 14, Y + 24, 0, ZB, 6, 1.8);
  // the far slope, then the walls with their gables, then the near slope
  flat([[-4, 20, ZR + t], [X + 4, 20, ZR + t], [X + 4, -4, at(-4) + t], [X + 4, -4, at(-4)], [X + 4, 20, ZR]], 1);
  const w = [];
  for (const x of [0, X]) for (const y of [0, Y]) w.push(P(x, y, ZB), P(x, y, ZW));
  for (const x of [0, X]) w.push(P(x, 20, ZR));
  const h = hull(w);
  mk("path", { class: "sil", d: poly(fillet(h, h.map(() => 1.2))) }, g);
  // the chimney stands behind the ridge
  box(14, 6, 22, 13, at(9), ZR + 10, 1, 0.8);
  flat([[-4, 20, ZR + t], [X + 4, 20, ZR + t], [X + 4, Y + 4, at(Y + 4) + t], [X + 4, Y + 4, at(Y + 4)], [-4, Y + 4, at(Y + 4)], [-4, Y + 4, at(Y + 4) + t]], 1.2, "sil");
  mk("path", { class: "nf lo", d: seg(P(X + 4, Y + 4, at(Y + 4) + t), P(X + 4, 20, ZR + t)) + seg(P(X + 4, 20, ZR + t), P(X + 4, -4, at(-4) + t)) }, g);
  // the door up two steps, in the gable end, and a round window over it
  flat([[X, 13, ZB + 4], [X, 25, ZB + 4], [X, 25, 24], [X, 13, 24]], 1.4);
  mk("path", { class: "nf lo", d: seg(P(X, 19, ZB + 4), P(X, 19, 24)) }, g);
  const o = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push(P(X, 19 + 3.6 * Math.cos(a), 38 + 3.6 * Math.sin(a))); }
  mk("path", { d: poly(o) }, g);
  box(X, 11, X + 5, 27, ZB, ZB + 2, 0.8, 0.6);
  box(X, 12, X + 2.5, 26, ZB + 2, ZB + 4, 0.8, 0.6);
  // two windows, each with its flower box and flowers
  for (const x0 of [5, 26]) {
    flat([[x0, Y, 12], [x0 + 14, Y, 12], [x0 + 14, Y, 26], [x0, Y, 26]], 1.2);
    mk("path", { class: "nf lo", d: seg(P(x0 + 7, Y, 12), P(x0 + 7, Y, 26)) }, g);
    box(x0 - 1, Y, x0 + 15, Y + 4, 8, 12, 1, 0.7);
    for (let k = 0; k < 4; k++) place(flatDot(g, C, 1.3, k % 2 ? "dot off" : "dot m"), P(x0 + 1.5 + k * 3.7, Y + 2, 13.2));
  }
  // the bracket, its chains and the sign
  box(AX - 1.2, Y, AX + 1.2, Y + 2, AZ - 3, AZ + 1.5, 0.5, 0.4);
  mk("path", { class: "nf sil", d: seg(P(AX, Y + 1, AZ), P(AX, Y + 21, AZ)) + seg(P(AX, Y + 1, AZ - 4), P(AX, Y + 8, AZ)) }, g);
  const chains = mk("path", { class: "nf lo" }, g), sign = mk("path", { class: "sil hi" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-3) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a)), q = (y, d) => P(AX + d * s, y, AZ - d * c);
    chains.setAttribute("d", seg(q(Y + 6, 0), q(Y + 6, 4)) + seg(q(Y + 18, 0), q(Y + 18, 4)));
    const pts = [q(Y + 4, 4), q(Y + 20, 4), q(Y + 20, 16), q(Y + 4, 16)];
    sign.setAttribute("d", poly(fillet(pts, [1, 1, 1, 1])));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pivot = P(AX, Y + 12, AZ);
  function aim(p) {
    sp.t = p ? clamp((p[0] - pivot[0]) / 50, -1, 1) * 40 * reach : REST;
    read.textContent = p ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bnbhome",
  means: "A small guest house with flower boxes: its hanging sign swings toward the pointer, farther the farther out it is.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[120, 200], [238, 250], [320, 230], null],
  mount,
});
