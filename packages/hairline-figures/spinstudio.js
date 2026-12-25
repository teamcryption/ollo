/**
 * Spin studio: six exercise bikes on two raked tiers, a leader's bike facing
 * them from a round podium, and a big screen on the side wall with one bar for
 * each rider. The bikes near the pointer wind up: wheel and crank turn, the
 * bike rocks over, and its bar climbs the screen. At rest the class is coasting
 * unevenly, one wheel bright. The slider is how hard the class may ride.
 *
 * The pattern: a falloff over a field (terrain), one spring per bike; the pick
 * is by each bike's resting middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Builders for boxes, drums, rods and marks on a plane, all from world points. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (p, cls, d = "") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.7) : null, z0, z1));
    return s;
  };
  const rodD = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 14).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const faceD = (pts, r = 1.2) => poly(fillet(pts.map((a) => P(...a)), pts.map(() => r * S), 4));
  const lineD = (...pts) => open(pts.map((a) => P(...a)));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => faceD([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => faceD([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const top = (z, x0, y0, x1, y1, r = 0.8) => faceD([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  return { C, P, front, g, path, box, drum, rodD, faceD, lineD, fy, fx, top };
}
/** A slab and two back walls standing on it as one L. */
function room(K, W, D, H, T = 4) {
  const { P, g, box, faceD, lineD } = K, b = 0.9;
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: faceD([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 1.2),
    crease: lineD([W - b, -b, H], [-b, -b, H], [-b, D - b, H]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}
const W = 122, D = 124, H = 70, FAV = 4, REST = [0.06, 0.24, 0.1, 0.14, 0.4, 0.05];
const TIER = [[17, 15], [52, 7.5]], COLS = [27, 63, 99];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.68;
  const K = kit(svg, S, [[-4, -4, H], [W, -4, 0], [-4, D, 0], [W, D, -4], [W, -4, 46]]);
  const { P, g, path, box, drum, rodD, faceD, lineD, fx } = K;
  let reach = value;
  room(K, W, D, H);

  // the screen on the side wall: a frame and six bars
  path(g, "sil", fx(0, 42, 24, 116, 63, 2)); path(g, "nf lo", fx(0, 44.5, 26.5, 113.5, 60.5, 1.2));
  const bars = REST.map(() => path(g, ""));
  // the two tiers, high one against the wall, each with a strip light along its edge
  box(g, 0, 0, W, 35, 0, 15, 2); path(g, "nf lo", lineD([3, 35, 11.5], [W - 3, 35, 11.5]));

  /** A bike facing dir along y; its frame leans by t as it winds up. */
  function bike(p, x, y, z, dir) {
    const G = mk("g", {}, p), Y = (v) => y + dir * v;
    box(G, x - 5, Math.min(Y(-13), Y(-10)), x + 5, Math.max(Y(-13), Y(-10)), z, z + 1.8, 0.8, 0.5);
    const frontFoot = () => box(G, x - 5, Math.min(Y(10), Y(13)), x + 5, Math.max(Y(10), Y(13)), z, z + 1.8, 0.8, 0.5);
    const parts = ["bar2", "stem", "wheel", "rim", "spokes", "frame", "post", "saddle", "crank", "bar"].map((n) => [n, path(G, /rim|spokes/.test(n) ? "nf" : "sil")]);
    const E = Object.fromEntries(parts);
    E.rim.classList.add("lo");
    frontFoot();
    let last = NaN;
    const draw = (t) => {
      if (Math.abs(t - last) < 1e-3) return;
      last = t;
      const a = t * 9, lean = t * 0.52;
      const at = (v, h, o = 0) => [x + o * Math.cos(lean) + h * Math.sin(lean), Y(v), z + 1.2 + h * Math.cos(lean) - o * Math.sin(lean)];
      const ring = (r, o) => Array.from({ length: 36 }, (_, i) => P(...at(7 + r * Math.cos(i * Math.PI / 18), 9 + r * Math.sin(i * Math.PI / 18), o)));
      const set = (n, d) => E[n].setAttribute("d", d);
      set("wheel", poly(hull(ring(7.8, -1).concat(ring(7.8, 1.4))))); set("rim", poly(ring(6.4, 1.4)));
      set("spokes", [0, 1, 2, 3, 4].map((i) => { const b = a + i * Math.PI * 0.4; return lineD(at(7, 9, 1.4), at(7 + 6.4 * Math.cos(b), 9 + 6.4 * Math.sin(b), 1.4)); }).join(""));
      set("frame", rodD([at(-11, 2), at(4, 18)], 1.1)); set("post", rodD([at(-5, 8), at(-9, 22)], 0.9));
      set("stem", rodD([at(4, 17), at(8, 26)], 0.9)); set("saddle", rodD([at(-12, 23, -1.6), at(-12, 23, 1.6), at(-5, 23)], 1.3));
      set("bar", rodD([at(8, 26.5, -5), at(8, 26.5, 5)], 1)); set("bar2", rodD([at(12, 27.5, -5), at(8, 26.5, -5)], 1));
      const c = [4 * Math.cos(a), 4 * Math.sin(a)];
      set("crank", rodD([at(-4, 8, 2.4), at(-4 + c[0], 8 + c[1], 2.4)], 0.8));
    };
    return { E, draw };
  }
  const bikes = [];
  TIER.forEach(([y, z], r) => {
    if (r) { box(g, 0, 35, W, 70, 0, 7.5, 2); path(g, "nf lo", lineD([3, 70, 4], [W - 3, 70, 4])); }
    COLS.forEach((x) => { const k = bikes.length; bikes.push({ k, at: P(x, y, z + 13), ...bike(g, x, y, z, 1), sp: spring(REST[k]), last: NaN }); });
  });
  // the leader on a round podium, riding toward the class
  drum(g, 60, 100, 20, 0, 4);
  bike(g, 60, 100, 4, -1).draw(0.04);

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bikes) {
      if (stepS(b.sp, dt)) m = true;
      if (Math.abs(b.sp.x - b.last) < 1e-3) continue;
      b.last = b.sp.x; b.draw(b.sp.x);
      const y = 110 - b.k * 11, h = 29 + 29 * clamp(b.sp.x, 0, 1);
      bars[b.k].setAttribute("d", fx(0, y - 7, 28.5, y, h + 1, 0.8));
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity;
    for (const b of bikes) {
      if (!over) { b.sp.t = REST[b.k]; continue; }
      const d = Math.hypot(b.at[0] - over[0], (b.at[1] - over[1]) * 1.3);
      if (d < bd) { bd = d; near = b.k; }
      b.sp.t = clamp(reach * Math.max(0.06, Math.exp(-((d / 96) ** 2))), 0, 1);
    }
    for (const b of bikes) for (const n of ["wheel", "spokes"]) b.E[n].classList.toggle("hi", b.k === near);
    read.textContent = over ? Math.round(40 + 80 * bikes[near].sp.t) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "spinstudio",
  means: "Six spin bikes on raked tiers: those near the pointer wind up and rock, and their bars climb the screen.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.95, 1],
  tour: [[213, 127], [214, 181], [257, 202], null],
  mount,
});
