/**
 * Pill factory: a conveyor belt on legs carrying five open pill bottles with
 * label bands, and over it a gantry rail between two posts on which a tablet
 * hopper rides. The pointer picks a bottle by where it is along the belt:
 * the hopper slides over it and a run of capsules drops from its nozzle
 * into the neck. At rest the hopper fills the second bottle, bright. The
 * slider is the pause before the capsules fall.
 *
 * The pattern: one of many in a single row (riffle), picked by rest screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, X0 = 14, STEP = 18, BY = 10, BZ = 17, RZ = 70, FAV = 1, COUNT = [30, 60, 45, 90, 30];
const disc = (x, y, r, n = 22) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pause = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-6, 0, 0], [106, 20, 0], [-6, 20, 0], [106, 0, RZ + 3], [-6, 0, RZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  for (const [x, y] of [[8, 2], [90, 2], [8, 15], [90, 15]]) box(x, y, x + 3, y + 3, 0, 12, 1, 0.4);
  const belt = box(-2, 0, 102, 20, 12, BZ, 6, 1.4);
  mk("path", { class: "nf lo", d: [20, 40, 60, 80].map((x) => seg(P(x, 0.6, BZ), P(x, 19.4, BZ))).join("") }, belt.g);
  box(-6, 7, -2, 13, 0, RZ + 3, 1.5, 0.6);

  const bottles = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, b = solid(g), neck = solid(g);
    put(b, prism(P, front, disc(x, BY, 5.5), disc(x, BY, 4.6), BZ, BZ + 16));
    mk("path", { class: "nf lo", d: [BZ + 5, BZ + 12].map((z) => open(run(disc(x, BY, 5.5), front).map((q) => P(q.u, q.v, z)))).join("") }, b.g);
    b.sil.setAttribute("d", poly(hull(ringAt(P, disc(x, BY, 5.5), BZ).concat(ringAt(P, disc(x, BY, 5.5), BZ + 15), ringAt(P, disc(x, BY, 3.2), BZ + 19)))));
    b.cr.setAttribute("d", "");
    put(neck, prism(P, front, disc(x, BY, 3.2), disc(x, BY, 2.4), BZ + 18, BZ + 21));
    bottles.push({ x, b });
  }

  // the capsules, then the hopper riding the rail, then the near post
  const pills = [0, 1, 2, 3].map(() => ({ sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));
  const rail = box(-4, 8, 104, 12, RZ, RZ + 3, 1.5, 0.6);
  const head = { car: solid(g), hop: solid(g), noz: solid(g) };
  box(102, 7, 106, 13, 0, RZ + 3, 1.5, 0.6);
  g.insertBefore(rail.g, head.car.g);

  const hx = tween(X0 + FAV * STEP);
  let pt = tween(1), lastX = NaN, lastT = NaN;
  const R = 1.7 * 2.5;
  function capsule(p, a, b) {
    const A = P(...a), Bp = P(...b), pts = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([A[0] + R * Math.cos(t), A[1] + R * Math.sin(t)], [Bp[0] + R * Math.cos(t), Bp[1] + R * Math.sin(t)]); }
    p.sil.setAttribute("d", poly(hull(pts)));
    const m = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2], dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy) || 1;
    p.cr.setAttribute("d", seg([m[0] - (dy / L) * R, m[1] + (dx / L) * R], [m[0] + (dy / L) * R, m[1] - (dx / L) * R]));
  }
  function draw(x, t) {
    if (x === lastX && t === lastT) return;
    lastX = x; lastT = t;
    let [o, i] = rings(x - 6, 5, x + 6, 15, 2, 0.8);
    put(head.car, prism(P, front, o, i, RZ - 4, RZ));
    const top = disc(x, BY, 8, 24), foot = disc(x, BY, 2.6, 16);
    head.hop.sil.setAttribute("d", poly(hull(ringAt(P, foot, 50).concat(ringAt(P, top, RZ - 6)))));
    head.hop.cr.setAttribute("d", poly(ringAt(P, disc(x, BY, 7, 24), RZ - 6)));
    put(head.noz, prism(P, front, disc(x, BY, 2.4, 14), disc(x, BY, 1.6, 14), 46, 50.5));
    pills.forEach((p, k) => {
      const z = 47 - (47 - (BZ + 23 + k * 4.2)) * t, tilt = [1.4, -1.2, 1, -1.5][k];
      if (t < 0.04) { p.sil.setAttribute("d", ""); p.cr.setAttribute("d", ""); return; }
      capsule(p, [x - tilt, BY, z - 1.2], [x + tilt, BY, z + 1.2]);
    });
  }

  const B = register(stage, (_dt, now) => { draw(tval(hx, now), tval(pt, now)); return !tdone(hx, now) || !tdone(pt, now); });
  bag.add(B.unregister);

  const mids = bottles.map((b) => P(b.x, BY, BZ + 10));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), k = a < 0 ? FAV : a, prev = act < 0 ? FAV : act;
    act = a;
    if (k !== prev) { pt = tween(0); tset(pt, 1, now, 500 + pause); }
    tset(hx, X0 + k * STEP, now, 0);
    bottles.forEach((b, j) => b.b.sil.classList.toggle("hi", j === k));
    read.textContent = a < 0 ? "rest" : COUNT[a] + " pills";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pause = v; }, destroy: bag.dispose };
}

hairline({
  name: "pillfactory",
  means: "A pill filling line: the tablet hopper slides along its rail to the bottle under the pointer and drops capsules into it.",
  rules: [1, 5, 6, 8],
  range: [0, 150, 400],
  tour: [[200, 180], [264, 212], [137, 148], null],
  mount,
});
