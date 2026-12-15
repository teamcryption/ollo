/**
 * Key safe house: a house that is its own lock. A keyhole plate sits on the
 * gable front and a big key stands in it. The pointer's place across the
 * drawing turns the key, and the two slopes of the roof swing open from the
 * ridge, showing the bed made up under the eaves. At rest the key is a little
 * turned and the roof is shut. The slider is how far the roof opens.
 *
 * The pattern: one continuous number on a spring; the hit is the pointer's
 * screen x, which nothing moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, Y0 = -34, Y1 = 24, EAVE = 42, RISE = 29, KZ = 22, REST = 0.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.12);
  fit(C, [[-72, Y1, 50], [74, Y0, 50], [0, 74, 8], [-W, Y0, 88], [W + 6, Y1 + 6, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1.2) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const line = (d, parent = g, cls = "nf lo") => mk("path", { class: cls, d }, parent);
  // a round-cornered outline on the front wall (y fixed) or the side wall (x fixed)
  const onY = (y, pts, r) => poly(fillet(pts, pts.map(() => r), 4).map(([x, z]) => P(x, y, z)));
  const rect = (a0, z0, a1, z1) => [[a0, z0], [a1, z0], [a1, z1], [a0, z1]];

  // the plinth, the stack behind, and the far gable with its window
  box(-W - 7, Y0 - 5, W + 7, Y1 + 7, -5, 0, 4, 1.5);
  box(-21, Y0 + 1, -9, Y0 + 11, 20, 84, 1.2, 1);
  box(-23, Y0 - 1, -7, Y0 + 13, 84, 88, 1.2, 1);
  const gable = [[-W, 0], [W, 0], [W, EAVE], [0, EAVE + RISE], [-W, EAVE]];
  line(onY(Y0, gable, 0.8), g, "sil");
  // the attic floor and the bed on it
  line(poly([P(-W, Y0, EAVE), P(W, Y0, EAVE), P(W, Y1, EAVE), P(-W, Y1, EAVE)]), g, "lo");
  box(-13, Y0 + 3, 17, Y0 + 7, EAVE, EAVE + 15, 1.5, 0.8);
  box(-12, Y0 + 7, 16, Y1 - 12, EAVE, EAVE + 7, 3, 1.2);
  box(-8, Y0 + 9, 12, Y0 + 19, EAVE + 7, EAVE + 11, 3, 1.2);
  const left = mk("g", {}, g);
  // the side wall, one window in it
  line(poly([P(W, Y0, 0), P(W, Y1, 0), P(W, Y1, EAVE), P(W, Y0, EAVE)]), g, "sil");
  const win = fillet(rect(-18, 12, 8, 32), [1.5, 1.5, 1.5, 1.5], 4).map(([y, z]) => P(W, y, z));
  line(poly(win) + seg(P(W, -5, 12), P(W, -5, 32)) + seg(P(W, -18, 22), P(W, 8, 22)));
  // the gable front, its two windows, the eye in the gable, and the keyhole plate
  line(onY(Y1, gable, 0.8), g, "sil");
  const disc = (cx, cz, r) => poly(circ(r, 32).map((q) => P(cx + q.u, Y1, cz + q.v)));
  line(onY(Y1, rect(-25, 20, -14, 35), 1.2) + onY(Y1, rect(14, 20, 25, 35), 1.2) + disc(0, 54, 5));
  line(onY(Y1, rect(-9, 5, 9, 41), 8.9), g, "");
  line(disc(0, KZ, 5));
  const right = mk("g", {}, g);
  const slopes = [-1, 1].map((s) => ({ s, sil: line("", s < 0 ? left : right, "sil"), cr: line("", s < 0 ? left : right) }));
  const key = mk("g", {}, g), bit = line("", key, "sil"), bow = line("", key, "sil"), hole = line("", key, ""), collar = line("", key, "sil");

  /** A slope of the roof at an angle up from the horizontal, hinged on its eave. */
  function slope(o, open01) {
    const a = rad(lerp(44, 200, open01)), L = 43.5, c = Math.cos(a), n = Math.sin(a), T = 3.2;
    const at = (l, t) => [o.s * (W + 2 - c * l + n * t), EAVE - 1 + n * l + c * t];
    const prof = fillet([at(-3, 0), at(L, 0), at(L, T), at(-3, T)], [1, 1, 1, 1], 3);
    const end = (y) => prof.map(([x, z]) => P(x, y, z));
    o.sil.setAttribute("d", poly(hull(end(Y0 - 3).concat(end(Y1 + 4)))));
    const top = open01 < 0.62 || o.s < 0 ? T : 0, q = (l, y) => { const [x, z] = at(l, o.s < 0 && open01 > 0.1 ? 0 : top); return P(x, y, z); };
    o.cr.setAttribute("d", poly([q(0, Y0), q(L - 3, Y0), q(L - 3, Y1 + 1), q(0, Y1 + 1)]) + seg(q(L / 2 - 1, Y0), q(L / 2 - 1, Y1 + 1)));
  }
  function drawKey(deg) {
    const a = rad(90 - deg), u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
    const at = (y, r, t) => P(u[0] * r + n[0] * t, y, KZ + u[1] * r + n[1] * t);
    const tube = (y, r) => circ(r, 20).map((q) => P(q.u, y, KZ + q.v));
    bit.setAttribute("d", poly(hull(tube(Y1, 3.2).concat(tube(Y1 + 26, 3.2)))));
    collar.setAttribute("d", poly(hull(tube(Y1 + 16, 5.4).concat(tube(Y1 + 20, 5.4)))));
    const side = (r, t) => circ(r, 40).map((q) => at(Y1 + 36 + q.u, q.v * 1.12, t));
    bow.setAttribute("d", poly(hull(side(14, 2.2).concat(side(14, -2.2)))));
    hole.setAttribute("d", poly(side(7.5, n[0] >= 0 && n[1] >= 0 ? 2.2 : n[1] > 0.5 ? 2.2 : -2.2)));
  }

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const t = clamp(sp.x, 0, 1);
    drawKey(90 * t);
    slopes.forEach((o) => slope(o, clamp((t - 0.12) / 0.88, 0, 1) * reach));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 190, 0, 1) : REST;
    [bow, bit, collar].forEach((e) => e.classList.toggle("hi", !p || sp.t < 0.5));
    slopes[1].sil.classList.toggle("hi", !!p && sp.t >= 0.5);
    read.textContent = p ? Math.round(sp.t * 90) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "keysafehouse",
  means: "A house that is its own lock: the pointer turns the big key in the front, and the roof swings open from the ridge.",
  rules: [1, 3, 5, 6],
  range: [0.7, 0.9, 1],
  tour: [[150, 200], [210, 150], [290, 160], null],
  mount,
});
