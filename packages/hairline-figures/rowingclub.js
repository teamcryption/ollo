/**
 * Rowing club: a gabled boathouse with crossed oars on its front, two tiers of
 * slim racing shells in the racks, and a slipway running down into the water.
 * The shell under the pointer runs out of its bay, down the slip and afloat,
 * and its neighbours follow part of the way. At rest one shell is half out,
 * bright. The slider is how far the neighbours are drawn along.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bay whose
 * line across the slipway is nearest the pointer on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, unproj,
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
const W = 84, D = 60, EAVE = 37, RIDGE = 62, LEN = 56, BAY = [13.5, 32.5, 51.5, 70.5], FAV = 1, REST = [3, 30, 1, 6], OUT = [68, 78, 74, 64];
const SLIP = 98, SHORE = 72, Y1 = 142;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.72;
  const K = kit(svg, S, [[-8, 10, 0], [-8, Y1, -8], [W + 14, Y1, -12], [W + 14, -4, -8], [W / 2, 0, RIDGE], [-4, -4, EAVE]]);
  const { P, g, path, box, rodD, faceD, lineD, fx } = K;
  let pull = value;

  // the water, the bank with its curved ends, and the slipway going down into the water
  box(g, -8, -4, W + 14, Y1, -13, -7, 7, 1.4);
  for (const [x, y, n] of [[-2, 112, 12], [2, 130, 18], [60, 135, 20], [88, 104, 8], [86, 120, 9]]) {
    path(g, "nf lo", open(Array.from({ length: 13 }, (_, i) => P(x + n * i / 12, y + 1.3 * Math.sin(i * Math.PI / 3), -7))));
  }
  box(g, -8, -4, W + 14, SHORE, -7, 0, 4, 1.2);
  path(g, "sil", faceD([[4, SHORE - 8, 0], [W - 4, SHORE - 8, 0], [W - 4, SLIP, -7], [4, SLIP, -7]], 0.8));
  for (const x of [23, 42, 61]) path(g, "nf lo", lineD([x, SHORE - 7, -0.4], [x, SLIP - 1, -6.8]));
  // inside the house: the back wall, the far side wall, its racks
  path(g, "", faceD([[4, 2, 0], [W, 2, 0], [W, 2, EAVE], [4, 2, EAVE]]));
  path(g, "", faceD([[4, 2, 0], [4, D, 0], [4, D, EAVE], [4, 2, EAVE]], 0.5));
  box(g, 0, 0, 4, D, 0, EAVE);

  /** A racing shell seen from above: a long pointed deck over a round keel, with two riggers and a well. */
  function shell(p) {
    const E = ["nf sil", "sil", "nf lo", "lo"].map((c) => path(p, c));
    return { E, draw: (x, y, z, tip = 0) => {
      const zz = (v) => z - tip * clamp(v - SHORE, 0, SLIP - SHORE) / (SLIP - SHORE);
      const ring = (w, a, b, h, o = 0) => Array.from({ length: 40 }, (_, i) => {
        const t = i * Math.PI / 20, v = lerp(a, b, (1 + Math.cos(t)) / 2);
        return P(x + w * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.35, y + v, zz(y + v) + h - o);
      });
      E[0].setAttribute("d", [20, 34].map((v) => lineD([x - 7.5, y + v, zz(y + v) + 5], [x + 7.5, y + v, zz(y + v) + 5])).join(""));
      E[1].setAttribute("d", poly(hull(ring(4.2, 0, LEN, 4).concat(ring(2.6, 4, LEN - 4, 0.4)))));
      E[2].setAttribute("d", poly(ring(3.3, 2, LEN - 2, 4)));
      E[3].setAttribute("d", poly(ring(2.4, 13, LEN - 14, 4)));
    } };
  }
  const boats = BAY.map((x, k) => ({ k, x, ...shell(mk("g", {}, g)), sp: spring(REST[k]), last: NaN }));
  // the upper tier on its crossbar, bows at the door
  box(g, 4, D - 7, W - 4, D - 4, 19, 21, 0.6, 0.4);
  BAY.forEach((x, k) => shell(mk("g", {}, g)).draw(x, 3 + [2, 7, 4, 9][k], 21.5));

  // the near side wall with its windows, the gable with crossed oars, then the roof
  box(g, W - 4, 0, W, D, 0, EAVE);
  for (const y of [8, 25, 42]) { path(g, "", fx(W, y, 13, y + 11, 27)); path(g, "nf lo", lineD([W, y + 5.5, 13.6], [W, y + 5.5, 26.4])); }
  const m = W / 2;
  path(g, "sil", faceD([[0, D, EAVE - 5], [W, D, EAVE - 5], [W, D, EAVE], [m, D, RIDGE - 1], [0, D, EAVE]], 0.7));
  path(g, "nf lo", lineD([1.5, D, EAVE - 2], [W - 1.5, D, EAVE - 2]));
  for (const s of [-1, 1]) {
    path(g, "", rodD([[m - 13 * s, D + 0.5, 35.5], [m + 4 * s, D + 0.5, 46]], 0.6));
    path(g, "", faceD([[m + 3.6 * s, D + 0.5, 43.8], [m + 11 * s, D + 0.5, 47.6], [m + 9.4 * s, D + 0.5, 51.6], [m + 2.4 * s, D + 0.5, 47]], 0.8));
  }
  const slope = (x, z) => path(g, "sil", faceD([[m, -4, RIDGE], [m, D + 5, RIDGE], [x, D + 5, z], [x, -4, z]], 0.8));
  slope(-5, EAVE - 3); slope(W + 5, EAVE - 3);
  for (const t of [0.25, 0.5, 0.75]) path(g, "nf lo", lineD([lerp(m, W + 5, t), -3, lerp(RIDGE, EAVE - 3, t)], [lerp(m, W + 5, t), D + 4, lerp(RIDGE, EAVE - 3, t)]));
  path(g, "", rodD([[m, -4, RIDGE + 0.4], [m, D + 5, RIDGE + 0.4]], 1));

  const B = register(stage, (dt) => {
    let mv = false;
    for (const b of boats) {
      if (stepS(b.sp, dt)) mv = true;
      if (Math.abs(b.sp.x - b.last) < 0.01) continue;
      b.last = b.sp.x; b.draw(b.x, 3 + b.sp.x, 1.2, 7);
    }
    return mv;
  });
  bag.add(B.unregister);

  // the bay under the pointer, by the bays' own lines on the ground, which never move
  function hit([sx, sy]) {
    const [x, y] = unproj(K.C, sx, sy, 3);
    if (x < -14 || x > W + 16 || y > Y1 + 4 || sy < 70) return -1;
    if (y < D) { let b = 0, bd = Infinity; BAY.forEach((v, k) => { const d = Math.abs(P(v, D, 10)[0] - sx); if (d < bd) { bd = d; b = k; } }); return b; }
    return clamp(Math.round((x - BAY[0]) / 19), 0, 3);
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    act = a;
    for (const b of boats) {
      const d = Math.abs(b.k - a);
      b.sp.t = a < 0 ? REST[b.k] : d === 0 ? OUT[a] : OUT[a] * pull * (d === 1 ? 1 : d === 2 ? 0.5 : 0.2);
      const on = b.k === (a < 0 ? FAV : a);
      b.E[1].classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : Math.round(boats[a].sp.t / 4) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pull = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "rowingclub",
  means: "A boathouse of racing shells: the one under the pointer runs down the slipway and afloat, its neighbours part way.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.7, 0.82],
  tour: [[170, 155], [216, 179], [240, 190], null],
  mount,
});
