/**
 * Coastguard tower: a tapered lookout on a rocky headland, waves around it,
 * a door with steps at its foot and a window up its face, a railed gallery
 * and a round glass lantern room under a cone roof and mast. A spotting
 * scope stands on the gallery's sea corner. The pointer is where to look:
 * the scope turns on a spring to face it across the sea. At rest it looks
 * out to the right, bright. The slider is how quickly it turns.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is on the sea's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GZ = 49, PIV = [9, 9, 56], REST = 15, AMIN = -40, AMAX = 125;
const rock = (k) => circ(1, 48).map((q) => { const t = Math.atan2(q.v, q.u), r = k * (34 + 4 * Math.sin(3 * t) + 2.5 * Math.cos(5 * t + 1)); return { ...q, u: q.u * r, v: q.v * r }; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-40, -40, -8], [44, 44, -8], [44, -40, -8], [-40, 44, -8], [0, 0, 82]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let d = "";
  for (let i = 0; i < 7; i++) {
    const a0 = (i / 7) * Math.PI * 2, R = 44 + (i % 2) * 4, pts = [];
    for (let j = 0; j <= 6; j++) { const a = a0 + (j / 6) * 0.5; pts.push(P(R * Math.cos(a), R * Math.sin(a), -8)); }
    d += open(pts);
  }
  mk("path", { class: "nf lo", d }, g);
  const rk = solid(g), rIn = rock(0.86);
  put(rk, { sil: poly(hull(ringAt(P, rock(1), -8).concat(ringAt(P, rock(0.92), 0)))), crease: open(ringAt(P, run(rIn, front), 0)) });
  // the tower: foot wider than top; door, steps and window on its near faces
  const foot = rrect(-10, -10, 10, 10, 3, 10), top = rrect(-7, -7, 7, 7, 2.5, 10), inner = rrect(-5.6, -5.6, 5.6, 5.6, 1.8, 10);
  const tw = solid(g);
  put(tw, { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, 46)))), crease: open(ringAt(P, run(inner, front), 46)) });
  const fy = (z) => 10 - (3 * z) / 46;
  const onY = (pts) => poly(pts.map(([x, z]) => P(x, fy(z), z))), onX = (pts) => poly(pts.map(([y, z]) => P(fy(z), y, z)));
  mk("path", { class: "nf lo", d: onY([[-2, 24], [2, 24], [2, 31], [-2, 31]]) + onX([[-3, 0], [3, 0], [3, 9], [0, 11], [-3, 9]]) + onX([[-2, 30], [2, 30], [2, 37], [-2, 37]]) }, tw.g);
  const [sr, si] = rings(10, -4, 15, 4, 1.2, 0.5);
  put(solid(g), prism(P, front, sr, si, 0, 2));
  const [gr, gi] = rings(-12, -12, 12, 12, 3, 1.2);
  put(solid(g), prism(P, front, gr, gi, 46, GZ));
  const lan = solid(g);
  put(lan, prism(P, front, circ(8, 32), circ(6.8, 32), GZ, 63));
  d = "";
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; if (Math.cos(a) + Math.sin(a) > -0.3) d += seg(P(8 * Math.cos(a), 8 * Math.sin(a), GZ + 1), P(8 * Math.cos(a), 8 * Math.sin(a), 62)); }
  mk("path", { class: "nf lo", d }, lan.g);
  mk("path", { d: poly(hull(ringAt(P, circ(10, 32), 63).concat(ringAt(P, circ(10, 32), 64.5), [P(0, 0, 72)]))) }, g);
  mk("path", { class: "nf", d: seg(P(0, 0, 72), P(0, 0, 82)) }, g);
  d = open(ringAt(P, run(rrect(-11.5, -11.5, 11.5, 11.5, 2.5, 6), front), 54));
  for (const [x, y] of [[11.5, -6], [11.5, 6], [-6, 11.5], [6, 11.5], [11.5, 11.5]]) d += seg(P(x, y, GZ), P(x, y, 54));
  mk("path", { class: "nf lo", d }, g);
  mk("path", { class: "nf", d: seg(P(PIV[0], PIV[1], GZ), P(PIV[0], PIV[1], PIV[2])) }, g);
  const tube = mk("path", { class: "sil hi" }, g), lens = mk("path", { class: "nf" }, g);
  const sa = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function ring(c, dir, r) {
    const u = [-dir[1], dir[0], 0], v = [0, 0, 1];
    return Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(q(0), q(1), q(2)); });
  }
  function draw() {
    const A = Math.round(sa.x * 2) / 2;
    if (A === last) return;
    last = A;
    const a = (A * Math.PI) / 180, dir = [Math.cos(a), Math.sin(a), 0];
    const at = (s) => PIV.map((p, j) => p + dir[j] * s);
    const back = ring(at(-4), dir, 2), fr = ring(at(17), dir, 3.2);
    tube.setAttribute("d", poly(hull(back.concat(fr))));
    lens.setAttribute("d", poly(fr));
  }
  const B = register(stage, (dt) => { const m = stepS(sa, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    sa.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round((over + 405) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x - PIV[0], y - PIV[1]) > 6 ? clamp((Math.atan2(y - PIV[1], x - PIV[0]) * 180) / Math.PI, AMIN, AMAX) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sa.k = 100 * v; sa.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "coastguardtower",
  means: "A coastguard lookout on a headland: the scope on its gallery turns to face the pointer across the sea.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[255, 210], [200, 270], [110, 220], null],
  mount,
});
