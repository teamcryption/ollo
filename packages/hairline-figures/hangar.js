/**
 * Aircraft hangar: a ribbed barrel-vault hangar on its apron, a propeller
 * plane parked nose-out inside, and six door leaves hung from a rail across
 * the front. As the pointer nears, the leaves slide apart, the inner ones first,
 * until they stack at the sides, and the plane rolls out onto the apron. At
 * rest only its nose stands between the two leading leaves, which are bright. The slider is how wide they part.
 *
 * The pattern: one opening answering where the pointer is (slide).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 66, H = 58, Y0 = 0, Y1 = 58, AP = 68, IN = 14, ROLL = 46, Z = 4, OW = 42, OH = 36, LW = 14.2, REST = 0.06;
const arch = (a, h, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (i / n) * Math.PI, c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.pow(Math.abs(c), 0.8), Z + h * Math.pow(s, 0.8)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-A - 6, Y0 - 6, 0], [A + 6, Y1 + AP, 0], [A + 6, Y0 - 6, 0], [-A - 6, Y1 + AP, 0], [-20, Y0, Z + H]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.6, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(g, -A - 6, Y0 - 6, A + 6, Y1 + AP, 0, Z, 4, 1.6);
  // apron markings: the centre line and the stop bar
  line([0, 1, 2, 3].map((i) => seg(P(0, Y1 + 10 + i * 13, Z), P(0, Y1 + 18 + i * 13, Z))).join("") + seg(P(-30, Y1 + AP - 7, Z), P(30, Y1 + AP - 7, Z)));

  const ring = (y, a = A, h = H) => arch(a, h).map(([x, z]) => P(x, y, z));
  // what is seen through the opening: painted first, under a shell that has the opening cut out
  const quad = [[-OW, 0], [OW, 0], [OW, OH], [-OW, OH]].map(([x, z]) => P(x, Y1, Z + z));
  mk("path", { d: poly(quad), class: "" }, g);
  const inn = mk("g", {}, g);
  line(seg(P(-OW, Y0 + 4, Z), P(OW, Y0 + 4, Z)) + seg(P(-OW, Y0 + 4, Z), P(-OW, Y1, Z)), "nf lo", inn);
  const inside = plane(inn, (y) => Math.min(y, Y1), (lo) => lo < Y1);

  // the vault, its ribs, and the front wall
  mk("path", { d: poly(hull(ring(Y0).concat(ring(Y1)))) + poly(quad), "fill-rule": "evenodd", class: "sil" }, g);
  const from = 20; // the part of each rib that faces us
  for (let i = 1; i < 6; i++) line(open(ring(lerp(Y0, Y1, i / 6)).slice(from)));
  for (const t of [0.25, 0.55]) { const a = P(A * 0.985, lerp(Y0, Y1, t), Z + 12), b = P(A * 0.985, lerp(Y0, Y1, t + 0.18), Z + 12), c = P(A * 0.94, lerp(Y0, Y1, t + 0.18), Z + 24), d = P(A * 0.94, lerp(Y0, Y1, t), Z + 24); line(poly([a, b, c, d]), "lo"); }
  mk("path", { d: poly(ring(Y1)) + poly(quad), "fill-rule": "evenodd", class: "sil" }, g);
  line(open(ring(Y1, A - 3.5, H - 3.5)));
  // louvres high in the gable
  line([0, 4, 8].map((k) => seg(P(-9 + k * 0.6, Y1, Z + 43 + k * 0.8), P(9 - k * 0.6, Y1, Z + 43 + k * 0.8))).join(""));

  // the leaves: three to a side on three tracks, the leading pair on the near one
  const leaves = [];
  for (let k = 2; k >= 0; k--) for (const s of [-1, 1]) leaves.push({ k, s, sil: mk("path", { class: "sil" }, g), pane: mk("path", { class: "nf lo" }, g) });
  box(g, -A + 6, Y1 + 0.4, A - 6, Y1 + 7.5, Z + OH, Z + OH + 3);

  // the plane again, the part that has rolled out past the wall: over the doors
  const outside = plane(mk("g", {}, g), (y) => Math.max(y, Y1), (_lo, hi) => hi > Y1 + 0.5);

  // a propeller plane, nose toward +y: its parts as loops of world points, kept to one side of the wall
  function plane(par, keep, shown) {
    const ZC = Z + 16, parts = [];
    const add = (cls, pts, how = hull) => { const el = mk("path", { class: cls }, par); parts.push({ el, pts, how }); return el; };
    const tube = (ps, n = 28) => ps.flatMap(([y, q, z]) => Array.from({ length: n }, (_, j) => [q * Math.cos(j * 2 * Math.PI / n), y, z + q * Math.sin(j * 2 * Math.PI / n)]));
    const slab = (q, t) => q.flatMap(([x, y, z]) => [[x, y, z], [x, y, z + t]]);
    const wheel = (x, y, q) => add("", [-1.2, 1.2].flatMap((w) => Array.from({ length: 16 }, (_, j) => [x + w, y + q * Math.cos(j * Math.PI / 8), Z + q + q * Math.sin(j * Math.PI / 8)])));
    add("", slab([[-14, 2, ZC + 2], [14, 2, ZC + 2], [14, 9, ZC + 2], [-14, 9, ZC + 2]], 1.2));
    for (const x of [-11, 11]) { wheel(x, 38, 3.4); add("", tube([[38, 0.8, 0]], 8).map(([u, y, v]) => [x + u, y, v > 0 ? ZC - 2 : Z + 5])); }
    wheel(0, 51, 2.8); add("", tube([[51, 0.8, 0]], 8).map(([u, y, v]) => [u, y, v > 0 ? ZC - 2 : Z + 4.5]));
    const body = add("sil", tube([[2, 1.6, ZC + 2], [22, 6, ZC + 1], [36, 7.6, ZC], [44, 7.4, ZC], [54, 6, ZC], [57, 4.2, ZC]]));
    add("", [...slab([[0, 1, ZC + 3], [0, 14, ZC + 4], [0, 8, ZC + 17], [0, 2, ZC + 17]], 0.3)]);
    add("sil", slab([[-36, 32, ZC + 6], [36, 32, ZC + 6], [36, 41, ZC + 6], [0, 43, ZC + 6], [-36, 41, ZC + 6]], 1.8));
    add("", [[-5, 43, ZC + 5], [5, 43, ZC + 5], [4.4, 40, ZC + 10], [-4.4, 40, ZC + 10], [-4, 32, ZC + 9], [4, 32, ZC + 9]]);
    for (const a of [0.6, 0.6 + Math.PI]) add("", [[2, 1.4], [12, 1.8], [14, 0], [12, -1.8], [2, -1.4]].map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a), 59, ZC + u * Math.sin(a) + v * Math.cos(a)]));
    add("", tube([[57, 2.6, ZC], [60, 1.8, ZC], [62, 0.4, ZC]], 16));
    return { body, at(dy) { for (const p of parts) { const ys = p.pts.map((q) => q[1] + dy); p.el.setAttribute("d", shown(Math.min(...ys), Math.max(...ys)) ? poly(p.how(p.pts.map(([x, y, z]) => P(x, keep(y + dy), z)))) : ""); } } };
  }

  const gap = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    // the doors part first, then the plane rolls
    const w = lerp(15, wide, clamp(v / 0.5, 0, 1)), dy = IN + ROLL * clamp((v - 0.4) / 0.6, 0, 1);
    inside.at(dy); outside.at(dy);
    for (const l of leaves) {
      // each leaf waits until the one inside it has slid over it
      const x0 = Math.max(l.k * LW, Math.min(w, OW + l.k * 2.5 - 1)), y = Y1 + 6 - l.k * 2, a = l.s > 0 ? x0 : -x0 - LW, b = a + LW;
      const [o] = rings(a, y - 0.7, b, y + 0.7, 0.4, 0.3);
      l.sil.setAttribute("d", poly(hull(ringAt(P, o, Z + 0.5).concat(ringAt(P, o, Z + OH)))));
      const q = (u, z) => P(a + u, y + 0.7, Z + z);
      l.pane.setAttribute("d", poly([q(3, 21), q(LW - 3, 21), q(LW - 3, 31), q(3, 31)]) + seg(q(2, 8), q(LW - 2, 8)) + seg(q(2, 14.5), q(LW - 2, 14.5)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(gap.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, Y1, Z + OH / 2);
  function light(on) { inside.body.classList.toggle("hi", on); outside.body.classList.toggle("hi", on); for (const l of leaves) l.sil.classList.toggle("hi", !on && l.k === 0); }
  function leave() { gap.t = REST; light(false); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const d = Math.hypot(sx - mid[0], (sy - mid[1]) * 1.2);
    if (d > 230) return leave();
    gap.t = clamp(1.2 - d / 190, 0.2, 1);
    light(true);
    read.textContent = Math.round(gap.t * 40) + " m";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "hangar",
  means: "A barrel-vault hangar with a plane inside: as the pointer nears, the door leaves slide apart, then the plane rolls out.",
  rules: [3, 4, 6, 8],
  range: [38, 44, 47],
  tour: [[202, 157], [90, 180], [280, 200], null],
  mount,
});
