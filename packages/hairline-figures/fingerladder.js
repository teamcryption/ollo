/**
 * Finger ladder: a tall board on a foot with a ladder of small rungs up its
 * face and a marker tab riding in front of them. The pointer's height over
 * the board is how far the fingers should climb: the marker slides up the
 * rungs on a spring, the rung it reaches is bright, and the read-out gives
 * the height. At rest the marker sits a few rungs up, bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous height read from the pointer's y (fanlight).
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, Z0 = 14, DZ = 8, ZT = 104, REST = 38;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-26, -18, 0], [26, 14, 0], [-20, -5, ZT], [20, 9, ZT], [26, -18, 0], [-26, 14, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: inner ? poly(inner.map((q) => P(...map(q.u, q.v, wf)))) : "" });
  }
  const wall = (u, v, w) => [u, w, v];
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-26, -18, 26, 14, 6, 1.8);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  slab(solid(g), wall, rrect(-20, 5, 20, ZT, 5, 5), rrect(-16, 9, 16, ZT - 4, 3, 4), -5, 0);
  const rungs = [];
  for (let k = 0; k < N; k++) {
    const z = Z0 + k * DZ, s = solid(g);
    slab(s, wall, rrect(-15, z - 1.2, 15, z + 1.2, 1, 4), null, 0, 4);
    rungs.push(s);
  }
  const tab = solid(g);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(h.x * 20) / 20;
    if (z === last) return;
    last = z;
    slab(tab, wall, rrect(-8, z + 1.4, 8, z + 7, 2, 4), rrect(-6, z + 3, 6, z + 5.4, 1, 4), 4, 8);
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const ZE = Z0 + (N - 1) * DZ, T = P(0, 4, ZE), K = P(0, 4, Z0), XL = P(-26, 14, 0)[0], XR = P(26, -18, 0)[0];
  let tgt = null;
  function retarget() {
    h.t = tgt ?? REST;
    const near = tgt === null ? -1 : Math.round((tgt - Z0) / DZ);
    rungs.forEach((s, k) => s.sil.classList.toggle("hi", k === near));
    tab.sil.classList.toggle("hi", tgt === null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt * 0.4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = sx < XL - 40 || sx > XR + 40 || sy < T[1] - 50 || sy > K[1] + 50 ? null : Z0 + clamp((K[1] - sy) / (K[1] - T[1]), 0, 1) * (ZE - Z0);
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fingerladder",
  means: "A finger ladder board: the marker slides up the rungs toward the pointer's height, the rung it reaches bright, read out in cm.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[183, 83], [190, 242], [190, 160], null],
  mount,
});
