/**
 * Hansom cab: a two-wheeled cab, its body slung between two tall spoked
 * wheels under a roof, the driver's seat raised at the back, two shafts
 * reaching forward, and a pair of folding half-doors across the front. The
 * pointer over the cab swings the doors open on their outer hinges; leaving
 * folds them shut. At rest they stand a little ajar, bright. The slider is
 * how far they open.
 */
const {
  Cam, circ, fit, hull, poly, proj, rad, rings, seg, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], REST = 14;
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  const a = T([0, 0, z0]), b = T([0, 0, z1]);
  const up = (b[0] - a[0]) * V[0] + (b[1] - a[1]) * V[1] + (b[2] - a[2]) * V[2] >= 0;
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: inner ? poly(inner.map((q) => P(...T([q.u, q.v, up ? z1 : z0])))) : "", up };
}
const ID = (p) => p;
function wheel(P, g, x, y, z, r) {
  put(solid(g), tsolid(P, [circ(r, 48), circ(r - 2, 48)], 0, 2, ([u, v, w]) => [x + u, y + w, z + v]));
  let d = poly(circ(2.6, 14).map((q) => P(x + q.u, y + 2, z + q.v)));
  for (let k = 0; k < 10; k++) { const c = Math.cos((k / 10) * Math.PI * 2), s = Math.sin((k / 10) * Math.PI * 2); d += seg(P(x + 2.6 * c, y + 2, z + 2.6 * s), P(x + (r - 2) * c, y + 2, z + (r - 2) * s)); }
  mk("path", { d, class: "nf lo" }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.65);
  const ext = [[-10, -3, 20], [34, 27, 20], [12, 27, 0], [12, -3, 42], [-2, -2, 60], [32, 26, 50], [76, -2, 20], [76, 26, 20], [42, 1, 35], [42, 23, 35]];
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  wheel(P, g, 12, -3, 20, 21);
  put(solid(g), tsolid(P, rings(0, 0, 30, 24, 4, 1.5), 14, 46, ID));
  put(solid(g), tsolid(P, rings(-2, -2, 32, 26, 6, 1.6), 46, 49, ID));
  put(solid(g), tsolid(P, rings(0, 7, 8, 17, 2.5, 1), 49, 56, ID));
  mk("path", { d: poly([P(30.05, 3, 37), P(30.05, 21, 37), P(30.05, 21, 43), P(30.05, 3, 43)]), class: "nf lo" }, g);
  mk("path", { d: seg(P(28, 0, 15), P(76, -2, 19)), class: "nf sil" }, g);

  const doors = [solid(g), solid(g)];
  for (const d of doors) d.sil.classList.add("hi");
  mk("path", { d: seg(P(28, 24, 15), P(76, 26, 19)), class: "nf sil" }, g);
  wheel(P, g, 12, 25, 20, 21);
  const LEAF = rings(0, 15, 11, 35, 2, 0.8);
  const ang = tween(REST);
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    put(doors[0], tsolid(P, LEAF, 0, 1.4, ([u, v, w]) => [30 + u * s + w * c, 1 + u * c - w * s, v]));
    put(doors[1], tsolid(P, LEAF, 0, 1.4, ([u, v, w]) => [30 + u * s + w * c, 23 - u * c + w * s, v]));
  }
  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  const sp = ext.map((q) => P(...q));
  const bx = [Math.min(...sp.map((q) => q[0])) - 6, Math.max(...sp.map((q) => q[0])) + 6, Math.min(...sp.map((q) => q[1])) - 6, Math.max(...sp.map((q) => q[1])) + 6];
  let on = null;
  function setOn(v) {
    if (v === on) return;
    on = v;
    tset(ang, on ? max : REST, performance.now(), 0);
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
  name: "hansom",
  means: "A two-wheeled hansom cab: the pointer swings its folding front half-doors open on their outer hinges; leaving folds them shut.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 100],
  tour: [[160, 130], [250, 200], [120, 180], null],
  mount,
});
