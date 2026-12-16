/**
 * Modular synth: a small rack case of four modules, knobs over jacks on its
 * front panel, one patch cable slung between two jacks. Over the case the
 * cable lifts out of its far jack and the big filter knob turns up to where
 * the pointer is along the case. At rest the cable sags, bright. The slider
 * is how far the cable lifts.
 *
 * The pattern: a continuous dial (spring) and one lift (tween); the hit is
 * the case's rest box on screen, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, D = 24, H = 40;
const KN = [[9, 30, 2.6, 0.7], [24, 28, 4.6, 0], [40, 31, 2.6, -0.9], [55, 29, 3.2, 1.5]];
const JK = [[9, 12], [24, 10], [40, 12], [55, 10]];
const DIV = [17, 32, 47], A0 = -2.4, A1 = 2.4, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.1);
  const E0 = [JK[3][0], D, JK[3][1]], E1 = [51, D + 12, 27];
  const at = (t) => [0, 1, 2].map((j) => lerp(E0[j], E1[j], t));
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D + 10, 0], [W, D, 0], [0, 0, H], [W, 0, H], at(1.4)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [r, i] = rings(0, 0, W, D, 4, 1.6);
  const box = solid(g);
  put(box, prism(P, front, r, i, 0, H));
  const F = (x, z, dy = 0) => P(x, D + dy, z);
  const ring = (x, z, rr, dy, n = 20) => {
    const o = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o.push(F(x + rr * Math.cos(a), z + rr * Math.sin(a), dy)); }
    return o;
  };
  let lines = "";
  for (const x of DIV) lines += seg(F(x, 3), F(x, H - 3));
  lines += seg(F(3, 5), F(W - 3, 5)) + seg(F(3, H - 5), F(W - 3, H - 5));
  for (const [x, z] of JK) lines += poly(ring(x, z, 1.7, 0, 12));
  mk("path", { class: "nf lo", d: lines }, box.g);
  const knobs = KN.map(([x, z, rr, a]) => {
    const s = mk("path", { class: "sil", d: poly(hull(ring(x, z, rr, 0).concat(ring(x, z, rr, 2.4)))) }, g);
    const tick = mk("path", { class: "nf lo" }, g);
    const kn = { x, z, rr, s, tick, last: NaN };
    turn(kn, a);
    return kn;
  });
  function turn(kn, a) {
    if (a === kn.last) return;
    kn.last = a;
    const q = kn.rr * 0.8;
    kn.tick.setAttribute("d", poly(ring(kn.x, kn.z, kn.rr, 2.4)) + seg(F(kn.x, kn.z, 2.4), F(kn.x + q * Math.sin(a), kn.z + q * Math.cos(a), 2.4)));
  }
  const cable = mk("path", { class: "nf sil" }, g);
  let lastL = NaN;
  function drawCable(t) {
    if (t === lastL) return;
    lastL = t;
    const a = [JK[0][0], D + 3, JK[0][1]], e = at(t), es = [e[0], e[1] + 3, e[2]];
    const c = [(a[0] + e[0]) / 2, D + 10 + 2 * t, lerp(-6, 34, clamp(t, 0, 1))];
    const pts = [P(JK[0][0], D, JK[0][1])];
    for (let k = 0; k <= 16; k++) {
      const s = k / 16, u = 1 - s;
      pts.push(P(...[0, 1, 2].map((j) => u * u * a[j] + 2 * u * s * c[j] + s * s * es[j])));
    }
    pts.push(P(...e));
    cable.setAttribute("d", open(pts));
  }
  drawCable(0);

  const lift = tween(0), sp = spring(REST);
  const B = register(stage, (dt, now) => {
    const m = stepS(sp, dt);
    turn(knobs[1], lerp(A0, A1, sp.x));
    drawCable(tval(lift, now));
    return m || !tdone(lift, now);
  });
  bag.add(B.unregister);

  // the hit: the case's rest box on screen
  const cs = [];
  for (const x of [0, W]) for (const y of [0, D]) for (const z of [0, H]) cs.push(P(x, y, z));
  const X0 = Math.min(...cs.map((p) => p[0])), X1 = Math.max(...cs.map((p) => p[0]));
  const Y0 = Math.min(...cs.map((p) => p[1])), Y1 = Math.max(...cs.map((p) => p[1]));
  let act = null;
  function setActive(t) {
    if (t === act) return;
    act = t;
    const now = performance.now();
    tset(lift, t === null ? 0 : reach, now, 0);
    sp.t = t === null ? REST : t;
    cable.classList.toggle("hi", t === null);
    knobs[1].s.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(20 * Math.pow(1000, t)) + "Hz";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = sx > X0 - 6 && sx < X1 + 6 && sy > Y0 - 6 && sy < Y1 + 6;
      setActive(inside ? Math.round(clamp((sx - X0) / (X1 - X0), 0, 1) * 40) / 40 : null);
    },
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (act !== null) { tset(lift, v, performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "modularsynth",
  means: "A small modular synth case: over it the patch cable lifts from its jack and the filter knob turns up with the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[130, 150], [202, 158], [250, 200], null],
  mount,
});
