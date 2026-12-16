/**
 * Skatepark: a halfpipe with a deck at each lip, and in front of it a set of
 * steps, a grind rail and a flat-topped pyramid, all on one slab. The board
 * rolls the halfpipe to the pointer, up the curve and over the lip into the
 * air, and the dashed line is the way it would swing to the same height on the
 * other side. At rest it hangs part way up the far curve, bright. The slider
 * is how much air it gets.
 *
 * The pattern: a continuous position along a path; the hit is on the
 * halfpipe's own fixed width.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 14, R = 34, F = 40, X1 = 2 * (D + R) + F, MID = X1 / 2, Y0 = 4, Y1 = 50, YB = 27, ARC = R * Math.PI / 2, REST = -(F / 2 + ARC * 0.62);

/** A point s along the halfpipe from its middle: [x, z], and the angle of the surface there. */
function along(s) {
  const a = Math.abs(s), k = Math.sign(s);
  if (a <= F / 2) return { x: MID + s, z: 0, th: 0, k };
  const th = Math.min((a - F / 2) / R, Math.PI / 2), air = Math.max(0, a - F / 2 - ARC);
  return { x: MID + k * (F / 2 + R * Math.sin(th)), z: R - R * Math.cos(th) + air, th, k };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let air = value, over = null, last = NaN;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-6, 122, -6], [X1 + 6, -4, -6], [X1 + 6, 122, -6], [0, Y0, R + 22]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg), low = mk("g", {}, svg), right = mk("g", {}, svg), high = mk("g", {}, svg), fore = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, 1), s = solid(to);
    put(s, prism(P, front, a, b, z0, z1));
  };
  box(g, -6, -4, X1 + 6, 122, -6, 0, 4);

  // the halfpipe, strip by strip from the far lip to the near one
  const N = 14, prof = [];
  for (let i = 0; i <= N; i++) prof.push([-(F / 2 + ARC * (1 - i / N)), 1]);
  for (let i = 0; i <= N; i++) prof.push([F / 2 + ARC * i / N, 1]);
  const pts = [[0, R], ...prof.map(([s]) => { const q = along(s); return [q.x, q.z]; }), [X1, R]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], to = i < N + 2 + N * 0.42 ? g : right;
    mk("path", { class: "fo", d: poly([P(a[0], Y0, a[1]), P(b[0], Y0, b[1]), P(b[0], Y1, b[1]), P(a[0], Y1, a[1])]) }, to);
    mk("path", { class: "nf", d: seg(P(a[0], Y0, a[1]), P(b[0], Y0, b[1])) }, to);
    if (i === 0 || i === 1 || i === pts.length - 2) mk("path", { class: "nf", d: seg(P(a[0], Y0, a[1]), P(a[0], Y1, a[1])) }, to);
    if (i === N + 1 || i === N + 2) mk("path", { class: "nf lo", d: seg(P(a[0], Y0, a[1]), P(a[0], Y1, a[1])) }, to);
    if (i === 6) mk("path", { class: "nf lo", d: seg(P(a[0], Y0, a[1]), P(a[0], Y1, a[1])) }, to);
  }
  mk("path", { d: poly([P(X1, Y0, 0), P(X1, Y0, R), P(X1, Y1, R), P(X1, Y1, 0)]) }, right);
  mk("path", { class: "sil", d: poly([...pts, [X1, 0], [0, 0]].map(([x, z]) => P(x, Y1, z))) }, right);
  mk("path", { class: "nf lo", d: [0, 1].map((k) => open([[k ? X1 - 4 : 4, 4], [k ? X1 - 4 : 4, R - 4]].map(([x, z]) => P(x, Y1, z)))).join("") }, right);

  // steps with a hand rail, the grind rail, the pyramid
  for (let i = 0; i < 4; i++) box(fore, 2, 66, 46 - i * 10, 108, i * 6, i * 6 + 6, 0.8);
  const bar = (a, b, r) => poly(hull([a, b].flatMap((p) => { const [u, v] = P(...p); return circ(r * 1.62, 12).map((q) => [u + q.u, v + q.v]); })));
  const tube = (a, b, r = 1.2, cls = "") => mk("path", { class: cls, d: bar(a, b, r) }, fore);
  const foot = rrect(88, 62, 132, 106, 1.5), top = rrect(101, 75, 119, 93, 1), inner = rrect(102, 76, 118, 92, 0.6), ft = rrect(88, 62, 132, 106, 0.1);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, 15)))) }, fore);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(inner, front), 15)) + seg(P(119, 93, 15), P(131.5, 105.5, 0)) + seg(P(119, 75, 15), P(131.5, 62.5, 0)) + seg(P(101, 93, 15), P(88.5, 105.5, 0)) }, fore);
  for (const x of [48, 92]) tube([x, 115, 0], [x, 115, 12]);
  tube([42, 115, 13], [98, 115, 13], 1.6, "sil");

  const swing = mk("path", { class: "nf dash" }, low);
  const board = (to, cut) => {
    const w = [0, 1].map(() => mk("path", {}, to)), deck = mk("path", { class: "sil hi" }, to), grip = mk("path", { class: "nf lo" }, to);
    return { w, deck, grip, cut };
  };
  const boards = [board(low, false), board(high, true)];
  const shape = rrect(-18, -6.5, 18, 6.5, 6.5, 6);
  /** Keep the part of a closed ring of world points above z = R: what stands over the lip. */
  const above = (ring) => {
    const out = [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], t = (R - a[2]) / (b[2] - a[2]);
      if (a[2] >= R) out.push(a);
      if ((a[2] >= R) !== (b[2] >= R)) out.push(a.map((v, j) => v + (b[j] - v) * t));
    });
    return out;
  };
  const pos = spring(REST);
  function draw() {
    const s = pos.x;
    if (Math.abs(s - last) < 0.02) return;
    last = s;
    const q = along(s), c = Math.cos(q.th), n = Math.sin(q.th) * q.k;
    const at = (u, v, h) => [q.x + u * c - h * n, YB + v, q.z + u * n + h * c];
    const kick = (u) => Math.max(0, Math.abs(u) - 11) * 0.4;
    for (const b of boards) {
      const keep = b.cut ? (s > 0 ? above : () => []) : (r) => r, d = (rs) => { const p = rs.flatMap((r) => keep(r).map((v) => P(...v))); return p.length > 2 ? poly(hull(p)) : ""; };
      b.w.forEach((el, i) => el.setAttribute("d", d([-4.5, 4.5].map((v) => circ(2, 10).map((r) => at((i ? 10 : -10) + r.u, v, 2 + r.v))))));
      b.deck.setAttribute("d", d([4, 5.4].map((h) => shape.map((r) => at(r.u, r.v, h + kick(r.u))))));
      b.grip.setAttribute("d", b.cut ? "" : [-8, 8].map((u) => seg(P(...at(u, -4, 5.4)), P(...at(u, 4, 5.4)))).join(""));
    }
    const m = Math.min(Math.abs(s), F / 2 + ARC) - 3;
    swing.setAttribute("d", open(Array.from({ length: 41 }, (_, i) => { const o = along(-m + 2 * m * i / 40); return P(o.x, YB, o.z + 0.4); })));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    const most = F / 2 + ARC + air;
    pos.t = over === null ? REST : clamp(over * most, -most, most);
    read.textContent = over === null ? "rest" : (along(pos.t).z / 10).toFixed(1) + " m";
    B.wake();
  }
  const a = P(D, YB, 0)[0], b = P(X1 - D, YB, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => { over = clamp((p[0] - a) / (b - a), 0, 1) * 2 - 1; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { air = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "skatepark",
  means: "A skatepark: the board rolls the halfpipe to the pointer, up the curve and over the lip into the air.",
  rules: [1, 3, 6, 8],
  range: [6, 22, 25],
  tour: [[285, 130], [200, 110], [120, 80], null],
  mount,
});
