/**
 * Farmhouse: a two-storey gabled house with a porch wrapped round two sides,
 * posts, rails and steps, and a lower wing with its chimney. Moving the
 * pointer across the house raises the porch roof on its hinge at the wall,
 * both sides of the corner together, and swings the front door out onto the
 * porch. At rest the roof is down, bright, and the door stands ajar. The
 * slider is how far the door goes.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen x, which nothing on screen moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 42, Y = 38, D = 14, ZP = 4, ZE = 40, ZW = 22, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value, hot = false;
  const C = Cam(45, 0.5, 2.22);
  fit(C, [[-40, -8, 0], [X + D + 5, -8, 0], [X + D + 5, Y + D + 12, 0], [-40, Y + D + 12, 0], [X / 2, -5, ZE + 19]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const flat = (pts, r = 1) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const onY = (y, x0, x1, z0, z1) => flat([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  const onX = (x, y0, y1, z0, z1) => flat([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
  const pane = (d, bars) => { mk("path", { d }, g); mk("path", { class: "nf lo", d: bars }, g); };
  const winY = (y, x0, x1, z0, z1) => pane(onY(y, x0, x1, z0, z1), seg(P((x0 + x1) / 2, y, z0), P((x0 + x1) / 2, y, z1)) + seg(P(x0, y, (z0 + z1) / 2), P(x1, y, (z0 + z1) / 2)));
  const winX = (x, y0, y1, z0, z1) => pane(onX(x, y0, y1, z0, z1), seg(P(x, (y0 + y1) / 2, z0), P(x, (y0 + y1) / 2, z1)) + seg(P(x, y0, (z0 + z1) / 2), P(x, y1, (z0 + z1) / 2)));
  /** A gabled block: u runs along the ridge from u0 to u1, v across it from v0 to v1. */
  function gable(swap, u0, u1, v0, v1, z0, ze, rise) {
    const q = swap ? (u, v, z) => [v, u, z] : (u, v, z) => [u, v, z], vm = (v0 + v1) / 2, o = 4, t = 2.2;
    const a = u0 - o, b = u1 + o, zr = ze + rise, lo = ze - (rise * o) / (v1 - vm);
    const body = [];
    for (const u of [u0, u1]) for (const [v, z] of [[v0, z0], [v1, z0], [v0, ze], [v1, ze], [vm, zr]]) body.push(P(...q(u, v, z)));
    mk("path", { d: flat([q(a, vm, zr + t), q(b, vm, zr + t), q(b, v0 - o, lo + t), q(a, v0 - o, lo + t)]) }, g);
    const h = hull(body);
    mk("path", { class: "sil", d: poly(fillet(h, h.map(() => 1.4))) }, g);
    mk("path", { class: "sil", d: flat([q(a, vm, zr + t), q(a, v1 + o, lo + t), q(a, v1 + o, lo), q(b, v1 + o, lo), q(b, vm, zr), q(b, v0 - o, lo), q(b, v0 - o, lo + t), q(b, vm, zr + t)]) }, g);
    let d = open([P(...q(a, v1 + o, lo + t)), P(...q(b, v1 + o, lo + t)), P(...q(b, vm, zr + t))]);
    for (const k of [0.34, 0.67]) { const v = lerp(vm, v1 + o, k), z = lerp(zr, lo, k) + t; d += seg(P(...q(a + 1, v, z)), P(...q(b - 1, v, z))); }
    mk("path", { class: "nf lo", d }, g);
  }

  box(g, -42, -8, X + D + 5, Y + D + 12, 0, 1.6, 6, 1.6);
  gable(false, -34, 2, 6, 32, 1.6, 20, 11);
  box(g, -24, 15, -16, 23, 28, 41, 0.8, 0.9);
  winY(32, -29, -20, 7, 15);
  winY(32, -14, -5, 7, 15);
  // the porch deck runs under the house and shows on two sides of it
  box(g, -2, 2, X + D, Y + D, 1.6, ZP, 1.2, 1);
  gable(true, 0, Y, 0, X, ZP, ZE, 17);
  winY(Y, 6, 15, 27, 37);
  winY(Y, 27, 36, 27, 37);
  winY(Y, 17.5, 24.5, 43, 49);
  for (const y of [6, 23]) winX(X, y, y + 9, 25, 34);
  winY(Y, 2.5, 11, 8, 17);
  winY(Y, 31, 39.5, 8, 17);
  for (const y of [6, 23]) winX(X, y, y + 9, 8, 17);
  mk("path", { d: onY(Y, 16, 26, ZP, 18.5) }, g);
  mk("path", { class: "nf lo", d: seg(P(18.5, Y, ZP), P(18.5, Y, 18)) + seg(P(18.5, Y, ZP + 3.5), P(26, Y, ZP + 3.5)) }, g);
  const leaf = mk("path", {}, g), panel = mk("path", { class: "nf lo" }, g);

  // rails, then the posts in front of them
  const m = D - 2, rail = (a, b) => [ZP + 2, ZP + 6].map((z) => seg(P(a[0], a[1], z), P(b[0], b[1], z))).join("");
  const bal = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1), x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); return seg(P(x, y, ZP + 2), P(x, y, ZP + 6)); }).join("");
  const run = [[[X + m, 4], [X + m, 21]], [[X + m, 21], [X + m, Y + m]], [[0, Y + m], [14, Y + m]], [[28, Y + m], [X + m, Y + m]]];
  mk("path", { class: "nf", d: run.map(([a, b]) => rail(a, b)).join("") }, g);
  mk("path", { class: "nf lo", d: run.map(([a, b]) => bal(a, b, 4)).join("") }, g);
  for (const [x, y] of [[X + m, 4], [X + m, 21], [0, Y + m], [14, Y + m], [28, Y + m], [X + m, Y + m]]) box(g, x - 1, y - 1, x + 1, y + 1, ZP, 15.6, 0.4, 0.5);
  box(g, 14, Y + D, 28, Y + D + 3.4, 1.6, 3.2, 0.6, 0.6);
  box(g, 14, Y + D + 3.4, 28, Y + D + 6.6, 1.6, 2.3, 0.6, 0.4);
  const roof = mk("path", { class: "sil hi" }, g), seams = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    const a = rad(v * far), w = 9.6, c = Math.cos(a), s = Math.sin(a);
    const at = (r, z) => [16 + r * c, Y + 0.5 + r * s, z];
    leaf.setAttribute("d", flat([at(0, ZP), at(w, ZP), at(w, 18.2), at(0, 18.2)], 0.8));
    panel.setAttribute("d", flat([at(2, 7), at(w - 2, 7), at(w - 2, 15.6), at(2, 15.6)], 0.6));
    const th = rad(lerp(-19, 28, clamp((v - REST) / (1 - REST), 0, 1))), R = D + 3, o = R * Math.cos(th), z = ZW + R * Math.sin(th), e = z - 1.6, x0 = -4, y0 = 0;
    roof.setAttribute("d", flat([[x0, Y, ZW], [x0, Y + o, z], [x0, Y + o, e], [X + o, Y + o, e], [X + o, y0, e], [X + o, y0, z], [X, y0, ZW], [X, Y, ZW]], 0.8));
    let d = open([P(x0, Y + o, z), P(X + o, Y + o, z), P(X + o, y0, z)]) + seg(P(X, Y, ZW), P(X + o, Y + o, z));
    for (const x of [7, 18, 29, 40]) d += seg(P(x, Y, ZW), P(x, Y + o, z));
    for (const y of [11, 22, 33]) d += seg(P(X, y, ZW), P(X + o, y, z));
    seams.setAttribute("d", d);
  }
  const say = () => { read.textContent = hot ? Math.round(sp.t * far) + "°" : "rest"; };
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    if (sp.x !== last) { draw(sp.x); last = sp.x; }
    return moving;
  });
  bag.add(B.unregister);
  function aim(p) {
    hot = !!p;
    sp.t = p ? lerp(REST, 1, clamp((p[0] - 70) / 190, 0, 1)) : REST;
    say();
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; last = NaN; say(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "farmhouse",
  means: "A farmhouse with a wrap-round porch: moving across it raises the porch roof on its hinge and swings the front door open.",
  rules: [1, 3, 5, 8],
  range: [70, 105, 125],
  tour: [[130, 150], [200, 190], [262, 158], null],
  mount,
});
