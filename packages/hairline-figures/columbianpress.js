/**
 * Columbian press: an iron hand press, a bed running through two cheeks, a
 * head across their tops with the eagle counterweight on it, a platen hung
 * over the forme and the bar out to the side. The bar swings toward the
 * pointer's bearing: the further it pulls, the lower the platen comes onto
 * the forme and the higher the eagle lifts. At rest the bar is back, the
 * platen hangs open and the eagle is bright. The slider is the bar's reach.
 *
 * The pattern: a continuous aim on a spring; the hit is the pointer's bearing
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A0 = -55, A1 = 12, R0 = 15, R1 = 50, BZ = 44, FT = 10, PZ = 24, LIFT = 9;
const bar = (a, r) => [r * Math.cos(rad(a)), r * Math.sin(rad(a)), BZ];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = false;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-40, -21, 0], [40, 21, 0], [40, -21, 0], [-40, 21, 0], [0, 0, 80 + LIFT], bar(A0, R1), bar(A1, R1)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2.5, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };

  // back to front: far cheek, bed, forme, platen, near cheek, head, eagle, bar
  box(solid(g), -8, -21, 8, -14, 0, 66, 3);
  box(solid(g), -40, -14, 40, 14, 0, 6, 4);
  box(solid(g), -12, -11, 12, 11, 6, FT, 1.5, 0.7);
  const spindle = mk("path", { class: "nf lo" }, g);
  const platen = solid(g);
  box(solid(g), -8, 14, 8, 21, 0, 66, 3);
  box(solid(g), -10, -21, 10, 21, 60, 70, 3);
  const eagle = solid(g);
  const barEl = mk("path", { class: "nf sil" }, g), knob = solid(g);

  const t = spring(0);
  let last = "";
  function draw() {
    const key = t.x.toFixed(3) + reach;
    if (key === last) return;
    last = key;
    const u = clamp(t.x, 0, 1) * reach, pz = PZ - u * (PZ - FT - 1), a = A0 + u * (A1 - A0);
    box(platen, -11, -12, 11, 12, pz, pz + 4, 2, 0.8);
    spindle.setAttribute("d", seg(P(0, 0, pz + 4), P(0, 0, 60)));
    const [eo, ei] = [circ(6, 24), circ(5, 24)], ez = 70 + 1 + u * LIFT;
    put(eagle, prism(P, front, eo, ei, ez, ez + 8));
    barEl.setAttribute("d", seg(P(...bar(a, R0)), P(...bar(a, R1))));
    const [kx, ky] = bar(a, R1);
    put(knob, prism(P, front, circ(2.6, 16).map((q) => ({ ...q, u: q.u + kx, v: q.v + ky })), circ(1.8, 16).map((q) => ({ ...q, u: q.u + kx, v: q.v + ky })), BZ - 3, BZ + 3));
    read.textContent = over ? Math.round(pz - FT) + " mm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);


  function aim(p) {
    let next = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) < 110) { over = true; next = clamp((Math.atan2(y, x) * 180 / Math.PI - A0) / (A1 - A0), 0, 1); }
      else over = false;
    } else over = false;
    t.t = over ? Math.max(next, 0.08) : 0;
    eagle.sil.classList.toggle("hi", !over);
    platen.sil.classList.toggle("hi", over);
    last = "";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "columbianpress",
  means: "A Columbian hand press: the bar swings toward the pointer, the platen lowers onto the forme and the eagle counterweight lifts.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.75, 1],
  tour: [[300, 160], [262, 250], [209, 282], null],
  mount,
});
