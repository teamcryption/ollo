/**
 * Mini donut machine: a long fryer pan on a block base, a batter hopper held
 * over the far end of the oil by a post and arm, a plunger rod in the hopper,
 * and small donut rings floating down the pan. The pointer, moving along the
 * machine, works the plunger: each stroke drops a ring into the oil and the
 * rings drift towards the near end. At rest two rings float, the first
 * bright. The slider is the reach.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen x over the machine's fixed rest box; rings painted far to near.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const HX = 14, HY = 15, N = 6, GAP = 11, OFF = 14, SPAN = 44, XMAX = 63;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.9);
  const PTS = [[0, -6, 0], [72, 30, 0], [72, -6, 0], [0, 30, 0], [10, -4, 50], [18, 1, 50], [HX, HY, 62], [6, 7, 42], [22, 23, 42]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (s, x, y, r, z0, z1, b = 1) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  box(0, -6, 72, 30, 6, 1.5, 0, 10);
  box(10, -4, 18, 1, 2, 0.8, 10, 50);
  box(2, 4, 70, 26, 4, 1.2, 10, 16);
  // the rings, far to near: the last made is the nearest the hopper
  const dn = [];
  for (let k = N - 1; k >= 0; k--) { const s = solid(g); dn[k] = { s, hole: mk("path", { class: "nf lo" }, s.g) }; }
  box(12, -3, 16, 14, 1.5, 0.6, 40, 44);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, disc(HX, HY, 2.5), 24).concat(ringAt(P, disc(HX, HY, 8), 32)))), crease: "" });
  cyl(solid(g), HX, HY, 8, 32, 42, 1.4);
  const rod = solid(g), knob = solid(g);

  function draw(t) {
    const off = OFF + t * SPAN;
    let n = 0;
    for (let k = 0; k < N; k++) {
      const x = HX + off - k * GAP, d = dn[k];
      if (x < HX || x > XMAX) { d.s.sil.setAttribute("d", ""); d.s.cr.setAttribute("d", ""); d.hole.setAttribute("d", ""); continue; }
      n++;
      cyl(d.s, x, HY, 4.5, 15, 17.5, 1);
      d.hole.setAttribute("d", poly(ringAt(P, disc(x, HY, 1.7, 16), 17.5)));
    }
    const top = 46 + 10 * ((off / GAP) % 1);
    cyl(rod, HX, HY, 1.3, 42, top, 0.4);
    cyl(knob, HX, HY, 3.2, top, top + 3, 0.8);
    return n;
  }
  const sp = spring(0);
  let last = 0;
  draw(0);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen x along the machine's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const SX0 = Math.min(...xs), SX1 = Math.max(...xs), SY0 = Math.min(...ys), SY1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < SX0 - 10 || sx > SX1 + 10 || sy < SY0 - 10 || sy > SY1 + 10) return -1;
    return clamp((sx - SX0) / (SX1 - SX0), 0, 1);
  }
  const count = (t) => { let n = 0; for (let k = 0; k < N; k++) { const x = HX + OFF + t * SPAN - k * GAP; if (x >= HX && x <= XMAX) n++; } return n; };
  function set(t) {
    sp.t = t < 0 ? 0 : t * reach;
    dn[0].s.sil.classList.toggle("hi", t < 0);
    knob.sil.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : "× " + count(sp.t);
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "donutfryer",
  means: "A mini donut machine: the pointer works the hopper's plunger, dropping batter rings that float down the oil.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[120, 200], [194, 186], [290, 230], null],
  mount,
});
