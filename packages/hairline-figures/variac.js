/**
 * Variac: an open-frame variable transformer on its base plate: the toroidal
 * coil with its turns across the top, the carbon brush on an arm, and the big
 * knob on the shaft. The pointer's angle round the shaft turns the knob, and
 * the brush sweeps the coil after it, stopping at the ends of travel. At rest
 * it sits a little under half way, the brush bright. The slider is how
 * quickly the knob follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim on one angle; the hit is on the knob's top
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RO = 38, RI = 19, ZC = 24, ZK = 42, A0 = -150, A1 = 150, REST = -30;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-48, -48, 0], [48, 48, 0], [48, -48, 0], [-48, 48, 0], [0, 0, ZK + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-48, -48, 48, 48, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, circ(RO, 64), circ(RO - 1.6, 64), 4, ZC));
  mk("path", { class: "nf lo", d: poly(circ(RI, 48).map((q) => P(q.u, q.v, ZC))) }, g);
  const turns = [];
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; turns.push(seg(P((RI + 2) * Math.cos(a), (RI + 2) * Math.sin(a), ZC), P((RO - 3) * Math.cos(a), (RO - 3) * Math.sin(a), ZC))); }
  mk("path", { class: "nf lo", d: turns.join("") }, g);
  const arm = solid(g), brush = solid(g);
  brush.sil.classList.add("hi");
  put(solid(g), prism(P, front, circ(4, 20), null, ZC, ZK - 8));
  const knob = solid(g), index = mk("path", { class: "nf" }, g);
  const ARM = rrect(-3, -3, 31, 3, 2.5, 4), ARMI = rrect(-1.8, -1.8, 29.8, 1.8, 1.3, 4);
  const BR = rrect(24, -4, 34, 4, 1.5, 4), BRI = rrect(25.2, -2.8, 32.8, 2.8, 0.8, 4);

  const sp = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = sp.x;
    put(arm, prism(P, front, turn(ARM, a), turn(ARMI, a), ZC + 5, ZC + 7.5));
    put(brush, prism(P, front, turn(BR, a), turn(BRI, a), ZC, ZC + 7));
    put(knob, prism(P, front, turn(circ(17, 48), a), turn(circ(15.4, 48), a), ZK - 8, ZK));
    index.setAttribute("d", seg(P(5 * Math.cos(a), 5 * Math.sin(a), ZK), P(14 * Math.cos(a), 14 * Math.sin(a), ZK)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let deg = REST, over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZK);
      over = Math.hypot(x, y) < 72;
      if (over) deg = clamp(Math.atan2(y, x) * 180 / Math.PI, A0, A1);
    }
    sp.t = rad(deg);
    read.textContent = over ? Math.round(((deg - A0) / (A1 - A0)) * 260) + "V" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "variac",
  means: "A variable transformer: the pointer's angle turns the big knob, and the carbon brush sweeps round the coil after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[243, 121], [157, 121], [200, 72], null],
  mount,
});
