/**
 * Canary resuscitator: a small box with a round-windowed door on its front,
 * a perch inside and an oxygen cylinder lying on top, its valve wheel at the
 * end. The pointer's place along the box is how far it is opened: the valve
 * wheel turns and the door swings out on its hinge. At rest the door stands
 * ajar, bright. The slider is how quickly it follows (a stiffer or softer
 * spring).
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, rad, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/** A rounded solid: a ring in the U-V plane at o, extruded ±h along W; the crease is on the face toward the viewer. */
function shape(P, o, U, V, W, [outer, inner], h) {
  const at = (ring, w) => ring.map((q) => P(...add(add(add(o, U, q.u), V, q.v), W, w)));
  const s = (W[0] + W[1]) * 0.61 + W[2] * 0.5 >= 0 ? 1 : -1;
  return { sil: poly(hull(at(outer, -h).concat(at(outer, h)))), crease: poly(at(inner, s * h)) };
}
const box = (a, b, r, i = 1.4) => [rrect(-a, -b, a, b, r), rrect(-a + i, -b + i, a - i, b - i, Math.max(0.3, r - i))];
const cyl = (R, i = 1.4) => [circ(R, 32), circ(R - i, 32)];

const BX = 30, BY = 20, BZ = 44, DW = 16, DZ = 22, DH = 14, CR = 7, F1 = 100, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, -4, BZ + 2 * CR], [-DW, BY + 2 * DW, DZ + DH], [-DW, BY + 2 * DW, DZ - DH], [12, BY + 26, DZ - DH]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  put(solid(g), shape(P, [0, 0, BZ / 2], X, Y, Z, box(BX, BY, 4, 2), BZ / 2));
  const cc = [0, -4, BZ + CR];
  put(solid(g), shape(P, cc, Y, Z, X, cyl(CR, 1.4), 23));
  const wc = [25.5, -4, BZ + CR];
  put(solid(g), shape(P, wc, Y, Z, X, cyl(5, 1.2), 1.2));
  const spoke = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf lo", d: poly(rrect(-DW, DZ - DH, DW, DZ + DH, 2).map((q) => P(q.u, BY, q.v))) }, g);
  mk("path", { class: "nf lo", d: seg(P(-11, BY - 2, 15), P(11, BY - 2, 15)) }, g);
  const door = solid(g), port = mk("path", { class: "nf lo" }, g);
  door.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(t) {
    t = Math.round(t * 1000) / 1000;
    if (t === last) return;
    last = t;
    const ps = rad(t * 270), sw = [0, Math.cos(ps) * 3.6, Math.sin(ps) * 3.6], wf = add(wc, X, 1.2);
    spoke.setAttribute("d", seg(P(...add(wf, sw, 1)), P(...add(wf, sw, -1))));
    const f = rad(t * F1), U = [Math.cos(f), Math.sin(f), 0], W = [-Math.sin(f), Math.cos(f), 0];
    const o = add(add([-DW, BY, DZ], U, DW), W, 0.8);
    put(door, shape(P, o, U, Z, W, box(DW, DH, 2, 1.2), 0.8));
    const face = add(o, W, 0.8), seen = (W[0] + W[1]) > 0;
    port.setAttribute("d", seen ? poly(circ(5, 24).map((q) => P(...add(add(face, U, q.u), Z, q.v + 3)))) : "");
  }
  draw(sp.x);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function go(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : Math.round(t * F1) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      go(Math.abs(y) > 60 || Math.abs(x) > 55 ? null : clamp((x + 34) / 68, 0, 1));
    },
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  go(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "canaryresus",
  means: "A canary resuscitator box: the oxygen valve on its cylinder turns and the door swings open as the pointer moves along it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 164], [235, 200], [263, 233], null],
  mount,
});
