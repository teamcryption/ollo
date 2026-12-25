/**
 * Bus depot: three electric buses on their charge lanes under a seamed shed
 * roof, with a pantograph charger hanging over each from the beam along its
 * front. The pointer picks a lane: its bus draws forward and its charger
 * folds down onto the roof rails, the others follow less with distance. At
 * rest the middle bus is on charge, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); lanes are picked on the
 * plane of the bus roofs, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put,
  register, rings, seg, solid, spring, stepS, tdone, tset, tval, tween, unproj,
} = HL;

/** The camera and a few builders: boxes, rounds, flat marks, and a convex profile pushed along x. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = (q) => P(q[0], q[1], q[2]);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7, n = 24) => {
    const s = solid(p), at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const soft = (ps, r = 1.6) => poly(fillet(ps, Array(ps.length).fill(r), 3));
  const flat = (p, ps, cls = "lo", r = 1.2) => line(p, soft(ps.map(W), r), cls);
  const edge = (p, ps, cls = "nf lo") => line(p, open(ps.map(W)), cls);
  const fy = (p, y, x0, z0, x1, z1, cls = "lo") => flat(p, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const fx = (p, x, y0, z0, y1, z1, cls = "lo") => flat(p, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const wheel = (p, x, y, z, r, cls = "") => {
    line(p, poly(circ(r, 24).map((q) => P(x, y + q.u, z + q.v))), cls);
    line(p, poly(circ(r * 0.45, 16).map((q) => P(x, y + q.u, z + q.v))));
  };
  // a convex profile [y, z], listed up the back and down the nose, from x0 to x1
  const ext = (prof, x0, x1) => {
    const n = prof.length, vis = prof.map((a, i) => { const b = prof[(i + 1) % n]; return -(b[1] - a[1]) * 0.612 + (b[0] - a[0]) * 0.5 > 1.6; });
    let cr = "";
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % n];
      if (vis[i]) cr += seg(P(x1, ...a), P(x1, ...b));
      if (vis[i] && vis[(i + n - 1) % n]) cr += seg(P(x0, ...a), P(x1, ...a));
    });
    return { sil: soft(hull(prof.flatMap((a) => [P(x0, ...a), P(x1, ...a)]))), crease: cr };
  };
  return { C, P, front, g, line, box, cyl, soft, flat, edge, fy, fx, wheel, ext };
}

const LANE = [4, 31, 58], BW = 17, LEN = 64, TOP = 24, HANG = 44, FULL = HANG - TOP - 1.6, BY = 50, FAV = 1;
const REST = [[5, 0], [FULL, 13], [10, 4]]; // each lane's charger drop and bus position

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { C, P, g, line, box, flat, edge, fy, fx, wheel } = kit(svg, 1.84, [[-6, 96, -4], [86, -12, -4], [86, 96, -4], [-6, -12, -4], [-6, -12, 38], [86, -12, 38], [-6, 50, 52]]);
  box(g, -6, -12, 86, 96, -4, 0, 5, 1.6);
  // lane lines and the back wall, then the far posts
  for (const x of [0, 26, 53, 79.5]) edge(g, [[x, 0, 0], [x, 92, 0]]);
  box(g, -3, -9, 83, -5, 0, 36, 1);
  const post = (x) => box(g, x, BY - 1.4, x + 2.8, BY + 1.4, 0, HANG, 0.6, 0.4);

  const lanes = LANE.map((x, k) => {
    if (k === 0) post(-3.4);
    const b = mk("g", {}, g), x1 = x + BW;
    for (const y of [13, 50]) wheel(b, x1 - 0.4, y, 4, 4);
    const body = box(b, x, 0, x1, LEN, 3, TOP, 2.6, 1);
    for (const y of [13, 50]) { wheel(b, x1, y, 4, 4, "lo"); }
    for (const [a, c] of [[4, 18], [19.5, 33.5], [35, 46]]) fx(b, x1, a, 12, c, 20.5);
    fx(b, x1, 54.4, 4.6, 61, 20.5); edge(b, [[x1, 57.7, 5], [x1, 57.7, 20]]);
    fy(b, LEN, x + 2, 10.5, x1 - 2, 18.6); fy(b, LEN, x + 4, 20, x1 - 4, 22.4);
    edge(b, [[x + 2.4, LEN, 6.6], [x + 5.6, LEN, 6.6]]); edge(b, [[x1 - 5.6, LEN, 6.6], [x1 - 2.4, LEN, 6.6]]);
    box(b, x + 3, 5, x1 - 3, 23, TOP, TOP + 2.6, 1.2);
    for (const u of [5, 12]) edge(b, [[x + u, 27, TOP], [x + u, 59, TOP]]);
    return { k, x, cx: x + BW / 2, b, body, drop: tween(REST[k][0]), y: tween(REST[k][1]), last: "" };
  });
  // the shed roof: higher at the front, seams running down it, the beam under its lip
  post(80.6);
  for (const l of lanes) {
    l.arm = mk("g", {}, g);
    l.far = line(l.arm, "", "nf"); l.head = solid(l.arm); l.near = line(l.arm, "", "nf sil");
  }
  box(g, -4, BY - 2.5, 84, BY + 2.5, HANG, HANG + 3, 1);
  for (const l of lanes) box(g, l.cx - 4, BY - 3.5, l.cx + 4, BY + 3.5, HANG - 2.6, HANG, 0.8);
  const rz = (y) => lerp(37, 50, (y + 13) / 68), Y0 = -13, Y1 = 55;
  flat(g, [[-7, Y1, rz(Y1) - 3], [87, Y1, rz(Y1) - 3], [87, Y0, rz(Y0) - 3], [87, Y0, rz(Y0)], [-7, Y0, rz(Y0)], [-7, Y1, rz(Y1)]], "sil");
  edge(g, [[-6, Y1, rz(Y1)], [87, Y1, rz(Y1)], [87, Y0, rz(Y0)]]);
  for (let x = 4; x < 84; x += 10.4) edge(g, [[x, Y0 + 2, rz(Y0 + 2)], [x, Y1 - 1, rz(Y1 - 1)]]);

  function draw(l, d, y) {
    const key = d.toFixed(2) + "," + y.toFixed(2);
    if (key === l.last) return;
    l.last = key;
    const o = P(0, 0, 0), q = P(0, y, 0);
    l.b.setAttribute("transform", `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`);
    // two folding arms, each a diamond that narrows as it opens down
    const z1 = HANG - 2.6, z0 = HANG - 1 - d, h = Math.max(0.2, z1 - z0 - 1.6), w = Math.sqrt(Math.max(4, 116 - (h * h) / 4)) * 0.72;
    const dia = (yy) => { const t = P(l.cx, yy, z1), b = P(l.cx, yy, z0 + 1.6), m = (z1 + z0 + 1.6) / 2; return open([t, P(l.cx - w, yy, m), b, P(l.cx + w, yy, m), t]); };
    l.far.setAttribute("d", dia(BY - 3)); l.near.setAttribute("d", dia(BY + 3));
    const [r, i] = rings(l.cx - 6, BY - 6, l.cx + 6, BY + 6, 1, 0.5);
    put(l.head, prism(P, facing(C), r, i, z0, z0 + 1.6));
  }
  const loop = register(stage, (_dt, now) => {
    let m = false;
    for (const l of lanes) { draw(l, tval(l.drop, now), tval(l.y, now)); if (!tdone(l.drop, now) || !tdone(l.y, now)) m = true; }
    return m;
  });
  bag.add(loop.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    for (const l of lanes) {
      const d = Math.abs(l.k - a), wait = Math.abs(l.k - from) * stag;
      tset(l.drop, a < 0 ? REST[l.k][0] : d === 0 ? FULL : d === 1 ? 6 : 2, now, wait);
      tset(l.y, a < 0 ? REST[l.k][1] : d === 0 ? 24 : d === 1 ? 5 : 0, now, wait);
      const on = l.k === (a < 0 ? FAV : a);
      for (const e of [l.body.sil, l.head.sil, l.near]) e.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : Math.round(FULL * 10) + " cm";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      setActive(x < -10 || x > 92 || y < -30 || y > 100 ? -1 : lanes.reduce((b, l) => (Math.abs(l.cx - x) < Math.abs(lanes[b].cx - x) ? l.k : b), 0));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "busdepot",
  means: "An electric bus depot: the bus in the lane under the pointer draws forward and its charger folds down onto the roof.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[164, 134], [200, 152], [236, 170], null],
  mount,
});
