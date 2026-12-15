/**
 * Interior layout: a low-walled room on a gridded floor with four pieces in
 * it: a bed, an armchair, a desk with its chair, and a round table with three
 * stools. The piece under the pointer lifts and turns, leaving a dashed print
 * of where it stood; the others shift a little, less with distance. At rest
 * the armchair stands askew, bright. The slider is how far a piece turns.
 *
 * The pattern: a choice (tweens, staggered by distance); the hit is on the
 * floor, against where each piece stands at rest.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tset, tween, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const S0 = 104, LIFT = 20, FAV = 1;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// a part: [ring, inner], from z0 to z1, and the layer it is painted in
const b = (x0, y0, x1, y1, z0, z1, lay = 0, r = 1.4, c = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, c); return { o, i: c ? i : null, z0, z1, lay, x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; };
const d = (x, y, r, z0, z1, lay = 0, c = 1) => { const m = (q) => circ(q, 48).map((e) => ({ ...e, u: e.u + x, v: e.v + y })); return { o: m(r), i: c ? m(r - c) : null, z0, z1, lay, x, y }; };
const PIECES = [
  { name: "bed", x: 28, y: 31, foot: [17, 24], rest: 0, parts: [
    b(-17, -20, 17, 23, 2, 8, 0, 2, 0), b(-17, -24, 17, -20.2, 0, 24, -1, 2, 1), b(-16, -20, 16, 22.4, 8, 13, 1, 3.5, 1.4),
    b(-14, -18, -1.2, -9, 13, 16, 2, 2.6, 1), b(1.2, -18, 14, -9, 13, 16, 2, 2.6, 1), b(-16.8, -4, 16.8, 23, 8.5, 14.4, 3, 2.4, 1.3)] },
  { name: "chair", x: 78, y: 25, foot: [13, 12], rest: 16, parts: [
    b(-12, -8, 12, 11, 2.5, 8, 0, 2, 0), b(-8, -8, 8, 11.5, 8, 12.5, 0.5, 2.4, 1.2), b(-13, -11, -8.4, 11, 2.5, 17, 0.5, 2, 1), b(8.4, -11, 13, 11, 2.5, 17, 0.5, 2, 1), b(-13, -13, 13, -8.4, 2.5, 26, 0.5, 2.2, 1.1)] },
  { name: "desk", x: 28, y: 79, foot: [19, 15], rest: 0, parts: [
    b(-18, -14, -15.5, 2, 0, 17, 0, 0.8, 0), b(6, -14, 18, 2, 0, 17, 0, 1, 0), b(-19, -15, 19, 3, 17, 19.5, 1, 1.2, 1),
    b(-9, -12, 7, -10.4, 23, 34, 2, 0.8, 0.5), b(-3, -13, 1, -9, 19.5, 23, 1.5, 0.8, 0), b(-8, -6, 6, -1.5, 19.5, 20.6, 3, 0.8, 0.5),
    d(-3, 12, 1.4, 0, 9, 0, 0), b(-9, 6, 3, 17, 9, 12, 0.5, 2.5, 1), b(-9, 16, 3, 18.4, 13, 26, 0.6, 1.1, 0.7)] },
  { name: "table", x: 78, y: 76, foot: [22, 22], rest: 0, parts: [
    d(0, 0, 7, 0, 1.6, -1, 1), d(0, 0, 2, 1.6, 16, 0, 0), d(0, 0, 15, 16, 18.4, 5, 1.3), d(3, -2, 3, 18.4, 23, 6, 0.8),
    ...[20, 140, 260].flatMap((a) => { const x = 19.5 * Math.cos((a * Math.PI) / 180), y = 19.5 * Math.sin((a * Math.PI) / 180); return [d(x, y, 4, 0, 9.5, 0, 0), d(x, y, 5.4, 9.5, 12, 0.2, 1)]; })] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spin = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -4, 20], [S0, 0, -5], [0, S0, -5], [S0, S0, -5], [28, 10, 44]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, c) => { const [o, i] = rings(x0, y0, x1, y1, r, c); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-4, -4, S0, S0, -5, 0, 2, 1.2);
  let grid = "";
  for (let k = 1; k < 8; k++) grid += seg(P(k * 13, 0, 0), P(k * 13, S0 - 2, 0)) + seg(P(0, k * 13, 0), P(S0 - 2, k * 13, 0));
  mk("path", { class: "nf lo", d: grid }, g);
  // two cut-away walls, a door gap in one and a low window sill in the other
  box(-4, -4, 46, 0, 0, 20, 1, 0.9); box(46, -4, 88, 0, 0, 9, 1, 0.9); box(88, -4, S0, 0, 0, 20, 1, 0.9);
  box(-4, -4, 0, 46, 0, 20, 1, 0.9); box(-4, 64, 0, S0, 0, 20, 1, 0.9);
  const prints = mk("g", {}, g);

  const items = PIECES.map((p, k) => {
    const print = mk("path", { class: "nf dash", d: "" }, prints), grp = mk("g", {}, g);
    return { ...p, k, print, els: p.parts.map(() => solid(grp)), a: tween(p.rest), z: tween(0), last: "" };
  });
  items.slice().sort((p, q) => p.x + p.y - q.x - q.y).forEach((p) => g.appendChild(p.els[0].g.parentNode));

  function draw(p, a, z) {
    const key = a.toFixed(2) + "," + z.toFixed(2);
    if (key === p.last) return;
    p.last = key;
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    // paint the parts far to near as they turn, each layer over the one beneath it
    const dep = (q) => q.x * c - q.y * s + q.x * s + q.y * c, ord = p.parts.slice().sort((q, r) => paintKey(p, q, dep(q)) - paintKey(p, r, dep(r)));
    ord.forEach((q, i) => put(p.els[i], prism(P, front, turn(q.o, t, p.x, p.y), q.i && turn(q.i, t, p.x, p.y), q.z0 + z, q.z1 + z)));
    const [fx, fy] = p.foot;
    p.print.setAttribute("d", z > 0.6 ? poly(ringAt(P, turn(p.k === 3 ? circ(fx, 48) : rrect(-fx, -fy, fx, fy, 3, 6), (p.rest * Math.PI) / 180, p.x, p.y), 0)) : "");
  }
  // a headboard, a chair's back or a stool goes by its depth; what lies on top goes by its layer
  const paintKey = (p, q, dp) => (p.k === 0 ? (q.lay < 0 ? Math.sign(dp) * 50 : q.lay * 8 + dp * 0.05) : p.k === 1 ? (q.lay ? 100 + dp : 0) : p.k === 2 ? (q.y > 4 ? (dp > 0 ? 200 : -200) + q.lay * 20 : q.lay * 30 + dp * 0.1) : q.x || q.y > 3 ? (Math.hypot(q.x, q.y) > 9 ? (dp > 0 ? 200 : -200) + dp * 2 + q.lay : q.lay * 10) : q.lay * 10);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of items) { draw(p, tval(p.a, now), tval(p.z, now)); if (!tdone(p.a, now) || !tdone(p.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function choose(k, force) {
    if (k === act && !force) return;
    act = k;
    const now = performance.now(), o = items[k];
    for (const p of items) {
      const far = o ? Math.hypot(p.x - o.x, p.y - o.y) : 0, on = p === o;
      tset(p.a, !o ? p.rest : on ? p.rest + spin : p.rest + (far < 60 ? 9 : 4), now, far * 1.6);
      tset(p.z, on ? LIFT : 0, now, far * 1.6);
      for (const e of p.els) e.sil.classList.toggle("hi", o ? on : p.k === FAV);
    }
    read.textContent = o ? o.name + " " + Math.round(spin) + "°" : "rest";
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 8); let k = -1, bd = 38; for (const p of items) { const e = Math.hypot(p.x - x, p.y - y); if (e < bd) { bd = e; k = p.k; } } choose(k); },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spin = v; choose(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "interiormoodroom",
  means: "A room layout on a grid: the piece of furniture under the pointer lifts and turns, leaving a dashed print where it stood.",
  rules: [1, 2, 5, 6],
  range: [20, 50, 90],
  tour: [[200, 120], [280, 160], [200, 220], null],
  mount,
});
