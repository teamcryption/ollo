/**
 * Triumphal arch: one great arch between two side passages, columns on
 * pedestals, and a heavy attic on top. The pointer's height in the frame lifts
 * the attic off its cornice, and the keystone slides up out of the crown behind
 * it; bring the pointer down and the stone drops home. At rest both stand part
 * open, the keystone bright. The slider is how far the keystone follows.
 *
 * The pattern: one object answering a continuous input (explode).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 50, D = 15, BODY = 66, LIFT = 34, REST = 0.36, AW = 15, AS = 32, KB = 46, SX = 31;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The part of the segment a–b inside a convex outline, or "". */
function clip(shape, a, b) {
  let t0 = 0, t1 = 1;
  const n = shape.length, side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const mid = [0, 1].map((j) => shape.reduce((s, p) => s + p[j], 0) / n);
  for (let i = 0; i < n; i++) {
    const p = shape[i], q = shape[(i + 1) % n], s = Math.sign(side(p, q, mid)), da = side(p, q, a) * s, db = side(p, q, b) * s;
    if (da < 0 && db < 0) return "";
    if (da < 0) t0 = Math.max(t0, da / (da - db)); else if (db < 0) t1 = Math.min(t1, da / (da - db));
  }
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return t0 < t1 ? seg(at(t0), at(t1)) : "";
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let follow = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-W - 6, -D - 8, 0], [W + 6, D + 10, 0], [-W - 6, D + 10, 0], [W + 6, -D - 8, 0], [-W, -D, BODY + LIFT + 22], [W, -D, BODY + LIFT + 22]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, par = g, r = 1, b = 1.2) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const onY = (pts, y = D) => pts.map(([x, z]) => P(x, y, z));
  box(-W - 6, -D - 8, W + 6, D + 10, 0, 3, g, 2, 2);
  box(-W, -D, W, D, 3, BODY);

  // an opening: its outline, and the far mouth seen through it
  const opening = (cx, w, zs) => {
    const a = [[cx - w, 3]];
    for (let i = 0; i <= 20; i++) { const t = Math.PI * (1 - i / 20); a.push([cx + w * Math.cos(t), zs + w * Math.sin(t)]); }
    a.push([cx + w, 3]);
    const hole = onY(a), back = onY(a, -D);
    mk("path", { d: poly(hole), class: "sil" }, g);
    let d = clip(hole, P(cx - w, D, 3), P(cx - w, -D, 3)) + clip(hole, P(cx - w, D, zs), P(cx - w, -D, zs));
    back.slice(1).forEach((p, i) => { d += clip(hole, back[i], p); });
    mk("path", { d: d + clip(hole, back[back.length - 1], back[0]) || "M0 0", class: "nf lo" }, g);
  };
  opening(0, AW, AS); opening(-SX, 6.8, 22); opening(SX, 6.8, 22);
  // the archivolt: a dim band round the great arch
  const band = []; for (let i = 0; i <= 24; i++) { const t = Math.PI * (1 - i / 24); band.push(P((AW + 3) * Math.cos(t), D, AS + (AW + 3) * Math.sin(t))); }
  mk("path", { d: open(band), class: "nf lo" }, g);
  // relief panels over the side passages, and one in the end wall
  for (const x of [-SX, SX]) mk("path", { d: poly(onY([[x - 6.5, 37], [x + 6.5, 37], [x + 6.5, 50], [x - 6.5, 50]])), class: "nf" }, g);
  mk("path", { d: poly([[-9, 14], [9, 14], [9, 50], [-9, 50]].map(([y, z]) => P(W, y, z))), class: "nf" }, g);
  // the keystone's slot in the top, and the stone
  const KT = BODY, wedge = (y, z) => [P(-3, y, z), P(3, y, z), P(5, y, z + KT - KB), P(-5, y, z + KT - KB)];
  mk("path", { d: poly(wedge(D, KB)), class: "" }, g);
  mk("path", { d: poly([P(-5, D, KT), P(5, D, KT), P(5, D - 12, KT), P(-5, D - 12, KT)]) }, g);
  const stone = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf hi" }, g);
  // columns on pedestals, far to near along the front
  for (const x of [-W + 3, -19.5, 19.5, W - 3]) {
    box(x - 3, D, x + 3, D + 5, 3, 13, g, 0.8, 0.8);
    put(solid(g), prism(P, front, disc(x, D + 2.5, 2), null, 13, 62));
    box(x - 3, D, x + 3, D + 5, 62, BODY, g, 0.8, 0.8);
  }

  const attic = mk("g", {}, g), corn = box(0, 0, 9, 9, 0, 1, attic), mass = box(0, 0, 9, 9, 0, 1, attic), top = box(0, 0, 9, 9, 0, 1, attic);
  const marks = mk("path", { class: "nf" }, attic);

  const up = spring(REST);
  let last = NaN;
  const at = (s, x, y, z0, z1) => { const [a, i] = rings(-x, -y, x, y, 1, 1.2); put(s, prism(P, front, a, i, z0, z1)); };
  function draw() {
    const key = up.x * 1000 + follow;
    if (key === last) return;
    last = key;
    const z = BODY + up.x * LIFT, k = KB + up.x * LIFT * follow, f = wedge(D + 1.5, k);
    stone.setAttribute("d", poly(hull(f.concat(wedge(D - 12, k))))); face.setAttribute("d", poly(f));
    at(corn, W + 4, D + 7, z, z + 4); at(mass, W - 2, D, z + 4, z + 19); at(top, W, D + 2, z + 19, z + 22);
    const r = (x0, x1) => poly([P(x0, D, z + 7), P(x1, D, z + 7), P(x1, D, z + 16), P(x0, D, z + 16)]);
    marks.setAttribute("d", r(-18, 18) + r(-W + 4, -25) + r(25, W - 6) + poly([P(W - 2, -10, z + 7), P(W - 2, 10, z + 7), P(W - 2, 10, z + 16), P(W - 2, -10, z + 16)]));
  }
  const B = register(stage, (dt) => { const m = stepS(up, dt); draw(); return m; });
  bag.add(B.unregister); draw();
  const rest = () => { up.t = REST; read.textContent = "rest"; B.wake(); };
  rest();
  bag.add(pointer(stage, {
    move: ([, sy]) => { up.t = clamp((230 - sy) / 150, 0, 1); read.textContent = Math.round(up.t * 120) + " cm"; B.wake(); },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { follow = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "triumpharch",
  means: "A triumphal arch: the pointer's height lifts the attic and draws the keystone; lower it and the stone drops home.",
  rules: [3, 4, 5, 8],
  range: [0.35, 0.55, 0.75],
  tour: [[200, 90], [200, 220], [250, 140], null],
  mount,
});
