/**
 * Patio heater: a rounded tank housing on a foot plate, a tall pole, a mesh
 * emitter and a wide reflector hood on top, with a control knob on the
 * housing's face. The pointer is the knob: as it moves across, the knob turns
 * on a spring and heat rays reach out from the emitter, longer the further
 * it turns. At rest it burns low, the knob bright. The
 * slider is the spring's stiffness.
 *
 * The pattern: a continuous value on a spring; the hit is the pointer's
 * screen x, a band that never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HOUSE = 44, POLE = 116, EM0 = 118, EM1 = 140, HOOD = 34, REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-HOOD, -HOOD, 150], [HOOD, HOOD, 150], [HOOD, -HOOD, 150], [-HOOD, HOOD, 150], [-20, -20, 0], [20, 20, 0], [0, 0, 155]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-20, -20, 20, 20, 6, 1.5, 0, 3);
  box(-16, -16, 16, 16, 5, 1.4, 3, HOUSE);
  mk("path", { class: "nf lo", d: seg(P(16, -10, 10), P(16, 10, 10)) + seg(P(-10, 16, 10), P(10, 16, 10)) }, g);
  // the knob on the +x face: a short boss, and its index line turns
  const knob = mk("path", { class: "sil" }, g), index = mk("path", { class: "nf" }, g);
  const KZ = 32, KR = 4;
  const kring = (x) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, KR * Math.cos(t), KZ + KR * Math.sin(t)); });
  knob.setAttribute("d", poly(hull(kring(16).concat(kring(19.5)))));
  put(solid(g), prism(P, front, circ(2.6, 20), null, HOUSE, EM0));
  const em = circ(7, 32);
  put(solid(g), prism(P, front, em, null, EM0, EM1));
  const fr = run(em, front);
  mk("path", { class: "nf lo", d: fr.filter((_, i) => i % 2 === 0).map((q) => seg(P(q.u, q.v, EM0 + 1.5), P(q.u, q.v, EM1 - 1.5))).join("") }, g);
  const rays = mk("path", { class: "nf" }, g), dirs = run(circ(1, 24), front).filter((_, i) => i % 2 === 1);
  // the hood: a wide shallow cone from the emitter's top out to its rim
  const foot = circ(8, 48), top = circ(HOOD, 64), inner = circ(HOOD - 1.6, 64);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, EM1 + 1).concat(ringAt(P, top, EM1 + 8)))), crease: open(ringAt(P, run(inner, front), EM1 + 8)) });
  put(solid(g), prism(P, front, circ(5, 24), circ(4, 24), EM1 + 8, EM1 + 12));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const p = sp.x;
    if (Math.abs(p - drawn) < 1e-4) return;
    drawn = p;
    const th = ((-130 + 260 * p) * Math.PI) / 180;
    index.setAttribute("d", seg(P(19.6, 0, KZ), P(19.6, -(KR - 0.8) * Math.sin(th), KZ + (KR - 0.8) * Math.cos(th))));
    const r1 = 10 + 22 * p;
    rays.setAttribute("d", p < 0.03 ? "" : [EM0 + 5, EM0 + 13].map((z, k) => dirs.map((q, i) => ((i + k) % 2 ? "" : seg(P(9 * q.u, 9 * q.v, z), P(r1 * q.u, r1 * q.v, z - 0.35 * (r1 - 9))))).join("")).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ?? REST;
    knob.classList.toggle("hi", true);
    read.textContent = p == null ? "rest" : `${(p * 13).toFixed(1)} kW`;
    B.wake();
  }

  const sx0 = P(0, 0, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - sx0;
      if (Math.abs(dx) > 150) return aim(null);
      aim(clamp((dx + 90) / 180, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "patioheater",
  means: "A patio heater: turning its knob with the pointer sends longer heat rays out from the emitter under the hood; the knob is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[270, 200], [130, 200], [230, 150], null],
  mount,
});
