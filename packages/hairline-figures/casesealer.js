/**
 * Case sealer: a conveyor bed on its stand with rollers across it, a carton
 * standing on the rollers, two posts and a crossbar, and the top head hanging
 * from the crossbar on two rods, its tape roll on the near face. The nearer
 * the pointer comes to the head, the lower it comes down onto the carton;
 * close in, the tape runs down the carton's end. At rest the head hangs high
 * over the carton, bright. The slider is the head's reach.
 *
 * The pattern: one continuous lift on a spring; the hit is the distance to the
 * head's rest pose.
 */
const {
  Cam, clamp, fit, open, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOPC = 38, HREST = 54, HMIN = TOPC + 0.5, HH = 12, PZ = 76;
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-42, -24, 0], [42, 24, 0], [42, -24, 0], [-42, 24, 0], [0, -24, PZ + 5], [0, 24, PZ + 5]], 200, 166);
  const P = proj(C), front = HL.facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), box(P, front, -3, -24, 3, -18, 0, PZ, 1.2, 0.7));
  put(solid(g), box(P, front, -34, -10, 34, 10, 0, 12, 2, 1));
  const bed = solid(g);
  const b = box(P, front, -42, -14, 42, 14, 12, 16, 2.5, 1.2);
  let rollers = "";
  for (let x = -36; x <= 36; x += 8) rollers += seg(P(x, -12, 16), P(x, 12, 16));
  put(bed, { sil: b.sil, crease: b.crease + rollers });
  const carton = solid(g), cb = box(P, front, -15, -11, 15, 11, 16, TOPC, 1, 0.8);
  put(carton, { sil: cb.sil, crease: cb.crease + seg(P(-15, 0, TOPC), P(15, 0, TOPC)) });
  const tape = mk("path", { class: "nf" }, g);
  const head = solid(g), rods = mk("path", { class: "nf" }, g);
  put(solid(g), box(P, front, -3, 18, 3, 24, 0, PZ, 1.2, 0.7));
  put(solid(g), box(P, front, -4, -25, 4, 25, PZ, PZ + 5, 1.6, 0.8));
  head.sil.classList.add("hi");

  const lift = spring(HREST);
  let drawn = NaN;
  function draw() {
    const h = lift.x;
    if (Math.abs(h - drawn) < 1e-3) return;
    drawn = h;
    const hb = box(P, front, -13, -15, 13, 15, h, h + HH, 2, 1);
    const roll = [], hub = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      roll.push(P(5 + 4.5 * Math.cos(a), 15.2, h + 6 + 4.5 * Math.sin(a)));
      hub.push(P(5 + 1.5 * Math.cos(a), 15.2, h + 6 + 1.5 * Math.sin(a)));
    }
    put(head, { sil: hb.sil, crease: hb.crease + open(roll) + open(hub) });
    rods.setAttribute("d", seg(P(0, -8, h + HH), P(0, -8, PZ)) + seg(P(0, 8, h + HH), P(0, 8, PZ)));
    const p = clamp((HMIN + 4 - h) / 4, 0, 1);
    tape.setAttribute("d", p > 0.02 ? seg(P(15, 0, TOPC), P(15, 0, TOPC - 16 * p)) + seg(P(10, 0, TOPC), P(15, 0, TOPC)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const anchor = P(0, 0, HREST + HH / 2);
  function aim(t) {
    lift.t = t == null ? HREST : clamp(HREST - (HREST - HMIN) * t * reach, HMIN, HREST);
    read.textContent = t == null ? "rest" : Math.round(lift.t - TOPC) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - anchor[0], p[1] - anchor[1]);
      aim(d > 150 ? null : clamp(1 - (d - 20) / 110, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "casesealer",
  means: "A case sealer: the top head lowers onto the carton as the pointer nears, and close in the tape runs down its end.",
  rules: [1, 3, 5],
  range: [0.6, 1, 1],
  tour: [[262, 168], [228, 140], [200, 110], null],
  mount,
});
