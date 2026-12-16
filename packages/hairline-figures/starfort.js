/**
 * Star fort: five arrow-head bastions round a pentagonal court with barracks
 * and a keep, standing in a star-shaped moat. Two gatehouses look over the
 * water, each with a drawbridge held up on chains. The bridge nearest the
 * pointer drops to the far bank and the other eases down a little. At rest the
 * front bridge hangs half way, bright. The slider is how far the other one
 * follows.
 *
 * The pattern: a single row picked by its resting screen x; a tween per bridge,
 * staggered by distance.
 */
const {
  Cam, fillet, fit, hull, lerp, open, poly, proj, rad, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const WALL = 12, BANK = 3, HINGE = 40, SPAN = 25, HALF = 7.5;
// the two bridges, left to right on the screen: bearing and rest angle
const GATES = [{ a: 63, rest: 48 }, { a: -9, rest: 14 }], FAV = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let share = value;
  const C = Cam(45, 0.5, 1.86);
  const pol = (a, r) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  const TIPS = [99, 171, 243, 315, 27];
  const star = (base, sh, tip, da = 17) => TIPS.flatMap((t) => [pol(t - da - 3, base), pol(t - da, sh), pol(t, tip), pol(t + da, sh), pol(t + da + 3, base)]);
  const five = (da, r, tip) => TIPS.flatMap((t) => [pol(t - da, r), pol(t, tip), pol(t + da, r)]);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 4);
  const slab = soft(five(30, 66, 95), 5);
  fit(C, slab.map(([x, y]) => [x, y, -5]).concat([[0, 0, 52]]), 200, 168);
  const P = proj(C), g = mk("g", {}, svg);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  // a straight-walled block on any outline, even one that folds inward: front walls far to near, then the top
  function block(to, pts, z0, z1, ticks) {
    const n = pts.length, area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - p[1] * pts[(i + 1) % n][0], 0);
    const w = pts.map((p, i) => { const q = pts[(i + 1) % n], k = Math.sign(area); return { p, q, f: ((q[1] - p[1]) - (q[0] - p[0])) * k > 1e-6, d: p[0] + p[1] + q[0] + q[1] }; });
    // only a real corner earns a line; a rounded one is left to the outline
    const sharp = (i) => { const u = w[(i + n - 1) % n], v = w[i], a = Math.atan2(u.q[1] - u.p[1], u.q[0] - u.p[0]), b = Math.atan2(v.q[1] - v.p[1], v.q[0] - v.p[0]); return Math.cos(a - b) < 0.8; };
    for (const s of w.filter((s) => s.f).sort((a, b) => a.d - b.d)) {
      const i = w.indexOf(s), prev = w[(i + n - 1) % n].f, next = w[(i + 1) % n].f;
      line(to, poly([...at([s.p, s.q], z0), ...at([s.q, s.p], z1)]), "fo");
      line(to, seg(...at([s.p, s.q], z0)) + (prev ? "" : seg(P(...s.p, z0), P(...s.p, z1))) + (next ? "" : seg(P(...s.q, z0), P(...s.q, z1))), "nf sil");
      if (prev && sharp(i)) line(to, seg(P(...s.p, z0), P(...s.p, z1)));
      if (ticks) line(to, seg(...at([s.p, s.q], z1 - 3.4)));
    }
    return line(to, poly(at(pts, z1)), "sil");
  }
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  block(g, slab, -5, BANK);
  // the moat: its edge on the bank, the water line under the far bank, ripples
  line(g, poly(at(soft(star(55, 62, 86, 19), 4), BANK)), "");
  for (const t of TIPS) for (const s of [-1, 1]) line(g, seg(P(...pol(t + s * 15, 59), 0), P(...pol(t + s * 9, 69), 0)));
  block(g, star(36, 46, 74), 0, WALL, true);
  line(g, poly(at(star(32.5, 41.5, 64, 14), WALL)));
  // the court, with its buildings back to front
  line(g, poly(at(TIPS.map((t) => pol(t, 33)), WALL)), "");
  const Z = WALL;
  const barrack = (x0, y0, x1, y1, h, r) => {
    const alongX = x1 - x0 > y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = Z + h;
    const ridge = alongX ? [P(x0, my, w + r), P(x1, my, w + r)] : [P(mx, y0, w + r), P(mx, y1, w + r)];
    line(g, poly(hull(at(rect(x0, y0, x1, y1), Z).concat(at(rect(x0, y0, x1, y1), w), ridge))), "sil");
    const end = alongX ? [P(x1, y0, w), ridge[1], P(x1, y1, w)] : [P(x0, y1, w), ridge[1], P(x1, y1, w)];
    line(g, open(end) + (alongX ? seg(P(x0, y1, w), P(x1, y1, w)) : seg(P(x1, y0, w), P(x1, y1, w))));
    for (let i = 1; i < 5; i++) line(g, alongX ? seg(P(lerp(x0, x1, i / 5), y1, Z + 2), P(lerp(x0, x1, i / 5), y1, w - 2)) : seg(P(x1, lerp(y0, y1, i / 5), Z + 2), P(x1, lerp(y0, y1, i / 5), w - 2)));
  };
  barrack(-13, -27, 15, -17, 7, 5);
  barrack(-27, -13, -17, 15, 7, 5);
  block(g, rect(-9, -9, 9, 9), Z, Z + 21);
  line(g, poly(hull([...at(rect(-11, -11, 11, 11), Z + 21), P(0, 0, Z + 35)])), "sil");
  line(g, seg(P(11, 11, Z + 21), P(0, 0, Z + 35)));
  for (const u of [-4, 4]) line(g, poly(at([[u - 1.3, 9], [u + 1.3, 9]], Z + 9).concat(at([[u + 1.3, 9], [u - 1.3, 9]], Z + 16))) + poly(at([[9, u - 1.3], [9, u + 1.3]], Z + 9).concat(at([[9, u + 1.3], [9, u - 1.3]], Z + 16))));
  barrack(17, -4, 25, 13, 5, 4);
  barrack(-4, 17, 13, 25, 5, 4);

  // gatehouses with their bridges; u runs along the wall, v outward
  const gates = [GATES[1], GATES[0]].map((q) => {
    const c = Math.cos(rad(q.a)), s = Math.sin(rad(q.a)), W = (u, v) => [v * c - u * s, v * s + u * c], grp = mk("g", {}, g), T = WALL + 6;
    block(grp, [W(-11, HINGE - 10), W(11, HINGE - 10), W(11, HINGE), W(-11, HINGE)], 0, T, true);
    const door = [[-HALF, BANK], ...Array.from({ length: 9 }, (_, i) => [-HALF * Math.cos(i * Math.PI / 8), 8.5 + 6 * Math.sin(i * Math.PI / 8)]), [HALF, BANK]];
    line(grp, poly(door.map(([u, z]) => P(...W(u, HINGE), z))), "");
    const chain = line(grp, "", "nf"), leaf = line(grp, "", "sil"), planks = line(grp, "");
    return { ...q, i: GATES.indexOf(q), W, T, chain, leaf, planks, sx: P(...W(0, HINGE + 8), 0)[0], t: tween(q.rest), last: NaN };
  }).sort((a, b) => a.i - b.i);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const q of gates) {
      const a = tval(q.t, now);
      if (!tdone(q.t, now)) moving = true;
      if (a === q.last) continue;
      q.last = a;
      const at3 = (u, l, k = 0) => P(...q.W(u, HINGE + 0.6 + l * SPAN * Math.sin(rad(a)) + k * Math.cos(rad(a))), BANK + l * SPAN * Math.cos(rad(a)) - k * Math.sin(rad(a)));
      const deck = (k) => [at3(-HALF, 0, k), at3(HALF, 0, k), at3(HALF, 1, k), at3(-HALF, 1, k)];
      q.leaf.setAttribute("d", poly(hull(deck(0).concat(deck(1.4)))));
      q.planks.setAttribute("d", [0.2, 0.4, 0.6, 0.8].map((l) => seg(at3(-HALF, l, 0), at3(HALF, l, 0))).join(""));
      q.chain.setAttribute("d", [-HALF, HALF].map((u) => seg(P(...q.W(u, HINGE), q.T - 2), at3(u, 0.94))).join(""));
    }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), o = a < 0 ? Math.max(act, 0) : a;
    act = a;
    for (const q of gates) {
      const d = Math.abs(q.i - o);
      tset(q.t, a < 0 ? q.rest : d ? 90 * share / d : 90, now, d * 60);
      q.leaf.classList.toggle("hi", q.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "90°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => setActive(gates.reduce((m, q, i) => (Math.abs(p[0] - q.sx) < Math.abs(p[0] - gates[m].sx) ? i : m), 0)),
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { share = v; if (act >= 0) { const a = act; act = -2; setActive(a); } }, destroy: bag.dispose };
}

hairline({
  name: "starfort",
  means: "A star-shaped fort in its moat: the drawbridge nearest the pointer drops to the far bank, the other eases down a little.",
  rules: [1, 2, 4, 5],
  range: [0.2, 0.45, 0.7],
  tour: [[150, 216], [285, 200], [170, 180], null],
  mount,
});
