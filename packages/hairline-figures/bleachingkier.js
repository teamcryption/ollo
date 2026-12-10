/**
 * Bleaching kier: a squat pressure vessel on a plinth, its domed lid hung on
 * a hinge at the far rim. The pointer's height over the kier is how far the
 * lid swings open: it turns up on its hinge on a spring, bright, showing the
 * mouth. At rest it stands a little ajar. The slider is the widest it opens.
 *
 * The pattern: a continuous swing (spotlights' spring, on one angle); the hit
 * reads the pointer's screen height against the fixed vessel, never the lid.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, ZT = 64, MAX = 80, REST = 14, S2 = Math.SQRT1_2;
const U = [S2, -S2, 0], PV = [-R * S2, -R * S2, ZT + 1];

// the lid's world points, turned by th degrees about the hinge
function lid(th) {
  const c = Math.cos(rad(th)), s = Math.sin(rad(th));
  const turn = ([x, y, z]) => {
    const v = [x - PV[0], y - PV[1], z - PV[2]], d = U[0] * v[0] + U[1] * v[1];
    const w = [U[1] * v[2], -U[0] * v[2], U[0] * v[1] - U[1] * v[0]];
    return [0, 1, 2].map((j) => PV[j] + v[j] * c + w[j] * s + U[j] * d * (1 - c));
  };
  const ringW = (r, z) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return turn([r * Math.cos(t), r * Math.sin(t), z]); });
  const dome = [];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); dome.push(...ringW(Math.max(2, (R + 1) * Math.cos(t)), ZT + 3 + 13 * Math.sin(t))); }
  return { all: dome.concat(ringW(R + 2, ZT + 0.5), ringW(R + 2, ZT + 3)), rim: ringW(R + 2, ZT + 3) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let widest = value;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], ...lid(MAX).all, ...lid(0).all], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -36, 36, 36, 8, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  put(solid(g), prism(P, front, circ(R, 56), circ(R - 2, 56), 4, ZT));
  mk("path", { d: poly(circ(R - 5, 48).map((q) => P(q.u, q.v, ZT))), class: "nf lo" }, g);
  const [hr, hi] = rings(PV[0] - 4, PV[1] - 4, PV[0] + 4, PV[1] + 4, 2, 0.8);
  put(solid(g), prism(P, front, hr, hi, ZT - 6, ZT + 4));
  const cover = solid(g);
  cover.sil.classList.add("hi");

  const a = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(a.x * 10) / 10;
    if (v === last) return;
    last = v;
    const L = lid(v);
    put(cover, { sil: poly(hull(L.all.map((p) => P(...p)))), crease: poly(L.rim.map((p) => P(...p))) });
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  const s0 = P(0, 0, ZT)[1], s1 = P(0, 0, ZT + 60)[1], xs = [P(-36, 36, 0)[0], P(36, -36, 0)[0]];
  function set(t) {
    a.t = t === null ? REST : Math.max(REST * 0.5, t * MAX * widest);
    read.textContent = t === null ? "rest" : Math.round(a.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => (sx < xs[0] - 20 || sx > xs[1] + 20 ? set(null) : set(clamp((s0 - sy) / (s0 - s1), 0, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { widest = v; }, destroy: bag.dispose };
}

hairline({
  name: "bleachingkier",
  means: "A bleaching kier with a domed lid: the higher the pointer, the further the lid swings open on its hinge.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[200, 140], [200, 87], [200, 60], null],
  mount,
});
