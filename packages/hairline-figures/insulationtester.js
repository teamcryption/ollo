/**
 * Insulation tester: a hand-cranked tester in its case, the lid propped open
 * behind, a fan-shaped dial window and two terminals on top, and a crank on
 * the right side. The pointer is where the crank handle goes: the crank turns
 * to it on a spring, and the more it is wound up from hanging, the further
 * the needle sweeps up the dial. At rest the needle lies low and bright. The
 * slider is how quickly the crank follows.
 *
 * The pattern: a continuous aim round a fixed hub; the hit is solved in the
 * crank's own plane, which never moves.
 */
const {
  Cam, circ, fit, facing, fillet, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const HUB = [34, 4, 13], ARM = 12, DOWN = -Math.PI / 2, REST = -1.25, PV = [-4, 8, 26.2], NL = 16;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-32, -32, 0], [32, 24, 0], [-32, -32, 66], [32, -32, 66], [HUB[0] + 8, HUB[1] + ARM, HUB[2]], [HUB[0] + 8, HUB[1] - ARM, HUB[2]]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the lid, propped open behind the case
  const lid = [P(-30, -22, 26), P(30, -22, 26), P(30, -31, 64), P(-30, -31, 64)];
  mk("path", { class: "sil", d: poly(fillet(lid, [2, 2, 3, 3])) }, g);
  mk("path", { class: "nf lo", d: poly(fillet([P(-27, -23, 30), P(27, -23, 30), P(27, -30.2, 61), P(-27, -30.2, 61)], [2, 2, 2, 2])) }, g);
  const [cr, ci] = rings(-30, -22, 30, 22, 4, 1.5);
  put(solid(g), prism(P, front, cr, ci, 0, 26));
  // the dial window: a fan round the needle's pivot
  const fan = [P(PV[0], PV[1], PV[2])];
  for (let i = 0; i <= 16; i++) { const a = rad(205 + (i / 16) * 130); fan.push(P(PV[0] + (NL + 3) * Math.cos(a), PV[1] + (NL + 3) * Math.sin(a), PV[2])); }
  mk("path", { class: "nf lo", d: poly(fillet(fan, fan.map(() => 1.5))) }, g);
  for (const a of [210, 270, 330]) place(mk("circle", { r: 0.9, class: "dot off" }, g), P(PV[0] + (NL + 1) * Math.cos(rad(a)), PV[1] + (NL + 1) * Math.sin(rad(a)), PV[2]));
  const needle = mk("path", { class: "nf hi" }, g);
  for (const y of [-12, 4]) put(solid(g), prism(P, front, disc(22, y, 2.6), disc(22, y, 1.8), 26, 31));
  // the crank on the right side
  mk("path", { class: "sil", d: poly(circ(3.2, 16).map((q) => P(HUB[0] - 3.8, HUB[1] + q.u, HUB[2] + q.v))) }, g);
  const arm = mk("path", { class: "nf sil" }, g);
  const knob = mk("circle", { r: 2.1, class: "dot m" }, g);
  const H = P(...HUB), ey = P(HUB[0], HUB[1] + 1, HUB[2]), ez = P(HUB[0], HUB[1], HUB[2] + 1);
  const ay = [ey[0] - H[0], ey[1] - H[1]], az = [ez[0] - H[0], ez[1] - H[1]], det = ay[0] * az[1] - ay[1] * az[0];

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const e = [HUB[0], HUB[1] + ARM * Math.cos(a), HUB[2] + ARM * Math.sin(a)];
    arm.setAttribute("d", seg(P(HUB[0] - 3.8, HUB[1], HUB[2]), H) + seg(H, P(...e)) + seg(P(...e), P(e[0] + 7, e[1], e[2])));
    place(knob, P(e[0] + 7, e[1], e[2]));
    const f = Math.abs(wrap(a - DOWN)) / Math.PI, n = rad(205 + 10 + f * 110);
    needle.setAttribute("d", seg(P(...PV), P(PV[0] + NL * Math.cos(n), PV[1] + NL * Math.sin(n), PV[2])));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    const on = aim != null;
    sp.t = sp.t + wrap((on ? aim : REST) - sp.t);

    knob.setAttribute("class", "dot m");
    read.textContent = on ? Math.round((Math.abs(wrap(aim - DOWN)) / Math.PI) * 500) + " MΩ" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - H[0], dy = p[1] - H[1], r = Math.hypot(dx, dy);
      if (r > 160) return retarget(null);
      if (r < 3) return;
      retarget(Math.atan2((ay[0] * dy - ay[1] * dx) / det, (dx * az[1] - dy * az[0]) / det));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}


hairline({
  name: "insulationtester",
  means: "An insulation tester in its case: the crank turns to the pointer and the needle sweeps up the dial as it winds.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[197, 266], [164, 256], [197, 206], null],
  mount,
});
