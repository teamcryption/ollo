/**
 * Semi-detached house: two mirrored halves under one hipped roof, each with a
 * two-storey bay, a front door and its step, sharing the chimney on the party
 * wall. The pointer picks a half: it slides away, the other gives less, and the
 * wall between them shows its floor and two hearths. At rest they stand a
 * little apart and the shared chimney is bright. The slider is the parting.
 *
 * The pattern: one of two (riffle), on tweens; the hit is the pointer's side of
 * the party wall on the ground plane, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 34, D = 32, ZB = 2, ZE = 30, ZR = 48, YM = 16, O = 2, HIP = 20, REST = 2, MAX = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let part = value;
  const C = Cam(45, 0.5, 2.68);
  const BX = W + MAX + 3;
  fit(C, [[-BX, -4, 0], [BX, -4, 0], [BX, 50, 0], [-BX, 50, 0], [-4, 12, ZR + 14], [4, 12, ZR + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const round = (pts, r = 1.4) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const base = solid(g), [b0, b1] = rings(-BX, -4, BX, 50, 4, 1.4);
  put(base, prism(P, front, b0, b1, 0, ZB));

  function half(s) {
    const up = mk("g", {}, g), m = (x) => s * x;
    const box = (xa, y0, xb, y1, z0, z1, r = 0.7, b = 0.7) => {
      const q = solid(up), [o, i] = rings(Math.min(m(xa), m(xb)), y0, Math.max(m(xa), m(xb)), y1, r, b);
      put(q, prism(P, front, o, i, z0, z1));
      return q;
    };
    const fy = (y, x0, x1, z0, z1) => round([[m(x0), y, z0], [m(x1), y, z0], [m(x1), y, z1], [m(x0), y, z1]]);
    const fx = (x, y0, y1, z0, z1) => round([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
    const bar = (x, y, z0, z1) => seg(P(m(x), y, z0), P(m(x), y, z1));
    box(0, 0, W, D, ZB, ZE);
    if (s < 0) {
      // the party wall, seen when the halves part: the gable, the floor line, the breast and its hearths
      mk("path", { class: "sil", d: round([[0, 0, ZB], [0, D, ZB], [0, D, ZE], [0, YM, ZR], [0, 0, ZE]], 1) }, up);
      mk("path", { class: "nf lo", d: seg(P(0, 1, 17), P(0, 9, 17)) + seg(P(0, 23, 17), P(0, D - 1, 17)) + open([P(0, 9, ZB), P(0, 9, 32), P(0, 12, 36), P(0, 12, 42)]) + open([P(0, 23, ZB), P(0, 23, 32), P(0, 20, 36), P(0, 20, 42)]) + fx(0, 12, 20, ZB, 11) + fx(0, 13, 19, 18, 25) }, up);
    } else mk("path", { class: "nf lo", d: fx(W, 6, 13, 19, 26) + fx(W, 19, 26, 19, 26) + fx(W, 12, 19, 6, 13) }, up);
    mk("path", { class: "nf lo", d: fy(D, 4, 11, 19, 26) + bar(7.5, D, 19, 26) }, up);
    // the bay, two storeys with a window on each, and the door with its canopy and step
    box(15, D, 31, D + 6, ZB, 27.5, 1, 0.8);
    mk("path", { class: "nf lo", d: [[5.5, 13.5], [18, 25]].map(([a, b]) => fy(D + 6, 17, 29, a, b) + bar(21, D + 6, a, b) + bar(25, D + 6, a, b)).join("") + (s > 0 ? fx(31, D + 1.4, D + 4.8, 5.5, 13.5) + fx(31, D + 1.4, D + 4.8, 18, 25) : fx(m(15), D + 1.4, D + 4.8, 5.5, 13.5) + fx(m(15), D + 1.4, D + 4.8, 18, 25)) }, up);
    mk("path", { class: "nf", d: fy(D, 4, 11, ZB, 14) }, up);
    box(3, D, 12, D + 4, ZB, ZB + 1.4, 0.5, 0.5);
    box(3, D, 12, D + 3.6, 14.6, 16, 0.5, 0.5);
    // the roof: the front slope, and on the right half its hipped end
    const ev = D + O, ox = W + O, t = 1.8, up0 = ZE - 1.4;
    const roof = [mk("path", { class: "sil", d: s > 0
      ? round([[0, YM, ZR], [0, ev, up0], [0, ev, up0 - t], [ox, ev, up0 - t], [ox, -O, up0 - t], [ox, -O, up0], [HIP, YM, ZR]], 1)
      : round([[-HIP, YM, ZR], [-ox, ev, up0], [-ox, ev, up0 - t], [0, ev, up0 - t], [0, ev, up0], [0, YM, ZR]], 1) }, up)];
    const row = (k) => [lerp(YM, ev, k), lerp(ZR, up0, k), lerp(HIP, ox, k)];
    let d = s > 0 ? open([P(0, ev, up0), P(ox, ev, up0), P(ox, -O, up0)]) + seg(P(ox, ev, up0), P(HIP, YM, ZR)) : seg(P(-ox, ev, up0), P(0, ev, up0));
    for (const k of [0.36, 0.69]) { const [y, z, x] = row(k); d += s > 0 ? open([P(0.5, y, z), P(x, y, z), P(x, lerp(YM, -O, k), z)]) : seg(P(-x, y, z), P(-0.5, y, z)); }
    mk("path", { class: "nf lo", d }, up);
    // its half of the chimney, cut to the roof it stands through, with two pots
    const foot = ZR - (4 * (ZR - up0)) / (ev - YM), c = [[0, 20, foot], [5, 20, foot], [5, 12, ZR - 1.6], [0, 12, ZR - 1.6]], top = [[0, 12], [5, 12], [5, 20], [0, 20]];
    const stack = mk("path", { class: "sil", d: poly(hull(c.concat(top.map(([x, y]) => [x, y, ZR + 8])).map(([x, y, z]) => P(m(x), y, z)))) }, up);
    const cap = box(0, 11.2, 5.8, 20.8, ZR + 8, ZR + 9.8, 0.5, 0.5);
    for (const y of [13.8, 18.2]) box(1.4, y - 1.4, 4.2, y + 1.4, ZR + 9.8, ZR + 13, 1.4, 0.5);
    return { s, up, roof, chim: [stack, cap.sil], x: tween(REST), last: NaN };
  }
  const halves = [half(-1), half(1)];

  // the hedge between the two front gardens stays on the line
  const hedge = solid(g), [h0, h1] = rings(-1.4, 39, 1.4, 49, 1.3, 0.7);
  put(hedge, prism(P, front, h0, h1, ZB, ZB + 4.5));

  const Q = P(0, 0, 0), U = P(1, 0, 0);
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of halves) {
      const v = tval(h.x, now);
      if (!tdone(h.x, now)) moving = true;
      if (v === h.last) continue;
      h.last = v;
      h.up.setAttribute("transform", `translate(${((U[0] - Q[0]) * v * h.s).toFixed(2)} ${((U[1] - Q[1]) * v * h.s).toFixed(2)})`);
    }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function set(a, force) {
    if (a === act && !force) return;
    const now = performance.now();
    act = a;
    let sum = 0;
    halves.forEach((h, k) => {
      const on = k === a, x = a < 0 ? REST : on ? part : part * 0.45;
      sum += x;
      tset(h.x, x, now, a < 0 || on ? 0 : 60);
      h.roof.forEach((e) => e.classList.toggle("hi", on));
      h.chim.forEach((e) => e.classList.toggle("hi", a < 0));
    });
    read.textContent = a < 0 ? "rest" : (sum / 5).toFixed(1) + " m";
    B.wake();
  }
  set(-1);
  // the ground line under the party wall, met at the halves' middle height
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZE / 2); set(Math.abs(x) > 72 || y < -40 || y > 75 ? -1 : x < 0 ? 0 : 1); },
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { part = v; set(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "semidetached",
  means: "A pair of semi-detached houses: the half under the pointer slides off along the party wall, the other gives less.",
  rules: [1, 2, 3, 5],
  range: [9, 14, 17],
  tour: [[130, 150], [270, 200], null],
  mount,
});
