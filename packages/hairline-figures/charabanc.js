/**
 * Charabanc: an open motor coach on four spoked wheels, a bonnet in front
 * and rows of bench backs stepping up toward the rear, with a folding canvas
 * hood on bows pivoted at the back. The pointer over the coach unfolds the
 * hood forward over the benches, further the nearer the pointer is to the
 * front. At rest the hood is half raised, bright. The slider is its reach.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 32, XP = 74, ZP = 30, R = 40, NB = 5, A0 = 12, REST = 62;
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: poly(inner.map((q) => P(...T([q.u, q.v, z1])))) };
}
function wheel(P, g, x, y, z, r) {
  put(solid(g), tsolid(P, [circ(r, 36), circ(r - 1.6, 36)], 0, 2, ([u, v, w]) => [x + u, y + w, z + v]));
  let d = poly(circ(2, 12).map((q) => P(x + q.u, y + 2, z + q.v)));
  for (let k = 0; k < 8; k++) { const c = Math.cos((k / 8) * Math.PI * 2), s = Math.sin((k / 8) * Math.PI * 2); d += seg(P(x + 2 * c, y + 2, z + 2 * s), P(x + (r - 1.6) * c, y + 2, z + (r - 1.6) * s)); }
  mk("path", { d, class: "nf lo" }, g);
}
// one bow of the hood at angle a (degrees from the rear, upward)
const bow = (a, n = 16) => {
  const t = (a * Math.PI) / 180, out = [];
  for (let i = 0; i <= n; i++) { const y = -1 + ((W + 2) * i) / n, r = R * (0.72 + 0.28 * Math.sin((Math.PI * i) / n)); out.push([XP + r * Math.cos(t), y, ZP + r * Math.sin(t)]); }
  return out;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.6);
  const ext = [[113, 16, 40], [XP, 16, ZP + R + 2], [35, -1, 42], [35, W + 1, 42], [-20, 5, 26], [-20, W - 5, 10], [80, W + 3, 0], [0, -4, 0], [78, -1, 12]];
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C), pp = (q) => P(...q);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  wheel(P, g, 12, -3, 11, 11); wheel(P, g, 64, -3, 11, 11);
  box(0, 0, 78, W, 4, 1.4, 10, 24);
  box(-20, 5, 2, W - 5, 4, 1.4, 10, 25);
  mk("path", { d: seg(P(-20, 9, 13), P(-20, 9, 22)) + seg(P(-20, 16, 13), P(-20, 16, 22)) + seg(P(-20, 23, 13), P(-20, 23, 22)), class: "nf lo" }, g);
  [14, 30, 46, 62].forEach((x, k) => box(x, 2, x + 3, W - 2, 1, 0.6, 24, 33 + k * 1.6));
  const hood = mk("path", { class: "sil hi" }, g), bows = mk("path", { class: "nf lo" }, g);
  wheel(P, g, 12, W + 1, 11, 11); wheel(P, g, 64, W + 1, 11, 11);

  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 0.05) return;
    last = a;
    let all = [], d = "";
    for (let k = 0; k < NB; k++) { const b = bow(lerp(A0, a, k / (NB - 1))).map(pp); all = all.concat(b); if (k) d += open(b); }
    hood.setAttribute("d", poly(hull(all)));
    bows.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    ang.t = over === null ? REST : lerp(REST + 14, max, over);
    read.textContent = over === null ? "rest" : Math.round(ang.t) + "°";
    B.wake();
  }
  retarget();
  draw(REST);
  const move = ([sx, sy]) => {
    const [x, y] = unproj(C, sx, sy, 36);
    over = x > -50 && x < 130 && y > -50 && y < W + 40 ? clamp((100 - x) / 100, 0, 1) : null;
    retarget();
  };
  bag.add(pointer(stage, { move, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "charabanc",
  means: "An open charabanc with stepped benches: the pointer unfolds its canvas hood forward over the seats, further toward the front.",
  rules: [1, 3, 5, 8],
  range: [120, 150, 162],
  tour: [[253, 96], [180, 130], [300, 160], null],
  mount,
});
