/**
 * Biltong box: a tall drying cabinet with a vent on its lid, a rod across
 * its opening and strips of meat hanging from it, and a hinged front door
 * with a handle. The pointer's place across the figure sets the swing: the
 * door opens on its hinge toward the pointer, on a spring, showing the
 * strips drying. At rest it stands ajar, bright. The slider is how wide it
 * may open.
 *
 * The pattern: one part on a continuous input (spring), hit on fixed bands.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 30, Y1 = 26, H = 44, W = 26, T = 1.6, REST = 28;
const STRIPS = [[6.5, 22], [11, 16], [15.5, 26], [20, 18]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [0, Y1, 0], [X1 + W, 0, 0], [X1 + W * 0.87, -13, 0], [0, 0, H], [X1 + W, 0, H], [X1 + W * 0.87, -13, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [o, i] = rings(0, 0, X1, Y1, 3, 1.5);
  const body = solid(g);
  put(body, prism(P, front, o, i, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(4, 24).map((q) => ({ ...q, u: q.u + 13, v: q.v + 12 })), H)) }, body.g);
  // the opening on the face toward us, the rod, and the strips hanging inside
  const face = (x, r) => poly(r.map((q) => P(x, q.u, q.v)));
  mk("path", { d: face(X1, rrect(3, 4, 23, 40, 2.5, 4)) }, g);
  mk("path", { class: "nf lo", d: seg(P(X1 - 3, 4, 37), P(X1 - 3, 22, 37)) }, g);
  for (const [y, len] of STRIPS) mk("path", { d: face(X1 - 2.5, rrect(y - 1.6, 37 - len, y + 1.6, 37.5, 1.4, 4)) }, g);

  // the door: a thin plate hinged on the far edge of the opening face
  const door = solid(g), knob = mk("path", { class: "nf" }, door.g);
  door.sil.classList.add("hi");
  const plate = rrect(0.6, 1.5, W - 0.6, H - 1.5, 2.5, 4), panel = rrect(3, 4, W - 3, H - 4, 1.5, 4);
  let last = NaN;
  function draw(phi) {
    if (phi === last) return;
    last = phi;
    const s = Math.sin(rad(phi)), c = Math.cos(rad(phi));
    const at = (u, z, t) => P(X1 + u * s + t * c, u * c - t * s, z);
    const outFace = 0.612 * (c - s) > 0, tf = outFace ? T : 0;
    door.sil.setAttribute("d", poly(hull(plate.map((q) => at(q.u, q.v, 0)).concat(plate.map((q) => at(q.u, q.v, T))))));
    door.cr.setAttribute("d", poly(panel.map((q) => at(q.u, q.v, tf))));
    knob.setAttribute("d", outFace ? open([at(W - 1.5, 19, T), at(W - 1.5, 19, T + 1.6), at(W - 1.5, 27, T + 1.6), at(W - 1.5, 27, T)]) : "");
  }

  const sp = spring(REST);
  const loop = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(loop.unregister);
  draw(REST);

  // the hit: fixed screen bands, the pointer's place across the figure sets the swing
  const xa = P(X1, Y1, 0)[0], xb = P(X1 + W, -8, 0)[0], yMin = P(0, 0, H)[1] - 16, yMax = P(X1, Y1, 0)[1] + 14;
  const xL = P(0, Y1, 0)[0] - 10, xR = P(X1 + W, -13, 0)[0] + 12;
  function want([sx, sy]) {
    if (sx < xL || sx > xR || sy < yMin || sy > yMax) return null;
    return clamp((sx - xa) / (xb - xa), 0, 1);
  }
  function aim(t) {
    if (t === null) { sp.t = REST; read.textContent = "rest"; }
    else { const phi = 4 + t * (wide - 4); sp.t = phi; read.textContent = Math.round((phi / 120) * 100) + "%"; }
    loop.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(want(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "biltongbox",
  means: "A biltong drying box: the hinged front door swings open toward the pointer, showing the strips hanging inside.",
  rules: [1, 3, 5, 6, 8],
  range: [60, 100, 120],
  tour: [[120, 200], [213, 165], [285, 140], null],
  mount,
});
