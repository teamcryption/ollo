/**
 * Campfire tripod: three poles lashed over a ring of stones with two logs,
 * and a pot hanging from the apex on its chain. The pointer's height sets
 * where the pot should hang: it rises and lowers on its chain, on a spring.
 * At rest the pot hangs halfway, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (a spring on a height); the hit reads the
 * pointer against the still camera, never against the moving pot.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const APEX = 118, FOOT = 50, ZLO = 14, ZHI = 64, REST = 38, PR = 13, PH = 15;
const LEGS = [225, 345, 105].map((a) => [FOOT * Math.cos((a * Math.PI) / 180), FOOT * Math.sin((a * Math.PI) / 180)]);
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [...LEGS.map(([x, y]) => [x, y, 0]), [0, 0, APEX + 12], [-28, -28, 0], [28, 28, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(27, 48), circ(24, 48), 0, 5));
  for (const [x0, y0, x1, y1] of [[-4, -17, 4, 17], [-17, -4, 17, 4]]) {
    const [r, i] = rings(x0, y0, x1, y1, 3.5, 1); put(solid(g), prism(P, front, r, i, 3, 9));
  }
  const pole = ([x, y]) => {
    const d = mk("path", { class: "sil" }, g);
    d.setAttribute("d", poly(hull(ringAt(P, disc(x, y, 2.4), 0).concat(ringAt(P, disc(-x * 0.18, -y * 0.18, 1.6), APEX + 12)))));
  };
  pole(LEGS[0]);
  const chain = mk("path", { class: "nf" }, g), bail = mk("path", { class: "nf" }, g);
  const pot = solid(g);
  pot.sil.classList.add("hi");
  pole(LEGS[1]); pole(LEGS[2]);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(0, 0, 3, 12), APEX)) }, g);

  const z = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const zb = Math.round(z.x * 20) / 20;
    if (zb === last) return;
    last = zb;
    put(pot, prism(P, front, circ(PR, 36), circ(PR - 1.6, 36), zb, zb + PH));
    const top = zb + PH, arc = [];
    for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; arc.push(P(PR * Math.cos(t) * 0.72, -PR * Math.cos(t) * 0.72, top + 9 * Math.sin(t))); }
    bail.setAttribute("d", "M" + arc.map((p) => p.join(",")).join("L"));
    chain.setAttribute("d", seg(P(0, 0, APEX), P(0, 0, top + 9)));
  }
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(0, 0, 0), kz = o[1] - P(0, 0, 1)[1];
  function aim(p) {
    if (!p || Math.abs(p[0] - o[0]) > 110 || p[1] > o[1] + 40) { z.t = REST; read.textContent = "rest"; }
    else { z.t = clamp((o[1] - p[1]) / kz - PH / 2, ZLO, ZHI); read.textContent = Math.round(z.t - 9) + " cm"; }
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { z.k = 100 * v; z.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "campfiretripod",
  means: "A pot hung from a tripod over a fire: it rises and lowers on its chain toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 90], [200, 200], [200, 140], null],
  mount,
});
