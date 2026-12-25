/**
 * Cake decorating: a round cake on a decorating turntable (a foot, a column
 * and a wide plate), a piping bag held over its rim, and the rosettes piped
 * so far trailing round the top edge. The pointer's bearing round the cake
 * is how far the table has turned: the piped arc and its rosettes follow on a
 * spring. At rest the cake is half piped and the bag is bright.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the cake top's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RP = 40, RC = 28, Z0 = 16, TOP = 40, N = 14, STEP = 360 / N, BAG = -0.62, REST = 200;
const rd = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const bx = (RC - 3) * Math.cos(BAG), by = (RC - 3) * Math.sin(BAG);
  fit(C, [[-RP, -RP, 0], [RP, RP, 0], [RP, -RP, 0], [-RP, RP, 0], [0, 0, TOP], [bx + 12, by - 8, TOP + 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, circ(20, 48), circ(18.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(4, 24), null, 3, Z0 - 2));
  const plate = solid(g);
  put(plate, prism(P, front, circ(RP, 72), circ(RP - 1.6, 72), Z0 - 2, Z0));
  put(solid(g), prism(P, front, circ(RC, 72), circ(RC - 1.8, 72), Z0, TOP));
  // a band of icing round the cake's side
  const band = [];
  for (let i = 0; i <= 40; i++) { const a = rd(45 + 180 * (i / 40) - 90 + 45); band.push(P(RC * Math.cos(a), RC * Math.sin(a), Z0 + 8)); }
  mk("path", { class: "nf lo", d: open(band) }, g);

  const arc = mk("path", { class: "nf" }, g);
  const dots = [];
  for (let k = 0; k < N; k++) dots.push(flatDot(g, C, 1.9, "dot m"));

  // the piping bag: a cone from the nozzle at the rim up and out, twisted shut at its top
  const cone = [], top = [], tw = [];
  const ux = bx + 10, uy = by - 6, uz = TOP + 30;
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; top.push(P(ux + 8 * Math.cos(a), uy + 8 * Math.sin(a), uz)); }
  cone.push(P(bx, by, TOP + 2.5), ...top);
  const bagS = solid(g);
  bagS.sil.setAttribute("d", poly(hull(cone)));
  bagS.cr.setAttribute("d", open(top.filter((_, i) => i > 2 && i < 14)));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; tw.push(P(ux + 2 * Math.cos(a), uy + 2 * Math.sin(a), uz)); tw.push(P(ux + 2.6 * Math.cos(a), uy + 2.6 * Math.sin(a), uz + 7)); }
  put(solid(g), { sil: poly(hull(tw)), crease: "" });
  put(solid(g), prism(P, front, circ(1.6, 12).map((q) => ({ ...q, u: q.u + bx, v: q.v + by })), null, TOP + 1.5, TOP + 5));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(th) {
    if (Math.abs(th - last) < 0.05) return;
    last = th;
    const pts = [];
    for (let i = 0; i <= 60; i++) { const a = BAG + rd(th * (i / 60)); pts.push(P((RC - 3) * Math.cos(a), (RC - 3) * Math.sin(a), TOP)); }
    arc.setAttribute("d", open(pts));
    dots.forEach((d, k) => {
      const on = k * STEP <= th;
      if (!on) { if (d.isConnected) d.remove(); return; }
      if (!d.isConnected) arc.after(d);
      const a = BAG + rd(th - k * STEP);
      place(d, P((RC - 3) * Math.cos(a), (RC - 3) * Math.sin(a), TOP));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(th) {
    sp.t = th;
    bagS.sil.classList.toggle("hi", th === REST);
    plate.sil.classList.toggle("hi", th !== REST);
    read.textContent = th === REST ? "rest" : Math.round(th) + "°";
    B.wake();
  }
  set(REST);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, TOP), r = Math.hypot(x, y);
      if (r > RP + 22) return set(REST);
      let d = ((Math.atan2(y, x) - BAG) * 180) / Math.PI;
      d = ((d % 360) + 360) % 360;
      set(Math.max(15, Math.round(d)));
    },
    leave: () => set(REST),
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cakedecorating",
  means: "A cake on a decorating turntable: the pointer's bearing turns the table, and the piped rosettes trail round the rim.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 150], [200, 205], [150, 185], null],
  mount,
});
