/**
 * Wellhead tree: a christmas-tree valve stack on a wellhead flange, two
 * master valves, a cross with a wing valve and its outlet, a swab valve and
 * a tree cap, each valve with a handwheel. The pointer's height on the stack
 * is how far the well is opened: every valve at and below it turns its wheel
 * open, staggered from the pointer's level, and once the masters and the wing
 * are open the flow line is bright. At rest the wheels sit at odd angles and
 * the lower master is bright. The slider is how far a wheel turns.
 *
 * The pattern: a stepped choice by height (the hit reads the rest pose's
 * screen height, which never moves), tweens staggered by distance.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, seg, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 7, TURN = Math.PI * 1.5, STEP = 45;
const VALVES = [
  { cx: 0, yb: 9, zc: 16, rest: 0.1, base: 0.3 },
  { cx: 0, yb: 9, zc: 31, rest: 0, base: 1.1 },
  { cx: 28, yb: 7, zc: 46, rest: 0.25, base: 0.7 },
  { cx: 0, yb: 9, zc: 61, rest: 0.05, base: 1.6 },
];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, 80], [52, 0, 38], [52, 0, 54], [0, 23, 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1) => { const [r, i] = rings(x0, y0, x1, y1, 3, 1.2); return put(solid(g), prism(P, front, r, i, z0, z1)); };
  const drum = (r, z0, z1, b) => put(solid(g), prism(P, front, circ(r, 40), b ? circ(r - b, 40) : null, z0, z1));
  const pipe = (x0, x1, r, zc, cls) => {
    const pts = [];
    for (const x of [x0, x1]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(x, r * Math.cos(t), zc + r * Math.sin(t))); }
    return mk("path", { class: cls, d: poly(hull(pts)) }, g);
  };

  drum(20, 0, 4, 1.4);
  drum(7.5, 4, 10);
  block(-9, -9, 9, 9, 10, 22);
  drum(11, 22, 25, 1);
  block(-9, -9, 9, 9, 25, 37);
  drum(11, 37, 40, 1);
  block(-8, -8, 8, 8, 40, 52);
  // the wing: pipe, wing valve, the flow line and its outlet flange
  pipe(8, 22, 4, 46, "sil");
  block(22, -7, 34, 7, 39, 53);
  const flow = [pipe(34, 48, 4, 46, "sil"), pipe(48, 51, 7.5, 46, "sil")];
  flow.push(mk("path", { class: "nf lo", d: poly(circ(5.6, 28).map((q) => P(51, q.u, 46 + q.v))) }, g));
  const wheels = [];
  const wheel = (v, k) => {
    const stem = mk("path", { class: "nf" }, g), rim = mk("path", { class: "sil" }, g), spokes = mk("path", { class: "nf" }, g);
    wheels[k] = { ...v, k, stem, rim, spokes, tw: tween(v.rest), last: NaN };
  };
  wheel(VALVES[2], 2);
  drum(11, 52, 55, 1);
  block(-9, -9, 9, 9, 55, 67);
  drum(6.5, 67, 74);
  drum(9, 74, 77, 1);
  drum(2, 77, 80);
  [0, 1, 3].forEach((k) => wheel(VALVES[k], k));

  function draw(w, v) {
    if (v === w.last) return;
    w.last = v;
    // a rising stem: the wheel backs out along it as it opens
    const a = w.base + v * TURN * turn, yw = w.yb + 4 + 7 * v, c = [w.cx, yw, w.zc];
    w.stem.setAttribute("d", seg(P(w.cx, w.yb, w.zc), P(...c)));
    w.rim.setAttribute("d", poly(circ(RW, 32).map((q) => P(w.cx + q.u, yw, w.zc + q.v))));
    let d = "";
    for (let i = 0; i < 3; i++) { const t = a + (i * Math.PI * 2) / 3; d += seg(P(...c), P(c[0] + (RW - 0.6) * Math.cos(t), c[1], c[2] + (RW - 0.6) * Math.sin(t))); }
    w.spokes.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const w of wheels) { draw(w, tval(w.tw, now)); if (!tdone(w.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the pointer's height on the stack's axis, read against the rest pose
  const y0 = P(0, 0, 0)[1], dz = y0 - P(0, 0, 1)[1], x0 = P(0, 0, 0)[0];
  let open = -2;
  function setOpen(n) {
    if (n === open) return;
    const now = performance.now(), a = n < 0 ? 0 : Math.max(0, n - 1);
    open = n;
    wheels.forEach((w) => tset(w.tw, n < 0 ? w.rest : w.k < n ? 1 : 0, now, Math.abs(w.k - a) * STEP));
    const flowing = n >= 3;
    wheels.forEach((w) => w.rim.classList.toggle("hi", n < 0 ? w.k === 0 : !flowing && w.k === n - 1));
    flow.forEach((el) => el.classList.toggle("hi", flowing));
    read.textContent = n < 0 ? "rest" : n + "/4 open";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (y0 - sy) / dz;
      if (z < -12 || z > 92 || Math.abs(sx - x0) > 120) return setOpen(-1);
      setOpen(VALVES.filter((v) => P(v.cx, v.yb + 4, v.zc)[1] >= sy - 7).length);
    },
    leave: () => setOpen(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setOpen(-1);
  return { set: (v) => { turn = v; for (const w of wheels) w.last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wellhead",
  means: "A wellhead christmas tree: the valves at and below the pointer turn open, and the flow line lights once the well flows.",
  rules: [1, 2, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 214], [220, 170], [165, 112], null],
  mount,
});
