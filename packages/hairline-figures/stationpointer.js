/**
 * Station pointer: the navigator's three-arm protractor lying on the chart, a
 * graduated disc with a fixed centre arm and two arms pivoting on its hub.
 * The pointer is the bearing being taken: the two outer arms open, each on its
 * own spring, to the pointer's angle off the centre arm. At rest they stand a
 * little apart, the centre arm bright. The slider is the spring.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the chart's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const A0 = Math.PI * 0.6, L = 78, REST = [0.42, 0.62];
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const ext = [];
  for (let k = 0; k <= 12; k++) { const a = A0 - 1.45 + (k / 12) * 2.9, b = (k / 12) * Math.PI * 2; ext.push([(L + 4) * Math.cos(a), (L + 4) * Math.sin(a), 0], [18 * Math.cos(b), 18 * Math.sin(b), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ar, ai] = rings(-3, -3.2, L, 3.2, 3, 0.9);
  const fixed = solid(g);
  put(fixed, prism(P, front, turn(ar, A0), turn(ai, A0), 0, 1.4));
  put(solid(g), prism(P, front, circ(17, 64), circ(15.6, 64), 0, 2.4));
  for (let k = 0; k < 18; k++) place(flatDot(g, C, 0.45, k % 3 ? "dot off" : "dot m"), (() => { const a = A0 + Math.PI + (k - 8.5) * 0.17; return P(13.5 * Math.cos(a), 13.5 * Math.sin(a), 2.4); })());
  const arms = [solid(g), solid(g)];
  put(solid(g), prism(P, front, circ(4, 24), circ(3.2, 24), 4.8, 6.4));
  const sps = REST.map((r) => spring(r, { k: 100 * value, c: 18 * Math.sqrt(value) }));
  const drawn = [NaN, NaN];
  function draw(i) {
    const t = sps[i].x;
    if (Math.abs(t - drawn[i]) < 1e-4) return;
    drawn[i] = t;
    const a = A0 + (i ? -t : t), z = 2.4 + i * 1.2;
    put(arms[i], prism(P, front, turn(ar, a), turn(ai, a), z, z + 1.2));
  }
  const B = register(stage, (dt) => {
    let m = false;
    sps.forEach((sp, i) => { if (stepS(sp, dt)) m = true; draw(i); });
    return m;
  });
  bag.add(B.unregister);

  function set(t) {
    sps.forEach((sp, i) => { sp.t = t === null ? REST[i] : t; });
    fixed.sil.classList.toggle("hi", t === null);
    for (const a of arms) a.sil.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(t * 180 / Math.PI) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 18 || r > L + 30) return set(null);
      let d = Math.atan2(y, x) - A0;
      d = Math.abs(d - Math.PI * 2 * Math.round(d / (Math.PI * 2)));
      set(clamp(d, 0.2, 1.4));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { for (const sp of sps) { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "stationpointer",
  means: "A station pointer on the chart: its two outer arms open off the fixed centre arm to the pointer's bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[273, 233], [110, 170], [230, 270], null],
  mount,
});
