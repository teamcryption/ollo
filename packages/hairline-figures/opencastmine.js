/**
 * Open-pit mine: a round pit cut in benches, one road winding down from the
 * rim to the floor, where an excavator digs. Three loaded dump trucks climb in
 * convoy: the lead truck drives along the road to the bench the pointer is on,
 * following every bend, and the others keep their distance behind it. At rest
 * the convoy is nearly out, its lead truck bright. The slider is the gap the
 * trucks keep.
 *
 * The pattern: one number along a fixed path (a spring on turns of a spiral).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: boxes, drums, round bars and face lines, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1, R1 = R) => {
    const s = solid(to), foot = at(circ(R, 32), x, y), top = at(circ(R1, 32), x, y), b = Math.min(1, R1 * 0.3);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(at(circ(R1 - b, 32), x, y), front), z1)) });
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (pts) => open(pts.map((p) => P(...p)));
  return { P, front, path, box, at, drum, bar, line };
}

const S = 1.34, W = 164, M = W / 2, R0 = 75, STEP = 19, DROP = 8, ROAD = 16, TURNS = 2.4, A0 = 3.6, REST = 0.34, TAU = Math.PI * 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let gap = value;
  fit(C, [[0, 0, 12], [W, 0, 0], [0, W, 0], [W, W, -30]], 200, 162);
  const { P, front, path, box, drum, bar, at } = kit(C, S);
  const g = mk("g", {}, svg);
  box(g, 0, 0, W, W, -30, 0, 4);
  for (const z of [-10, -20]) path(g, open([[2.5, W, z], [W - 2, W, z], [W, W - 2, z], [W, 2.5, z]].map((p) => P(...p))));

  // the spiral: t counts turns down from the rim; out and inn are the road's two edges
  const pt = (t, r, z) => { const a = A0 + t * TAU; return [M + r * Math.cos(a), M + r * Math.sin(a), z]; };
  const zed = (t) => -DROP * t, out = (t) => R0 - STEP * t, inn = (t) => out(t) - ROAD, FLOOR = zed(TURNS);
  // a point is seen when it falls inside the crest that stands over it
  const inside = (p, r, z) => { const [a, b] = P(...p), [c, d] = P(M, M, z); return ((a - c) / (r * S)) ** 2 + ((b - d) / (r * S * 0.5)) ** 2 < 1; };
  const N = 72;
  const curve = (t0, t1, fn, cls, seen) => {
    let d = "", cur = [];
    const flush = () => { if (cur.length > 1) d += open(cur); cur = []; };
    for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const t = i / N, p = fn(t); if (!seen || seen(p, t)) cur.push(P(...p)); else flush(); }
    flush();
    path(g, d, cls);
  };
  const ticks = (t0, t1, a, b, seen) => {
    let d = "";
    for (let i = Math.round(t0 * 36); i <= Math.round(t1 * 36); i++) { const t = i / 36, q = b(t); if (seen(q, t)) d += seg(P(...a(t)), P(...q)); }
    path(g, d);
  };
  const rim = (t) => pt(t, R0 + 3, 0), crest = (t) => pt(t, inn(t), zed(t)), toe = (t) => pt(t + 1, out(t + 1), zed(t + 1));
  const foot = (t) => pt(t, inn(t) - 3 * (zed(t) - FLOOR) / DROP, FLOOR);
  const underRim = (p) => inside(p, R0 + 3, 0), under = (p, t) => inside(p, inn(t), zed(t));
  curve(0, 1, rim, "nf"); curve(0, 1, (t) => pt(t, out(t), zed(t)), "nf lo", underRim);
  ticks(0.1, 1, rim, (t) => pt(t, out(t), zed(t)), underRim);
  curve(0, TURNS, crest, "nf"); curve(0, TURNS - 1, toe, "nf lo", under); ticks(0, TURNS - 1, crest, toe, under);
  curve(TURNS - 1, TURNS, foot, "nf lo", under); ticks(TURNS - 1, TURNS - 0.1, crest, foot, under);

  // on the ground round the rim: the site office, and heaps of ore
  box(g, 5, 5, 25, 15, 0, 10, 1); box(g, 4, 4, 26, 16, 10, 12, 1);
  path(g, [9, 15, 21].map((x) => seg(P(x, 15, 4), P(x, 15, 7))).join(""));
  const heap = (x, y, r, h) => { drum(g, x, y, r, 0, h, r * 0.18); path(g, open([[r * 0.2, r * 0.1, h * 0.8], [r * 0.45, r * 0.3, h * 0.45], [r * 0.5, r * 0.6, h * 0.2]].map(([a, b, z]) => P(x + a, y + b, z)))); };
  heap(W - 16, 14, 12, 13); heap(W - 8, 31, 6, 7);
  heap(13, W - 16, 11, 11);

  // the excavator on the pit floor
  const back = mk("g", {}, svg), dig = mk("g", {}, svg), fore = mk("g", {}, svg), F = FLOOR;
  box(dig, M - 8, M - 8, M + 6, M - 3, F, F + 4, 2); box(dig, M - 8, M + 2, M + 6, M + 7, F, F + 4, 2);
  box(dig, M - 8, M - 6, M + 4, M + 5, F + 4, F + 12, 1.5);
  path(dig, bar([[M + 3, M - 3, F + 9], [M + 13, M - 5, F + 20]], 1.5), "sil"); path(dig, bar([[M + 13, M - 5, F + 20], [M + 19, M - 6, F + 8]], 1.2), "sil");
  box(dig, M + 15, M - 10, M + 22, M - 2, F + 3, F + 8, 1.5);

  // a dump truck: wheels, a flared tub with its load, and a cab over the nose
  const trucks = [0, 1, 2].map(() => {
    const k = mk("g", {}, fore), mkp = (cls) => path(k, "", cls);
    const parts = { wa: mkp("sil"), wb: mkp("sil"), wc: mkp("sil"), wd: mkp("sil"), frame: mkp("sil"), cab: solid(k), tub: solid(k), load: mkp("") };
    return { k, parts, last: NaN, lead: false };
  });
  function drive(tr, t) {
    if (t === tr.last) return;
    tr.last = t;
    const r = out(t) - 9, [cx, cy, z] = pt(t, r, zed(t)), h = A0 + t * TAU - Math.PI / 2, c = Math.cos(h), s = Math.sin(h), q = tr.parts;
    const turn = (ring) => ring.map((o) => ({ u: cx + o.u * c - o.v * s, v: cy + o.u * s + o.v * c, nu: o.nu * c - o.nv * s, nv: o.nu * s + o.nv * c }));
    const w = (u, v, zz) => [cx + u * c - v * s, cy + u * s + v * c, z + zz];
    const wheels = [[q.wa, -6, -5], [q.wb, 6.5, -5], [q.wc, -6, 5], [q.wd, 6.5, 5]];
    for (const [el, u, v] of wheels) el.setAttribute("d", bar([w(u, v - 1, 3), w(u, v + 1, 3)], 3));
    q.frame.setAttribute("d", poly(hull(ringAt(P, turn(rrect(-9, -3.5, 10, 3.5, 1, 4)), z + 3).concat(ringAt(P, turn(rrect(-9, -3.5, 10, 3.5, 1, 4)), z + 6)))));
    const tube = (el, f, tp, z0, z1) => { const a = turn(rrect(...f, 1, 4)), b = turn(rrect(...tp, 1, 4)), [x0, y0, x1, y1] = tp, i = turn(rrect(x0 + 0.9, y0 + 0.9, x1 - 0.9, y1 - 0.9, 0.5, 4)); put(el, { sil: poly(hull(ringAt(P, a, z + z0).concat(ringAt(P, b, z + z1)))), crease: poly(ringAt(P, i, z + z1)) }); };
    tube(q.tub, [-8, -4.5, 3, 4.5], [-11.5, -6, 5, 6], 6, 13);
    tube(q.cab, [5.5, -5, 11, 5], [5.5, -5, 10, 5], 5, 13);
    q.load.setAttribute("d", poly(hull(ringAt(P, turn(rrect(-9.5, -4.5, 3, 4.5, 3, 4)), z + 13).concat(ringAt(P, turn(rrect(-5, -1.5, 0, 1.5, 1.4, 4)), z + 17)))));
    // paint from the far side to the near one, whichever way it heads
    const far = (u, v) => w(u, v, 0)[0] + w(u, v, 0)[1];
    const order = [...wheels.map(([el, u, v]) => [el, far(0, v) < far(0, 0) ? -100 + far(u, v) * 0.01 : 100 + far(u, v) * 0.01]), [q.frame, -50], [q.tub.g, far(-3, 0) - far(0, 0)], [q.load, far(-3, 0) - far(0, 0) + 0.1], [q.cab.g, far(8, 0) - far(0, 0)]].sort((a, b) => a[1] - b[1]);
    tr.k.append(...order.map((o) => o[0]));
    tr.depth = cx + cy;
  }
  const sp = spring(REST), gp = spring(gap);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt), n = stepS(gp, dt);
    trucks.forEach((tr, i) => drive(tr, sp.x + i * gp.x));
    [...trucks].sort((a, b) => a.depth - b.depth).forEach((tr) => (tr.depth < W ? back : fore).append(tr.k));
    return m || n;
  });
  bag.add(B.unregister);
  for (const el of [trucks[0].parts.tub.sil, trucks[0].parts.cab.sil, trucks[0].parts.load]) el.classList.add("hi");

  const stops = Array.from({ length: 160 }, (_, i) => { const t = 0.08 + i * 0.0103; return [t, P(...pt(t, out(t) - 9, zed(t) + 5))]; });
  function move([px, py]) {
    let best = REST, d = Infinity;
    for (const [t, [a, b]] of stops) { const e = (a - px) ** 2 + ((b - py) * 1.6) ** 2; if (e < d) { d = e; best = t; } }
    if (d > 60 ** 2) return leave();
    sp.t = best;
    read.textContent = "-" + Math.round(best * DROP * 10) + " m";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  leave();
  return { set: (v) => { gap = v; gp.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "opencastmine",
  means: "An open-pit mine: loaded trucks climb the winding road in convoy to the bench under the pointer.",
  rules: [3, 4, 6, 8],
  range: [0.15, 0.24, 0.32],
  tour: [[120, 150], [270, 130], [200, 210], null],
  mount,
});
