/**
 * Covered wagon: a wagon bed on four spoked wheels, small at the front and
 * tall at the back, a tongue reaching forward and a canvas bonnet on bows
 * arched over the bed. At the back the canvas gathers round an opening
 * closed by a flap. The pointer over the wagon rolls the flap up; leaving
 * lets it down. At rest it is rolled a little, bright. The slider is how
 * far it rolls.
 */
const {
  Cam, circ, fit, hull, open, poly, proj, rings, seg, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], L = 58, W = 24, BZ = 27, REST = 10;
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  const a = T([0, 0, z0]), b = T([0, 0, z1]);
  const up = (b[0] - a[0]) * V[0] + (b[1] - a[1]) * V[1] + (b[2] - a[2]) * V[2] >= 0;
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: inner ? poly(inner.map((q) => P(...T([q.u, q.v, up ? z1 : z0])))) : "", up };
}
const ID = (p) => p;
function wheel(P, g, x, y, z, r) {
  put(solid(g), tsolid(P, [circ(r, 40), circ(r - 1.8, 40)], 0, 2, ([u, v, w]) => [x + u, y + w, z + v]));
  let d = poly(circ(2.2, 12).map((q) => P(x + q.u, y + 2, z + q.v)));
  for (let k = 0; k < 8; k++) { const c = Math.cos((k / 8) * Math.PI * 2), s = Math.sin((k / 8) * Math.PI * 2); d += seg(P(x + 2.2 * c, y + 2, z + 2.2 * s), P(x + (r - 1.8) * c, y + 2, z + (r - 1.8) * s)); }
  mk("path", { d, class: "nf lo" }, g);
}
// a bow's profile across the wagon: y from side to side, z up over the bed
const arch = (x, half, h, z0, t0 = 0, t1 = Math.PI, n = 24) => {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; out.push([x, W / 2 - half * Math.cos(t), z0 + h * Math.sin(t)]); }
  return out;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.7);
  const ext = [[-26, W / 2, 6], [0, -3, 0], [L, W + 3, 0], [L, -3, 26], [3, W / 2, 56], [L - 3, W / 2, 56], [L - 12, W + 3, 26], [3, -2, BZ], [L - 3, W + 2, BZ]];
  fit(C, ext, 200, 166);
  const P = proj(C), pp = (q) => P(...q);
  const g = mk("g", {}, svg);
  wheel(P, g, 11, -3, 10, 10);
  wheel(P, g, L - 12, -3, 13, 13);
  mk("path", { d: seg(P(2, W / 2, 14), P(-26, W / 2, 6)), class: "nf sil" }, g);
  put(solid(g), tsolid(P, rings(0, 0, L, W, 2.5, 1.2), 15, BZ, ID));
  // the bonnet: the hull of its first and last bows
  mk("path", { d: poly(hull(arch(3, W / 2 + 2, 29, BZ).concat(arch(L - 3, W / 2 + 2, 29, BZ)).map(pp))), class: "sil" }, g);
  let bows = "";
  for (const x of [16, 29, 42]) bows += open(arch(x, W / 2 + 2, 29, BZ, 0.95).map(pp));
  mk("path", { d: bows, class: "nf lo" }, g);
  mk("path", { d: poly(arch(L - 3, W / 2 - 3, 22, BZ).map(pp)), class: "nf lo" }, g);

  const flap = mk("path", { class: "sil hi" }, g), roll = mk("path", { class: "sil hi" }, g);
  wheel(P, g, 11, W + 1, 10, 10);
  wheel(P, g, L - 12, W + 1, 13, 13);
  const pct = tween(REST);
  let last = NaN;
  function draw(p) {
    if (Math.abs(p - last) < 0.05) return;
    last = p;
    const zb = BZ + 0.2 + (p / 100) * 18, t0 = Math.asin(Math.min(1, (zb - BZ) / 22));
    flap.setAttribute("d", poly(arch(L - 2.6, W / 2 - 3, 22, BZ, t0, Math.PI - t0).map(pp)));
    const hw = (W / 2 - 3) * Math.cos(t0) + 0.6, x = L - 2.2;
    const q = [[x - 1.2, W / 2 - hw, zb - 1.2], [x + 1.2, W / 2 - hw, zb - 1.2], [x + 1.2, W / 2 + hw, zb - 1.2], [x - 1.2, W / 2 + hw, zb - 1.2]];
    roll.setAttribute("d", poly(hull(q.concat(q.map(([a, b, c]) => [a, b, c + 2.6])).map(pp))));
  }
  const B = register(stage, (_dt, now) => { draw(tval(pct, now)); return !tdone(pct, now); });
  bag.add(B.unregister);

  const sp = ext.map(pp);
  const bx = [Math.min(...sp.map((q) => q[0])) - 6, Math.max(...sp.map((q) => q[0])) + 6, Math.min(...sp.map((q) => q[1])) - 6, Math.max(...sp.map((q) => q[1])) + 6];
  let on = null;
  function setOn(v) {
    if (v === on) return;
    on = v;
    tset(pct, on ? max : REST, performance.now(), 0);
    read.textContent = on ? Math.round(max) + "%" : "rest";
    B.wake();
  }
  setOn(false);
  const move = ([sx, sy]) => setOn(sx > bx[0] && sx < bx[1] && sy > bx[2] && sy < bx[3]);
  bag.add(pointer(stage, { move, leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (on) { on = null; setOn(true); } }, destroy: bag.dispose };
}

hairline({
  name: "coveredwagon",
  means: "A covered wagon on four spoked wheels: the pointer rolls up the canvas flap over its rear opening; leaving lets it down.",
  rules: [1, 3, 5, 8],
  range: [50, 90, 100],
  tour: [[210, 100], [250, 190], [150, 200], null],
  mount,
});
