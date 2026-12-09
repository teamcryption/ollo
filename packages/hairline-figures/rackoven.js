/**
 * Rack oven: a tall oven with a hood on top, a door hung on the left of its
 * front, and inside a rack of shelves on a turntable. The pointer is how far
 * the hand opens it: along the figure the door swings out on a spring and the
 * rack turns with it, the rack bright. At rest the door stands ajar, bright.
 * The slider is how quickly the door follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is a fixed
 * band across the rest pose's screen box. The front is a plate with the
 * opening cut out, painted over the rack, so the rack shows only through it.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y1 = 22, HX = -20, DW = 36, Z0 = 6, Z1 = 64, RCX = -2, RCY = 10, RH = 8, REST = 16, B0 = 4, B1 = 105;
const SHELF = [14, 24, 34, 44];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [[-28, -22, 0], [28, 22, 0], [28, -22, 0], [-28, 22, 0], [-20, -18, 80], [16, 10, 80], [HX, Y1 + DW + 3, 0], [HX, Y1 + DW + 3, Z1]];
  fit(C, ext, 196, 166);
  const P = proj(C), front = facing(C);
  const box0 = ext.slice(0, 6).map((q) => P(...q)), xs = box0.map((q) => q[0]), ys = box0.map((q) => q[1]);
  const L = Math.min(...xs), R = Math.max(...xs), T = Math.min(...ys), Bm = Math.max(...ys);
  const g = mk("g", {}, svg);

  const [bo, bi] = rings(-28, -22, 28, 22, 7, 1.8);
  put(solid(g), prism(P, front, bo, bi, 0, 72));
  const [ho, hi] = rings(-20, -18, 16, 10, 4, 1.2);
  put(solid(g), prism(P, front, ho, hi, 72, 80));

  const rack = mk("path", { class: "nf sil" }, g), shelves = mk("path", { class: "nf lo" }, g);
  // the front plate: the face's flat part, with the opening wound the other way so it stays open
  const face = (x0, x1, z0, z1, r) => rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, Y1, q.v));
  const opening = face(-18, 14, 8, 62, 3).reverse();
  mk("path", { class: "fo", d: poly(face(-21.5, 21.5, 1.5, 70.5, 2)) + poly(opening) }, g);
  const knobs = [52, 45, 38].map((z) => poly(Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(18.5 + 1.4 * Math.cos(t), Y1, z + 1.4 * Math.sin(t)); }))).join("");
  mk("path", { class: "nf lo", d: poly(opening) + knobs }, g);
  const door = solid(g), grip = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const b = sp.x;
    if (Math.abs(b - last) < 1e-3) return;
    last = b;
    const cb = Math.cos(rad(b)), sb = Math.sin(rad(b));
    // the door: s along it from the hinge, h out from its inner face
    const D = (s, z, h) => P(HX + s * cb - h * sb, Y1 + s * sb + h * cb, z);
    const panel = rrect(0, Z0, DW, Z1, 3, 4);
    door.sil.setAttribute("d", poly(hull(panel.map((q) => D(q.u, q.v, 0)).concat(panel.map((q) => D(q.u, q.v, 2.6))))));
    door.cr.setAttribute("d", poly(rrect(3, Z0 + 3, DW - 3, Z1 - 3, 2, 4).map((q) => D(q.u, q.v, 2.6))));
    grip.setAttribute("d", seg(D(DW - 5, 26, 2.6), D(DW - 5, 26, 5.4)) + seg(D(DW - 5, 44, 2.6), D(DW - 5, 44, 5.4)) + seg(D(DW - 5, 26, 5.4), D(DW - 5, 44, 5.4)));
    // the rack turns with the door
    const ga = rad(20 + b * 1.3), cg = Math.cos(ga), sg = Math.sin(ga);
    const foot = [[-RH, -RH], [RH, -RH], [RH, RH], [-RH, RH]].map(([u, v]) => [RCX + u * cg - v * sg, RCY + u * sg + v * cg]);
    const ring = (z) => poly(foot.map(([x, y]) => P(x, y, z)));
    rack.setAttribute("d", ring(56) + ring(Z0) + foot.map(([x, y]) => seg(P(x, y, Z0), P(x, y, 56))).join(""));
    shelves.setAttribute("d", SHELF.map(ring).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t === null ? REST : lerp(B0, B1, t);
    door.sil.classList.toggle("hi", t === null);
    rack.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(lerp(B0, B1, t)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx >= L && sx <= R && sy >= T && sy <= Bm ? clamp((sx - L) / (R - L), 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rackoven",
  means: "A rotating rack oven: the pointer swings the door open on a spring, and the rack of shelves inside turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 150], [200, 170], [250, 190], null],
  mount,
});
