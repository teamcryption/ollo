/**
 * Stop-go sign: a roadworks paddle, a round disc on a pole standing in a
 * weighted foot. One face carries an octagon ring (stop), the other a plain
 * ring (go). The pointer over the sign spins the paddle on its pole from the
 * stop face round to the go face; leaving turns it back. At rest the paddle
 * stands askew, stop face out, bright. The slider is how far it spins.
 */
const {
  Cam, circ, fit, hull, poly, proj, rad, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], REST = -62, HZ = 70, R = 22;
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  const a = T([0, 0, z0]), b = T([0, 0, z1]);
  const up = (b[0] - a[0]) * V[0] + (b[1] - a[1]) * V[1] + (b[2] - a[2]) * V[2] >= 0;
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: inner ? poly(inner.map((q) => P(...T([q.u, q.v, up ? z1 : z0])))) : "", up };
}
const ID = (p) => p;
const OCT = Array.from({ length: 8 }, (_, i) => { const t = rad(22.5 + i * 45); return [(R - 6) * Math.cos(t), (R - 6) * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.1);
  const ext = [[-11, -11, 0], [11, 11, 0], [11, -11, 0], [-11, 11, 0]];
  for (let k = 0; k < 8; k++) { const t = rad(k * 45); ext.push([R * Math.cos(t), R * Math.sin(t), HZ + R], [R * Math.cos(t), R * Math.sin(t), HZ - R]); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  put(solid(g), tsolid(P, rings(-11, -11, 11, 11, 5, 1.5), 0, 3, ID));
  put(solid(g), tsolid(P, rings(-3.5, -3.5, 3.5, 3.5, 3.5, 1), 3, 7, ID));
  put(solid(g), tsolid(P, [circ(1.6, 16), null], 7, HZ - R + 2, ID));

  const pad = solid(g), mark = mk("path", { class: "nf lo" }, g);
  pad.sil.classList.add("hi");
  const DISC = [circ(R, 56), circ(R - 1.6, 56)], RING = circ(R - 6, 40);
  const ang = tween(REST);
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const T = ([u, v, w]) => [u * c - w * s, u * s + w * c, HZ + v];
    const p = tsolid(P, DISC, -1, 1, T);
    put(pad, p);
    // stop face: an octagon ring; go face: a plain ring
    const w = p.up ? 1 : -1;
    mark.setAttribute("d", p.up ? poly(OCT.map(([u, v]) => P(...T([u, v, w])))) : poly(RING.map((q) => P(...T([q.u, q.v, w])))));
  }
  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  const sp = ext.map((q) => P(...q));
  const bx = [Math.min(...sp.map((q) => q[0])) - 8, Math.max(...sp.map((q) => q[0])) + 8, Math.min(...sp.map((q) => q[1])) - 8, Math.max(...sp.map((q) => q[1])) + 8];
  let on = null;
  function setOn(v) {
    if (v === on) return;
    on = v;
    tset(ang, on ? REST + max : REST, performance.now(), 0);
    read.textContent = on ? Math.round(max) + "°" : "rest";
    B.wake();
  }
  setOn(false);
  const move = ([sx, sy]) => setOn(sx > bx[0] && sx < bx[1] && sy > bx[2] && sy < bx[3]);
  bag.add(pointer(stage, { move, leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (on) { on = null; setOn(true); } }, destroy: bag.dispose };
}

hairline({
  name: "stopgo",
  means: "A roadworks stop-go paddle on its pole: the pointer spins it from the stop face round to the go face; leaving turns it back.",
  rules: [1, 3, 5, 8],
  range: [90, 180, 270],
  tour: [[200, 107], [200, 200], [230, 280], null],
  mount,
});
