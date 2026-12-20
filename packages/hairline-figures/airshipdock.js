/**
 * Airship dock: a ribbed airship moored by its nose to a tapering lattice
 * mast with a stair and decks, over a round field with a ring rail. The
 * pointer's bearing from the mast is the wind: the airship swings round to
 * lie along it, and the trolley tethered to its tail rolls round the rail.
 * The airship is the bright mark. The slider is how quickly it swings.
 *
 * The pattern: a continuous aim (spotlights), clamped to the field's side of
 * the mast; the hit is on the ground plane, which never moves.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const M = [-25, 25], ZM = 60, ZS = 70, L = 100, RM = 17, RAIL = 72, REST = -38, LO = -70, HI = -10, rd = Math.PI / 180;
const prof = (t) => RM * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.62);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95), ext = [[-64, 0, -5], [0, -64, -5]];
  for (const a of circ(64, 24)) ext.push([a.u, a.v, -5]);
  const at = (deg, u, v, w) => { const c = Math.cos(deg * rd), s = Math.sin(deg * rd); return [M[0] + (5 + u) * c - v * s, M[1] + (5 + u) * s + v * c, ZS + w]; };
  ext.push(at(LO, 92, 0, 25), at(HI, 100, 0, 0), at(-45, 100, 0, 0));
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d) => mk("path", { class: cls, d: d || "" }, g);
  const bx = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); };

  put(solid(g), prism(P, front, circ(64, 80), circ(62, 80), -5, 0));
  // the ring rail the trolley rolls on
  for (const r of [RAIL - 1.6, RAIL + 1.6]) path("nf lo", open(Array.from({ length: 41 }, (_, i) => { const a = (-76 + (72 * i) / 40) * rd; return P(M[0] + r * Math.cos(a), M[1] + r * Math.sin(a), 0); })));
  const tether = path("nf lo"), trolley = solid(g);

  // the mast: four leaning legs, braced on the two faces that look at us
  const [mx, my] = M, half = (z) => 11 - (7.5 * z) / ZM;
  bx(mx - 15, my - 15, mx + 15, my + 15, 0, 3, 3, 1);
  const leg = (sx, sy, z) => P(mx + sx * half(z), my + sy * half(z), z);
  path("nf lo", seg(leg(-1, -1, 3), leg(-1, -1, ZM)));
  path("nf", [[1, -1], [1, 1], [-1, 1]].map(([a, b]) => seg(leg(a, b, 3), leg(a, b, ZM))).join(""));
  const LV = [3, 17, 30, 41, 51, ZM];
  let br = "";
  for (let k = 0; k < LV.length - 1; k++) for (const [a, b] of [[[1, -1], [1, 1]], [[-1, 1], [1, 1]]]) br += seg(leg(...a, LV[k]), leg(...b, LV[k + 1])) + seg(leg(...b, LV[k]), leg(...a, LV[k + 1])) + seg(leg(...a, LV[k + 1]), leg(...b, LV[k + 1]));
  path("nf lo", br);
  // the stair: a solid flight that climbs to a landing on the mast's near side
  const ya = my + 4, yb = my + 14, sx = (k) => mx + 10 + k * 4.2, sz = (k) => 18 - k * 3, side = [P(mx - 2, yb, 0), P(mx - 2, yb, 18)];
  for (let k = 0; k < 6; k++) side.push(P(sx(k), yb, sz(k)), P(sx(k), yb, sz(k + 1)));
  path("sil", poly(side));
  path("sil", poly([P(mx - 2, ya, 18), P(sx(0), ya, 18), P(sx(0), yb, 18), P(mx - 2, yb, 18)]));
  for (let k = 0; k < 6; k++) {
    path("", poly([P(sx(k), ya, sz(k)), P(sx(k), yb, sz(k)), P(sx(k), yb, sz(k + 1)), P(sx(k), ya, sz(k + 1))]));
    if (k < 5) path("", poly([P(sx(k), ya, sz(k + 1)), P(sx(k + 1), ya, sz(k + 1)), P(sx(k + 1), yb, sz(k + 1)), P(sx(k), yb, sz(k + 1))]));
  }
  // the top deck, its rail, and the mooring cone
  bx(mx - 8, my - 8, mx + 8, my + 8, ZM, ZM + 2.4, 2);
  const rail = rrect(mx - 7.4, my - 7.4, mx + 7.4, my + 7.4, 2, 4);
  path("sil", poly(hull(ringAt(P, rrect(mx - 4, my - 4, mx + 4, my + 4, 4, 8), ZM + 2.4).concat(ringAt(P, rrect(mx - 1.6, my - 1.6, mx + 1.6, my + 1.6, 1.6, 8), ZS + 2)))));
  path("nf lo", poly(ringAt(P, rail, ZM + 7)) + rail.filter((_, i) => i % 5 === 2).map((q) => seg(P(q.u, q.v, ZM + 2.4), P(q.u, q.v, ZM + 7))).join(""));

  const el = {};
  for (const k of ["finB", "finF", "car", "carW", "body", "ribs", "finN", "finT"]) el[k] = path(k === "ribs" || k === "carW" ? "nf lo" : "sil");
  el.body.classList.add("hi");
  const yaw = spring(REST, { k: 60 * value, c: 14 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    if (yaw.x === last) return;
    last = yaw.x;
    const y = yaw.x, T = (u, v, w) => P(...at(y, u, v, w)), H = (pts) => poly(hull(pts.map((p) => T(...p))));
    const ring = (t, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, r = prof(t); return [t * L, r * Math.cos(a), r * Math.sin(a)]; });
    const all = []; for (let i = 0; i <= 30; i++) all.push(...ring(clamp(i / 30, 0.002, 0.998)));
    el.body.setAttribute("d", H(all));
    // the ribs that face us: lines along the hull and three hoops
    const lat = 0.612 * (Math.cos(y * rd) - Math.sin(y * rd)), a0 = Math.atan2(0.5, lat);
    const on = (t, a) => T(t * L, prof(t) * Math.cos(a), prof(t) * Math.sin(a));
    let d = "";
    for (const k of [-0.95, -0.35, 0.3, 0.9]) d += open(Array.from({ length: 29 }, (_, i) => on(0.04 + (0.9 * i) / 28, a0 + k)));
    for (const t of [0.2, 0.42, 0.66]) d += open(Array.from({ length: 21 }, (_, i) => on(t, a0 - 1.45 + (2.9 * i) / 20)));
    el.ribs.setAttribute("d", d);
    const fin = (f) => { const o = []; for (const [u, r] of [[74, 8], [97, 2], [84, 23], [98, 23]]) for (const w of [-0.8, 0.8]) o.push(f(u, r, w)); return H(o); };
    el.finT.setAttribute("d", fin((u, r, w) => [u, w, r])); el.finB.setAttribute("d", fin((u, r, w) => [u, w, -r]));
    el.finN.setAttribute("d", fin((u, r, w) => [u, r, w])); el.finF.setAttribute("d", fin((u, r, w) => [u, -r, w]));
    const car = []; for (const [u, w] of [[26, -12], [54, -12], [29, -25], [50, -25], [27, -21], [54, -19]]) for (const v of [-5, 5]) car.push([u, v, w]);
    el.car.setAttribute("d", H(car));
    el.carW.setAttribute("d", seg(T(28, 5, -21), T(52, 5, -21)));
    const c = Math.cos(y * rd), s = Math.sin(y * rd), cx = M[0] + RAIL * c, cy = M[1] + RAIL * s;
    const [r, i] = rings(cx - 4, cy - 4, cx + 4, cy + 4, 2, 0.8);
    put(trolley, prism(P, front, r, i, 0, 5));
    tether.setAttribute("d", seg(P(cx, cy, 5), T(70, 0, -12)));
  }
  const B = register(stage, (dt) => { const m = stepS(yaw, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    yaw.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(-yaw.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); over = Math.hypot(x, y) > 190 ? null : clamp(Math.atan2(y - M[1], x - M[0]) / rd, LO, HI); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { yaw.k = 60 * v; yaw.c = 14 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "airshipdock",
  means: "An airship moored to a lattice mast: it swings round to lie along the pointer's bearing, its trolley rolling on the rail.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.8],
  tour: [[250, 265], [263, 177], [290, 240], null],
  mount,
});
