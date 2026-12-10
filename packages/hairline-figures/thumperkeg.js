/**
 * Thumper keg: a hooped oak keg with the vapour pipe from the still coming in
 * over its head, the outlet pipe leaving beside it, a bung that knocks on the
 * head and a sight glass up its front with bubbles in it. The pointer's
 * nearness is how hard vapour bubbles through: bubbles crowd the glass and
 * the bung rides up on a spring. At rest a few bubbles hang in the glass, the
 * bung bright. The slider is how hard it may run.
 *
 * The pattern: a continuous level (spring); the hit is on the ground plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const PROF = [[0, 15], [4, 16.8], [11, 18.2], [20, 18.8], [29, 18.2], [36, 16.8], [40, 15]];
const ZH = 40, NB = 6, REST = 0.25, GA = Math.PI / 4, GR = 21.2;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let peak = value;
  const C = Cam(45, 0.5, 3.25);
  fit(C, [[-30, -20, 0], [22, 22, 0], [22, -28, 0], [-22, 22, 0], [0, 0, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // pipes behind and over the head: outlet off to -y, vapour inlet off to -x
  const [orr, ori] = rings(4, -26, 9, -4, 2.2, 0.7);
  put(solid(g), prism(P, front, orr, ori, 49, 53.5));
  const [irr, iri] = rings(-28, -8.5, -4, -3.5, 2.2, 0.7);
  put(solid(g), prism(P, front, irr, iri, 55, 59.5));
  put(solid(g), prism(P, front, ...rings(-30, -10, -27, -2, 1, 0.4), 53.5, 61));
  put(solid(g), prism(P, front, ...rings(2.5, -28, 10.5, -25, 1, 0.4), 47.5, 55));

  // the keg: staves as a lathe, the head's chime as the crease, two hoops
  const keg = solid(g), pts = [];
  PROF.forEach(([z, r]) => pts.push(...ringAt(P, circ(r, 48), z)));
  const hoops = [[5, 17], [35, 17]].map(([z, r]) => open(ringAt(P, run(circ(r, 48), front), z))).join("");
  put(keg, { sil: poly(hull(pts)), crease: poly(ringAt(P, circ(13.6, 48), ZH)) });
  mk("path", { class: "nf lo", d: hoops }, keg.g);
  put(solid(g), prism(P, front, disc(-6.5, -6, 2.2), disc(-6.5, -6, 1.4), ZH, 59.5));
  put(solid(g), prism(P, front, disc(6.5, -6, 2.2), disc(6.5, -6, 1.4), ZH, 53.5));

  // the sight glass up the front, its two fittings, and the bubbles in it
  const gx = GR * Math.cos(GA), gy = GR * Math.sin(GA);
  put(solid(g), prism(P, front, disc(gx, gy, 2.4), disc(gx, gy, 1.7), 8, 34));
  put(solid(g), prism(P, front, disc(gx, gy, 3.4), null, 6, 9));
  put(solid(g), prism(P, front, disc(gx, gy, 3.4), null, 33, 36));
  const bubs = [];
  for (let k = 0; k < NB; k++) bubs.push(mk("circle", { r: 1.5, class: "dot m" }, g));
  const bung = solid(g);
  bung.sil.classList.add("hi");

  const t = spring(REST);
  let last = NaN;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const n = 1 + Math.round(t.x * (NB - 1)), gap = 5.2 - 1.6 * t.x;
    bubs.forEach((b, k) => { place(b, P(gx, gy, 11 + k * gap + (k % 2) * 0.8)); b.setAttribute("class", k < n ? "dot m" : "dot off"); });
    const z = ZH + t.x * 9;
    put(bung, prism(P, front, disc(0, 7, 3.4), disc(0, 7, 2.6), z, z + 3.2));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const kc = P(0, 0, 24);
  function set(v) {
    t.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round(v * 90) + "/min";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const d = Math.hypot(sx - kc[0], sy - kc[1]);
      set(d > 130 ? null : clamp(1.15 - d / 100, 0.1, 1) * peak);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { peak = v; }, destroy: bag.dispose };
}

hairline({
  name: "thumperkeg",
  means: "A thumper keg on a still: the nearer the pointer, the harder vapour bubbles through it and the bung knocks.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[194, 194], [130, 210], [194, 140], null],
  mount,
});
