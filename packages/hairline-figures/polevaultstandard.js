/**
 * Vault standards: two uprights on weighted feet, each with a sleeve that
 * slides on it, and the crossbar resting on the sleeves' pegs. The pointer's
 * height over the standards is where the bar should sit: both sleeves slide
 * to it on a spring and the read-out gives the bar height in metres. At rest
 * the bar sits midway, the sleeves bright. The slider is how quickly they
 * follow.
 *
 * The pattern: a continuous height read from the pointer's y (fanlight).
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GAP = 96, Z0 = 14, Z1 = 92, ZT = 100, REST = 46;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const metres = (z) => (2.5 + ((z - Z0) / (Z1 - Z0)) * 3.5).toFixed(1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-12, -12, 0], [GAP + 12, 12, 0], [0, 0, ZT + 2], [GAP, 0, ZT + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sleeves = [], bars = [];
  const upright = (x) => {
    const [fr, fi] = rings(x - 12, -12, x + 12, 12, 4, 1.4);
    put(solid(g), prism(P, front, fr, fi, 0, 4));
    put(solid(g), prism(P, front, disc(x, 0, 2.4), disc(x, 0, 1.2), 4, ZT));
    const s = solid(g);
    sleeves.push({ s, x });
  };
  upright(0);
  const bar = solid(g);
  upright(GAP);
  const [sr, si] = rings(-4, -4, 4, 4, 1.6, 0.8);
  const BR = rings(4, -1.6, GAP - 4, 1.6, 1.6, 0.5);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(h.x * 20) / 20;
    if (z === last) return;
    last = z;
    for (const { s, x } of sleeves) put(s, prism(P, front, sr.map((q) => ({ ...q, u: q.u + x })), si.map((q) => ({ ...q, u: q.u + x })), z - 5, z + 3));
    put(bar, prism(P, front, BR[0], BR[1], z, z + 3.2));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const T = P(GAP / 2, 0, Z1), K = P(GAP / 2, 0, Z0), L = P(-14, 0, 0)[0], R = P(GAP + 14, 0, 0)[0];
  let tgt = null;
  function retarget() {
    h.t = tgt ?? REST;
    for (const { s } of sleeves) s.sil.classList.toggle("hi", tgt === null);
    bar.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : metres(tgt) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = sx < L - 20 || sx > R + 20 || sy < T[1] - 50 || sy > K[1] + 40 ? null : Z0 + clamp((K[1] - sy) / (K[1] - T[1]), 0, 1) * (Z1 - Z0);
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "polevaultstandard",
  means: "Pole vault standards: the sleeves slide up the uprights to the pointer's height, carrying the crossbar, read out in metres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 124], [130, 188], [270, 112], null],
  mount,
});
