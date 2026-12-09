/**
 * Crossing button: a pedestrian push-button box clamped to a pole, with a
 * round button on its face and a wait light above it, a row of five lamps.
 * The pointer over the box presses the button in and the wait light glows,
 * its lamps lit by the wait; leaving lets the button back out. At rest the
 * button stands proud, bright. The slider is the wait, in seconds.
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, rings, rrect, tset, tval, tdone, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], FX = 20, BZ = 46, OUT = 4.5, IN = 1.2;
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  const a = T([0, 0, z0]), b = T([0, 0, z1]);
  const up = (b[0] - a[0]) * V[0] + (b[1] - a[1]) * V[1] + (b[2] - a[2]) * V[2] >= 0;
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: inner ? poly(inner.map((q) => P(...T([q.u, q.v, up ? z1 : z0])))) : "", up };
}
const ID = (p) => p;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wait = value;
  const C = Cam(45, 0.5, 3.1);
  const ext = [[-12, -12, 0], [12, 12, 0], [12, -12, 0], [-12, 12, 0], [0, 0, 92], [FX + OUT, -16, 82], [FX + OUT, 16, 82], [FX, 16, 28], [-3, -16, 82]];
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  put(solid(g), tsolid(P, rings(-12, -12, 12, 12, 5, 1.5), 0, 2.5, ID));
  put(solid(g), tsolid(P, [circ(3, 20), circ(2, 20)], 2.5, 92, ID));
  for (const z of [36, 72]) put(solid(g), tsolid(P, rings(-4, -6, 3, 6, 2.5, 1), z, z + 3, ID));
  // the box: its face is the plane x = FX
  put(solid(g), tsolid(P, rings(3, -16, FX, 16, 5, 1.6), 30, 82, ID));
  const onFace = (ring, dx = 0) => poly(ring.map((q) => P(FX + dx, q.u, q.v)));
  const light = mk("path", { d: onFace(rrect(-11, 58, 11, 74, 4, 4), 0.05), class: "nf lo" }, g);
  const lamps = [-7.2, -3.6, 0, 3.6, 7.2].map((y) => { const c = mk("circle", { r: 1.9, class: "dot off" }, g); place(c, P(FX + 0.1, y, 66)); return c; });
  mk("path", { d: onFace(circ(8.5, 32).map((q) => ({ u: q.u, v: q.v + BZ })), 0.05), class: "nf lo" }, g);

  const btn = solid(g);
  const DISC = [circ(6, 32), circ(4.6, 32)];
  const dep = tween(OUT);
  let last = NaN;
  function draw(d) {
    if (Math.abs(d - last) < 0.01) return;
    last = d;
    put(btn, tsolid(P, DISC, 0, d, ([u, v, w]) => [FX + w, u, BZ + v]));
  }
  const B = register(stage, (_dt, now) => { draw(tval(dep, now)); return !tdone(dep, now); });
  bag.add(B.unregister);

  const sp = ext.map((q) => P(...q));
  const bx = [Math.min(...sp.map((q) => q[0])) - 8, Math.max(...sp.map((q) => q[0])) + 8, Math.min(...sp.map((q) => q[1])) - 8, Math.max(...sp.map((q) => q[1])) + 8];
  let on = null;
  function setOn(v) {
    if (v === on) return;
    on = v;
    tset(dep, on ? IN : OUT, performance.now(), 0);
    btn.sil.classList.toggle("hi", !on);
    light.classList.toggle("hi", on);
    light.classList.toggle("lo", !on);
    const n = clamp(Math.round(wait / 6), 1, 5);
    lamps.forEach((c, k) => c.setAttribute("class", on && k < n ? "dot" : "dot off"));
    read.textContent = on ? Math.round(wait) + "s" : "rest";
    B.wake();
  }
  setOn(false);
  const move = ([sx, sy]) => setOn(sx > bx[0] && sx < bx[1] && sy > bx[2] && sy < bx[3]);
  bag.add(pointer(stage, { move, leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wait = v; if (on) { on = null; setOn(true); } }, destroy: bag.dispose };
}

hairline({
  name: "crossingbutton",
  means: "A pedestrian crossing push-button box: the pointer presses the button in and the wait light above it glows; leaving lets it out.",
  rules: [1, 4, 5, 8],
  range: [6, 18, 30],
  tour: [[226, 159], [215, 110], [200, 250], null],
  mount,
});
