/**
 * Property search: a map tile with two crossing roads, a river and nine little
 * gabled houses, and a round reading lens held over it on a swing arm from a
 * post at the far corner. The pointer carries the lens across the map: the
 * house seen through it grows to fill the glass, and the ones round it grow
 * less. At rest the lens stands over one house, bright. The slider is how
 * strong the lens is.
 *
 * The pattern: a continuous follow (springs) with a falloff under it; the hit
 * is the pointer's distance to each house's resting middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 112, LZ = 34, R = 19, RIM = 3, PH = 50, FAV = 7, REACH = 92;
// x, y, width, depth, wall height, roof rise
const HOMES = [[36, 12, 14, 13, 8, 7], [84, 14, 15, 13, 8, 8], [102, 32, 12, 13, 9, 7], [15, 40, 13, 14, 9, 7], [46, 46, 15, 14, 8, 8], [92, 60, 15, 13, 8, 7],
  [20, 78, 14, 14, 8, 8], [46, 92, 14, 13, 9, 7], [92, 94, 15, 14, 8, 8]];
const TREES = [[60, 12], [16, 60], [86, 42], [75, 98], [34, 64]];
const E1 = [0.7071, -0.7071, 0], E2 = [-0.6124, -0.6124, 0.5], NO = [0.3536, 0.3536, 0.866];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pow = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, -6], [L, 0, -6], [0, L, -6], [L, L, -6], [5, 5, PH + 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the map tile: its roads, its river
  { const [r, i] = rings(0, 0, L, L, 7, 1.8); put(solid(g), prism(P, front, r, i, -6, 0)); }
  const ln = (pts) => open(pts.map(([x, y]) => P(x, y, 0)));
  const river = (o) => { const a = []; for (let i = 0; i <= 24; i++) { const x = 2 + (i / 24) * (L - 4); a.push([x, 30 + o + 5 * Math.sin(i / 3.4) - x * 0.06]); } return ln(a); };
  mk("path", { class: "nf lo", d: river(-3.5) + river(3.5) + ln([[2, 66], [64, 66], [64, 110]]) + ln([[2, 74], [56, 74], [56, 110]].map(([x, y]) => [x, y + 0])) + ln([[64, 2], [64, 19]]) + ln([[73, 2], [73, 19]]) + ln([[64, 32], [64, 66]]) + ln([[73, 32], [73, 72], [110, 72]]) + ln([[64, 80], [110, 80]]) }, g);

  // the post the arm swings on
  put(solid(g), prism(P, front, circ(5, 24).map((q) => ({ ...q, u: q.u + 8, v: q.v + 8 })), circ(4, 24).map((q) => ({ ...q, u: q.u + 8, v: q.v + 8 })), 0, 2.5));
  put(solid(g), prism(P, front, circ(1.5, 14).map((q) => ({ ...q, u: q.u + 8, v: q.v + 8 })), null, 2.5, PH));

  const items = HOMES.map((k, i) => ({ k, i, o: k[0] + k[1] })).concat(TREES.map((t) => ({ t, o: t[0] + t[1] }))).sort((a, b) => a.o - b.o);
  const homes = [];
  for (const it of items) {
    if (it.t) {
      const [x, y] = it.t, at = (r, z) => circ(r, 16).map((q) => P(x + q.u, y + q.v, z));
      mk("path", { class: "nf lo", d: seg(P(x, y, 0), P(x, y, 4)) }, g);
      mk("path", { class: "sil", d: poly(hull([...at(3.4, 4), ...at(3.6, 6), ...at(0.5, 13)])) }, g);
      continue;
    }
    const grp = mk("g", {}, g);
    homes[it.i] = { k: it.k, i: it.i, grp, chim: mk("path", { class: "sil" }, grp), el: solid(grp), marks: mk("path", { class: "nf lo" }, grp), s: spring(1), last: NaN };
  }
  function drawHome(h, s) {
    if (Math.abs(s - h.last) < 1e-4) return;
    h.last = s;
    const [x, y, w, d, wall, rise] = h.k, a = w / 2, b = d / 2, ap = wall + rise, e = a + 1.4, ez = wall - 1.2;
    const at = (u, v, z) => P(x + u * s, y + v * s, z * s);
    const all = [];
    for (const v of [-b, b]) all.push(at(-a, v, 0), at(a, v, 0));
    for (const v of [-b - 1, b + 1]) all.push(at(-e, v, ez), at(e, v, ez), at(0, v, ap));
    h.el.sil.setAttribute("d", poly(hull(all)));
    h.el.cr.setAttribute("d", open([at(-e, b + 1, ez), at(0, b + 1, ap), at(e, b + 1, ez), at(e, -b - 1, ez)]));
    const c = [];
    for (const u of [-a * 0.55 - 1.2, -a * 0.55 + 1.2]) for (const v of [-4, -1.4]) for (const z of [wall, ap + 2.4]) c.push(at(u, v, z));
    h.chim.setAttribute("d", poly(hull(c)));
    const f = (u0, z0, u1, z1) => poly([at(u0, b, z0), at(u1, b, z0), at(u1, b, z1), at(u0, b, z1)]);
    h.marks.setAttribute("d", open([at(-4.4, b, 0), at(-4.4, b, 5.6), at(-1.2, b, 5.6), at(-1.2, b, 0)]) + f(1, 2.6, 4.6, 5.8) + poly([at(a, 2.6, 2.6), at(a, -2.6, 2.6), at(a, -2.6, 5.6), at(a, 2.6, 5.6)]));
  }

  // the lens, tilted toward the reader, and its arm
  const arm = mk("path", { class: "sil" }, g), sleeve = mk("path", { class: "sil" }, g), cap = solid(g);
  put(cap, prism(P, front, circ(3, 20).map((q) => ({ ...q, u: q.u + 8, v: q.v + 8 })), circ(2.2, 20).map((q) => ({ ...q, u: q.u + 8, v: q.v + 8 })), PH - 2.5, PH + 2.5));
  const rim = solid(g), shine = mk("path", { class: "nf lo" }, g);
  const rest = P(HOMES[FAV][0], HOMES[FAV][1], 9), lx = spring(rest[0]), ly = spring(rest[1]);
  const ball = (p, r) => circ(r, 14).map((q) => P(p[0] + q.u * E1[0] + q.v * E2[0], p[1] + q.u * E1[1] + q.v * E2[1], p[2] + q.v * E2[2]));
  let last = "";
  function drawLens(sx, sy) {
    const key = sx.toFixed(2) + "," + sy.toFixed(2);
    if (key === last) return;
    last = key;
    const [x, y] = unproj(C, sx, sy, LZ), o = [x, y, LZ];
    const pt = (r, t, n) => { const c = r * Math.cos(t), s = r * Math.sin(t); return [0, 1, 2].map((i) => o[i] + c * E1[i] + s * E2[i] + n * NO[i]); };
    const ring = (r, n) => Array.from({ length: 64 }, (_, i) => P(...pt(r, (i / 64) * Math.PI * 2, n)));
    rim.sil.setAttribute("d", poly(hull(ring(R + RIM, 0).concat(ring(R + RIM, -3)))) + poly(ring(R, 0)));
    rim.cr.setAttribute("d", poly(ring(R + RIM - 1.1, 0)));
    shine.setAttribute("d", open(Array.from({ length: 10 }, (_, i) => P(...pt(R - 3.6, 2.1 + i * 0.09, 0)))));
    const top = [8, 8, PH], ps = P(...top), t = Math.atan2(-(ps[1] - sy), ps[0] - sx), j = pt(R + RIM - 0.4, t, -1.5);
    const far = [0, 1, 2].map((i) => j[i] + (top[i] - j[i]) * 0.45);
    arm.setAttribute("d", poly(hull(ball(top, 1.1).concat(ball(far, 1.1)))));
    sleeve.setAttribute("d", poly(hull(ball(far, 2).concat(ball(j, 2)))));
  }

  const B = register(stage, (dt) => {
    const a = stepS(lx, dt), b = stepS(ly, dt);
    let moving = a || b;
    drawLens(lx.x, ly.x);
    for (const h of homes) { if (stepS(h.s, dt)) moving = true; drawHome(h, h.s.x); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = HOMES.map((k) => P(k[0], k[1], 9));
  let over = null;
  function aim() {
    const p = over || rest;
    let near = FAV, bd = Infinity, n = 0;
    mids.forEach((m, i) => {
      const d = Math.hypot(m[0] - p[0], (m[1] - p[1]) * 1.5), f = clamp(1 - d / REACH, 0, 1);
      if (d < bd) { bd = d; near = i; }
      if (d < REACH * 0.75) n++;
      homes[i].s.t = 1 + (over ? 1 : 0.75) * pow * f * f * (3 - 2 * f);
    });
    lx.t = p[0]; ly.t = p[1];
    homes.forEach((h, i) => { h.el.sil.classList.toggle("hi", i === near); });
    read.textContent = over ? n + (n === 1 ? " home" : " homes") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -14 || y < -14 || x > L + 14 || y > L + 14) over = null;
      else over = P(clamp(x, 14, L - 12), clamp(y, 14, L - 12), 0);
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { pow = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "propertysearch",
  means: "A lens on a swing arm over a map of little houses: the house seen through it grows to fill the glass, its neighbours less.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1.15],
  tour: [[309, 223], [250, 220], [197, 263], null],
  mount,
});
