/**
 * Drechsel bottle: a gas-washing bottle, a glass cylinder with a shoulder and
 * a ground neck, a head with two side arms, the inlet's dip tube running down
 * through the liquid, and a column of bubbles rising from its foot to the
 * surface. The nearer the pointer, the faster the gas flows: the column
 * fills with more bubbles, larger toward the top, on a spring. At rest a few
 * bubbles rise, bright. The slider is the most the flow may reach.
 *
 * The pattern: a continuous falloff with distance (terrain's, on one rate);
 * the hit is the pointer's distance to the bottle's resting middle.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 17, ZB = 44, ZN = 53, ZH = 60, ZT = 67, ZL = 35, ZF = 5, REST = 0.18;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, ZT + 2], [26, 0, ZH + 5], [0, 26, ZH + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the glass: body and shoulder as one see-through hull, so the inside shows
  const glass = solid(g);
  glass.sil.classList.add("nf");
  glass.sil.setAttribute("d", poly(hull(ringAt(P, disc(R), 0).concat(ringAt(P, disc(R), ZB), ringAt(P, disc(7), ZN)))));
  // inside: the liquid's surface, the dip tube and its frit
  const tube = seg(P(-1.3, 1.3, ZF), P(-1.3, 1.3, ZN)) + seg(P(1.3, -1.3, ZF), P(1.3, -1.3, ZN));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(R - 1.2), ZL)) + tube + poly(hull(ringAt(P, disc(3, 16), ZF - 2).concat(ringAt(P, disc(3, 16), ZF)))) }, glass.g);
  const bub = mk("path", { class: "nf hi" }, g);

  // the head: neck, stopper, and its two side arms, far arm first
  put(solid(g), prism(P, front, disc(7), disc(5.8), ZN, ZH));
  const arm = (dx, dy) => {
    const pts = [];
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2, c = 2.3 * Math.cos(t), z = ZH + 3 + 2.3 * Math.sin(t);
      pts.push(P(dx * 9 + dy * c, dy * 9 + dx * c, z), P(dx * 26 + dy * c, dy * 26 + dx * c, z));
    }
    return poly(hull(pts));
  };
  const head = solid(g);
  put(head, prism(P, front, disc(9.5), disc(8), ZH, ZT));
  mk("path", { class: "sil", d: arm(1, 0) }, g);
  mk("path", { class: "sil", d: arm(0, 1) }, g);

  const rate = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(rate.x * 200) / 200;
    if (v === last) return;
    last = v;
    const gap = 16 - 12.5 * v;
    let d = "";
    for (let z = ZF + 3, k = 0; z < ZL - 1.5; z += gap, k++) {
      const s = 1.1 + ((z - ZF) / (ZL - ZF)) * (1.4 + 1.8 * v), w = (k % 2 ? 1 : -1) * (0.6 + 2 * v) * ((z - ZF) / (ZL - ZF));
      d += poly(circ(s, 14).map((q) => P(w + q.u * 0.7, -w - q.u * 0.7, z + q.v)));
    }
    bub.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(rate, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, ZL / 2 + 10);
  function near(p) {
    const dd = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
    if (dd > 190) return leave();
    const v = clamp(1 - dd / 170, 0.1, 1) * max;
    rate.t = Math.max(v, 0.08);
    read.textContent = Math.round(rate.t * 150) + " ml/min";
    B.wake();
  }
  function leave() { rate.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move: near, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "drechselbottle",
  means: "A Drechsel gas-washing bottle: bubbles stream up through the liquid faster and fuller as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.9, 1],
  tour: [[200, 180], [115, 238], [300, 120], null],
  mount,
});
