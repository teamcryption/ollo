/**
 * Science classroom: a two-wall school lab on one slab. A skeleton model
 * hangs on its stand in the corner beside the blackboard, a fume hood stands
 * on the other wall, and two long pupils' benches cross the room with three
 * flasks on each. The pointer picks a flask: it lifts off the bench and its
 * bubbles rise, and the flasks near it lift a little, staggered from it. At
 * rest one flask is raised, bubbling and bright. The slider is the stagger.
 *
 * The pattern: one of many; the pick is the flask whose rest middle is
 * nearest the pointer on screen.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 108, H = 70, T = 4, BT = 21, LIFT = 24, FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.83);
  fit(C, [[-T - 2, -T - 2, H], [W + 2, -T, 0], [-T, D + 2, 0], [W + 2, D + 2, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const turnedD = (x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 13 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 12), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return { sil: poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), crease: open(arc(e, 0, 180)) };
  };
  const turned = (p, x, y, prof) => { const s = solid(p); put(s, turnedD(x, y, prof)); return s; };

  // the room
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 3, 3, 3, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(W, 0, H), P(0, 0, H), P(0, D, H)]) + seg(P(0, 0, 0), P(0, 0, H)));
  // the blackboard: an orbit drawing and its chalk ledge
  ln(g, qx(44, 26, 100, 60, 0.6, 2), "");
  ln(g, qx(46, 28, 98, 58, 0.6, 1.2));
  for (const t of [0, 60, 120]) ln(g, poly(circ(1, 40).map((q) => { const a = 13 * q.u, b = 4.6 * q.v, c = Math.cos(rad(t)), s = Math.sin(rad(t)); return P(0.6, 64 + a * c - b * s, 43 + a * s + b * c); })));
  ln(g, seg(P(0.6, 84, 50), P(0.6, 94, 50)) + seg(P(0.6, 84, 45), P(0.6, 91, 45)) + seg(P(0.6, 84, 40), P(0.6, 94, 40)));
  box(g, 0, 46, 3, 98, 24.5, 26, 0.6, 0.3);

  // the fume hood: cabinet, glass sash, duct
  turned(g, 84, 10, [[5, 64], [5, 78]]);
  box(g, 60, 0, 108, 20, 0, 64, 2, 1.2);
  ln(g, qy(64, 24, 104, 56, 20, 1.5), "");
  ln(g, qy(67, 34, 101, 54, 20) + seg(P(72, 20, 38), P(79, 20, 50)) + seg(P(77, 20, 38), P(84, 20, 50)) + qy(64, 4, 83, 20, 20) + qy(85, 4, 104, 20, 20));

  // the skeleton on its stand, drawn flat to the viewer
  const K = [20, 18], o = P(K[0], K[1], 0), u = C.S, sk = (x, z) => [o[0] + x * u, o[1] - z * u * 0.9];
  box(g, K[0] - 8, K[1] - 8, K[0] + 8, K[1] + 8, 0, 2.4, 4, 1);
  const bone = (pts, w = 0.85) => { for (let k = 1; k < pts.length; k++) { const [a, b] = [sk(...pts[k - 1]), sk(...pts[k])], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * w * u, ny = (b[0] - a[0]) / d * w * u; ln(g, poly(fillet([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], [2, 2, 2, 2], 3)), ""); } };
  const loop = (cx, cz, rx, rz, cls) => ln(g, poly(circ(1, 26).map((q) => sk(cx + rx * q.u, cz + rz * q.v))), cls);
  ln(g, seg(sk(0, 2), sk(0, 72)));
  bone([[-2.6, 31], [-3.6, 17], [-3.4, 4.5], [-6, 3.6]]); bone([[2.6, 31], [3.6, 17], [3.4, 4.5], [6, 3.6]]);
  bone([[-7.4, 53], [-9.4, 41], [-8.6, 29]]); bone([[7.4, 53], [9.4, 41], [8.6, 29]]);
  bone([[0, 56], [0, 33]], 0.8);
  ln(g, poly(fillet([sk(-5.6, 36), sk(0, 34), sk(5.6, 36), sk(3.6, 29.5), sk(0, 31), sk(-3.6, 29.5)], [4, 2, 4, 4, 2, 4], 4)), "");
  bone([[-7.4, 54], [7.4, 54]], 0.75);
  [[50.5, 5.6], [46.8, 6], [43.1, 5.4], [39.6, 4]].forEach(([z, r]) => loop(0, z, r, 1.3, "nf"));
  ln(g, poly(fillet([[-4.8, 69], [4.8, 69], [4.8, 62], [2.8, 60.5], [2.6, 57.4], [-2.6, 57.4], [-2.8, 60.5], [-4.8, 62]].map((q) => sk(...q)), [9, 9, 4, 3, 2, 2, 3, 4], 5)), "sil");
  loop(-2, 63.2, 1.3, 1.4, "nf"); loop(2, 63.2, 1.3, 1.4, "nf");
  ln(g, seg(sk(-1.4, 59.2), sk(1.4, 59.2)));

  // two benches, each with a sink tap and three flasks
  const items = [];
  for (const [j, y] of [[0, 40], [1, 78]]) {
    box(g, 34, y + 3, 104, y + 17, 0, BT - 3, 1.5, 0.9);
    ln(g, [0, 1, 2].map((k) => qy(38 + k * 21.4, 3, 57 + k * 21.4, BT - 5, y + 17)).join(""));
    box(g, 30, y, 108, y + 20, BT - 3, BT, 2.5, 1.2);
    for (let k = 0; k < 3; k++) {
      const x = 45 + k * 24;
      turned(g, x, y + 10, [[7, BT], [7, BT + 1]]);
      items.push({ i: j * 3 + k, j, k, x, y: y + 10, z: tween(0), last: NaN });
    }
  }
  for (const it of items) {
    it.s = solid(g);
    it.liq = ln(it.s.g, "");
    it.bub = [0, 1, 2, 3].map(() => mk("path", { class: "" }, it.s.g));
  }
  function draw(it, z) {
    const b = BT + 1.2 + z, t = z / LIFT;
    put(it.s, turnedD(it.x, it.y, [[7.4, b], [7.4, b + 2], [2.2, b + 12.5], [2.2, b + 17], [3, b + 17], [3, b + 18.4]]));
    it.liq.setAttribute("d", open([-1, -0.6, 0, 0.6, 1].map((q) => { const m = P(it.x, it.y, b + 5.5 - 1.4 * (1 - q * q)); return [m[0] + q * 5.7 * C.S, m[1]]; })));
    it.bub.forEach((el, n) => {
      const r = Math.max(0, Math.min(1, t * 1.9 - n * 0.14)) * [2.1, 2.9, 2.3, 3.4][n], m = P(it.x, it.y, b + 19 + t * (3 + n * 6.2)), dx = [0.6, -2.6, 2.8, -0.6][n] * t;
      el.setAttribute("d", r < 0.8 ? "" : poly(circ(1, 20).map((q) => [m[0] + (dx + r * q.u) * C.S, m[1] + r * q.v * C.S])));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { const z = tval(it.z, now); if (z !== it.last) { it.last = z; draw(it, z); } if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, it.y, BT + 8));
  function hit([sx, sy]) {
    let best = -1, bd = 70;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 0.8); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), n = a < 0 ? FAV : a, c = items[n];
    act = a;
    for (const it of items) {
      const d = Math.abs(it.k - c.k) + Math.abs(it.j - c.j);
      tset(it.z, a < 0 ? [0, 0, 0, 14, 3, 0][it.i] : [LIFT, 16, 11, 7][d], now, d * stag);
      it.s.sil.classList.toggle("hi", it.i === n);
    }
    read.textContent = a < 0 ? "rest" : (a + 1) * 50 + " ml";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sciencefair",
  means: "A school science room with a skeleton and a fume hood: the flask under the pointer lifts and bubbles, and those near it stir.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[222, 179], [204, 219], [191, 164], null],
  mount,
});
