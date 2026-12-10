/**
 * Sodar: a squat cabinet with a three-by-three array of horns on its top,
 * each a short flared mouth, and rings of sound rising above it, spreading
 * as they climb. The pointer's height over the array sets how high the
 * pulses reach; the rings spread out evenly up to it. At rest three low
 * pulses hang over the horns, the leading one bright. The slider is how
 * wide the pulses spread as they climb.
 *
 * The pattern: a stack of parts spaced up to the pointer's height (a spring).
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 46, ZT = 20, HZ = 27, HMAX = 100, REST = 52, NP = 4;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  let spread = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const R = (h, s) => 20 + (h - HZ) * s;
  const top = R(HMAX, 0.32);
  fit(C, [[-3, -3, 0], [W + 3, W + 3, 0], [W + 3, -3, 0], [-3, W + 3, 0], [W / 2 - top, W / 2 - top, HMAX], [W / 2 + top, W / 2 + top, HMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [a, i] = rings(0, 0, W, W, 6, 2);
  put(solid(g), prism(P, front, a, i, 0, ZT));
  // the horns, back to front: a flared mouth on a short throat
  const horns = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) horns.push([9 + c * 14, 9 + r * 14]);
  horns.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  for (const [x, y] of horns) {
    const s = solid(g);
    put(s, prism(P, front, disc(x, y, 3, 20), disc(x, y, 2, 20), ZT, HZ - 3));
    const mouth = solid(g);
    const foot = ringAt(P, disc(x, y, 3, 20), HZ - 3), lip = ringAt(P, disc(x, y, 6, 24), HZ);
    mouth.sil.setAttribute("d", poly(HL.hull(foot.concat(lip))));
    mouth.cr.setAttribute("d", poly(ringAt(P, disc(x, y, 4.6, 24), HZ)));
  }
  // the pulses, lowest first
  const pulses = [];
  for (let k = 0; k < NP; k++) pulses.push(mk("path", { class: k === NP - 1 ? "nf hi" : "nf lo" }, g));

  const h = spring(REST, { eps: 0.05 });
  let last = "";
  function draw(H) {
    const key = H.toFixed(2) + "|" + spread;
    if (key === last) return;
    last = key;
    pulses.forEach((p, k) => {
      const z = HZ + ((H - HZ) * (k + 1)) / NP;
      p.setAttribute("d", poly(ringAt(P, disc(W / 2, W / 2, R(z, spread), 48), z)));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height over the array's centre, read from fixed screen points
  const o = P(W / 2, W / 2, 0), k = o[1] - P(W / 2, W / 2, 1)[1];
  let tz = -1;
  function aim(z) {
    tz = z;
    h.t = z < 0 ? REST : z;
    read.textContent = z < 0 ? "rest" : Math.round((h.t - HZ) * 5) + " m";
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - o[0]) > 110) return aim(-1);
    const z = (o[1] - sy) / k;
    aim(z < ZT ? -1 : clamp(z, HZ + 16, HMAX));
  }
  aim(-1);
  bag.add(pointer(stage, { move, leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spread = v; B.wake(); last = ""; draw(h.x); }, destroy: bag.dispose };
}

hairline({
  name: "sodar",
  means: "A sodar: rings of sound climb from its horn array to the pointer's height, spreading as they rise.",
  rules: [1, 3, 5, 6],
  range: [0.08, 0.2, 0.32],
  tour: [[200, 165], [200, 120], [200, 81], null],
  mount,
});
