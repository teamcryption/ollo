/**
 * Tensile tester: a two-column universal test frame, a heavy base, a fixed
 * top beam, and a crosshead riding the columns with a grip under it; a dogbone
 * specimen is held between that grip and one on the base. The pointer sets
 * the crosshead's height: it rises to the pointer on a spring, the specimen
 * stretches and thins, and past mid-travel it necks at the middle. At rest it
 * is just loaded, a few millimetres in, the specimen bright. The slider is how
 * hard it necks.
 *
 * The pattern: a continuous aim (spotlights' spring, on one height); the hit
 * reads the pointer's height against the frame's fixed foot, never the pose.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 24, ZB = 9, ZG = 23, GH = 14, HMIN = 58, HMAX = 86, ZT = 98, REST = 63, W0 = 3.4, WS = 5.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let neck = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-36, -15, 0], [36, 15, 0], [36, -15, 0], [-36, 15, 0], [-30, -8, ZT + 10], [30, 8, ZT + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base, the two columns, the fixed lower grip
  put(solid(g), prism(P, front, ...rings(-36, -15, 36, 15, 6, 1.6), 0, ZB));
  for (const x of [-CX, CX]) {
    const shift = (ring) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v }));
    put(solid(g), prism(P, front, shift(circ(3, 20)), shift(circ(2.2, 20)), ZB, ZT));
  }
  put(solid(g), prism(P, front, ...rings(-6, -5, 6, 5, 2, 0.8), ZB, ZG));
  // the moving parts, then the fixed top beam over them
  const spec = mk("path", { class: "hi" }, g);
  const grip = solid(g), head = solid(g);
  put(solid(g), prism(P, front, ...rings(-32, -8, 32, 8, 4, 1.2), ZT, ZT + 10));

  const h = spring(REST);
  let last = NaN;

  function width(z, top, s) {
    const L = top - ZG, L0 = HMIN - GH - ZG, e = Math.min(z - ZG, top - z);
    const shoulder = lerp(WS, W0, clamp(e / 5, 0, 1));
    const thin = Math.sqrt(L0 / L), mid = (z - (ZG + top) / 2) / (L * 0.16);
    return shoulder * thin * (1 - 0.55 * neck * s * s * Math.exp(-mid * mid));
  }
  function draw(H) {
    if (H === last) return;
    last = H;
    const top = H - GH, s = clamp((H - HMIN) / (HMAX - HMIN), 0, 1), L = [], R = [];
    for (let i = 0; i <= 24; i++) {
      const z = lerp(ZG, top, i / 24), w = width(z, top, s);
      R.push(P(w * 0.71, -w * 0.71, z)); L.unshift(P(-w * 0.71, w * 0.71, z));
    }
    spec.setAttribute("d", poly(R.concat(L)));
    put(grip, prism(P, front, ...rings(-6, -5, 6, 5, 2, 0.8), top, H));
    put(head, prism(P, front, ...rings(-32, -8, 32, 8, 4, 1.2), H, H + 8));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height over the frame's foot, from the rest geometry only
  const [fx, fy] = P(0, 0, 0), zs = fy - P(0, 0, 1)[1];
  function aim([sx, sy]) {
    const z = (fy - sy) / zs;
    if (Math.abs(sx - fx) > 80 || z < -8 || z > ZT + 16) return null;
    return clamp(z - 4, HMIN, HMAX);
  }
  function set(t) {
    h.t = t ?? REST;
    read.textContent = t == null ? "rest" : Math.round(t - HMIN + 1) + " mm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(aim(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { neck = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "tensile",
  means: "A tensile test frame: the crosshead rises to the pointer and the specimen between the grips stretches, then necks.",
  rules: [1, 3, 5, 8],
  range: [0, 0.7, 1],
  tour: [[200, 124], [200, 66], [200, 150], null],
  mount,
});
