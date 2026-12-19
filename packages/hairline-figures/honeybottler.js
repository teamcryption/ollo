/**
 * Honey bottling tank: a round tank on three legs with a lid and knob, a
 * honey gate on its front with a spout and a lever, and a jar standing under
 * the spout. The pointer is how full the jar should be, by its height on the
 * jar: the lever lifts, a thread of honey runs, and the level rises to it on
 * a spring. At rest the jar is a quarter full and the lever is bright. The
 * slider is how quickly it fills.
 *
 * The pattern: a continuous level (terrain's spring); the hit is the
 * pointer's height against the jar's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RT = 26, Z0 = 32, Z1 = 78, GZ = 38, JR = 9, JH = 20, REST = 0.25;
const off = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const JX = 35;
  fit(C, [[-RT, -RT, 0], [RT, -RT, Z1], [-RT, RT, Z1], [JX + JR, 0, 0], [JX, JR, 0], [0, 0, Z1 + 8], [JX, 0, GZ + 18]], 200, 162);
  const P = proj(C), front = facing(C), pp = (a) => a.map((q) => P(...q));
  const g = mk("g", {}, svg);
  /** A ring round a horizontal axis (ax, ay) through c. */
  const ringH = (c, ax, ay, r, n) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = r * Math.cos(t);
    return [c[0] - ay * k, c[1] + ax * k, c[2] + r * Math.sin(t)];
  });

  // three legs, far first, then the tank, its lid and knob
  for (const a of [180, 300, 60]) {
    const x = 20 * Math.cos(rad(a)), y = 20 * Math.sin(rad(a));
    put(solid(g), prism(P, front, off(circ(2.2, 16), x, y), null, 0, Z0 + 1));
  }
  const tank = solid(g);
  put(tank, prism(P, front, circ(RT, 64), circ(RT - 1.6, 64), Z0, Z1));
  mk("path", { class: "nf lo", d: open(run(circ(RT, 64), front).map((q) => P(q.u, q.v, Z0 + 10))) }, tank.g);
  put(solid(g), prism(P, front, circ(RT + 2, 64), circ(RT, 64), Z1, Z1 + 3));
  put(solid(g), prism(P, front, circ(4, 24), circ(2.6, 24), Z1 + 3, Z1 + 7));
  // the gate: a short barrel out of the tank, a spout down from its end
  const gate = solid(g);
  gate.sil.setAttribute("d", poly(hull(pp(ringH([22, 0, GZ], 1, 0, 4.5, 24)).concat(pp(ringH([JX, 0, GZ], 1, 0, 4.5, 24))))));
  gate.cr.setAttribute("d", poly(pp(ringH([JX, 0, GZ], 1, 0, 3, 20))));
  put(solid(g), prism(P, front, off(circ(3, 20), JX, 0), off(circ(1.8, 20), JX, 0), GZ - 9, GZ - 3));
  const lever = solid(g);
  // the jar under the spout, its neck, the honey level and the running thread
  const jar = solid(g);
  put(jar, prism(P, front, off(circ(JR, 40), JX, 0), off(circ(JR - 1.2, 40), JX, 0), 0, JH));
  put(solid(g), prism(P, front, off(circ(JR - 2, 40), JX, 0), off(circ(JR - 3, 40), JX, 0), JH, JH + 3));
  const level = mk("path", { class: "nf lo" }, g), stream = mk("path", { class: "nf" }, g);

  const fl = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), lv = spring(12, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastF = NaN, lastL = NaN;
  function draw() {
    if (lv.x !== lastL) {
      lastL = lv.x;
      // the lever: a rounded bar hinged on the gate's end, swinging up over the tank
      const a = rad(lv.x), h = [JX + 2, 0, GZ + 5], e = [h[0] - 13 * Math.cos(a), 0, h[2] + 13 * Math.sin(a)];
      lever.sil.setAttribute("d", poly(hull(pp(ringH(h, 0, 1, 2.2, 14).concat(ringH(e, 0, 1, 2.6, 14))))));
      stream.setAttribute("d", lv.x > 40 ? open([P(JX, 0, GZ - 9), P(JX, 0, 1 + fl.x * (JH - 2))]) : "");
    }
    if (fl.x !== lastF) {
      lastF = fl.x;
      const z = 1 + fl.x * (JH - 2);
      level.setAttribute("d", open(run(circ(JR - 0.6, 40), front).map((q) => P(q.u + JX, q.v, z))));
      stream.setAttribute("d", lv.x > 40 ? open([P(JX, 0, GZ - 9), P(JX, 0, z)]) : "");
    }
  }

  const B = register(stage, (dt) => { const a = stepS(fl, dt), b = stepS(lv, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const on = over != null;
    fl.t = on ? over : REST;
    lv.t = on ? 70 : 12;
    lever.sil.classList.toggle("hi", !on);
    level.classList.toggle("hi", on); level.classList.toggle("lo", !on);
    stream.classList.toggle("hi", on);
    read.textContent = on ? Math.round(over * 450) + " g" : "rest";
    B.wake();
  }
  // the hit: the pointer's height against the jar at rest; near the jar only
  const [jx, jy0] = P(JX + JR, 0, 0), jy1 = P(JX + JR, 0, JH)[1];
  function aim([sx, sy]) {
    if (Math.abs(sx - jx) > 70 || sy < jy1 - 60 || sy > jy0 + 30) return null;
    return clamp((jy0 - sy) / (jy0 - jy1), 0.05, 1);
  }
  bag.add(pointer(stage, { move: (p) => { over = aim(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { fl.k = lv.k = 100 * v; fl.c = lv.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "honeybottler",
  means: "A honey bottling tank: the gate lever lifts and the jar below fills to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[278, 262], [278, 242], [278, 214], null],
  mount,
});
