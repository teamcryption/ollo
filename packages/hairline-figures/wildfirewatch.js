/**
 * Wildfire watch: a timber lookout tower on braced legs, standing in a pine
 * forest under a ridge. The pointer is where smoke goes up: the cab turns until
 * its open shutter and scope face it, and the pines round the fire shrink. At
 * rest a thin plume stands in front of it, bright, already being watched. The
 * slider is how far the fire has spread.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground plane,
 * which never moves, and the smoke passes behind or before the tower by depth.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 64, DECK = 56, CAB = 72, TOP = 86, REST = [-9, 44];
const TAU = Math.PI * 2;
const ballAt = ([cx, cy], R) => ({
  sil: poly(Array.from({ length: 30 }, (_, i) => [cx + R * Math.cos(i / 30 * TAU), cy + R * Math.sin(i / 30 * TAU)])),
  crease: open(Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * 0.2; return [cx + 0.7 * R * Math.cos(a), cy + 0.7 * R * Math.sin(a)]; })),
});
const TREES = [[-50, -14], [-40, -30], [-46, 4], [-30, -16], [-24, -40], [-52, 22], [-28, 8], [-38, 40], [-20, 30], [-18, 52], [-4, 40], [4, 56], [14, 34], [22, 50], [34, 26], [40, 42], [52, 22], [46, 6], [30, 6], [56, 2], [50, -16], [34, -14], [42, -32], [24, -30], [20, 16]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.92;
  let spread = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-45, -45, -7], [45, 45, -7], [45, -45, -7], [-45, 45, -7], [0, 0, TOP + 10]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 1.6, 72), -7, 0));
  // the ridge: three rounded peaks along the far rim, each with one spur line
  const peak = (x, y, r, h) => {
    const el = solid(g), foot = circ(r, 40).map((q) => ({ u: x + q.u, v: y + q.v })), tip = circ(r * 0.16, 16).map((q) => ({ u: x + q.u, v: y + q.v }));
    el.sil.setAttribute("d", poly(hull(ringAt(P, foot, 0).concat(ringAt(P, tip, h)))));
    el.cr.setAttribute("d", open([P(x + 1, y + 1, h - 3), P(x + r * 0.35, y + r * 0.12, h * 0.68), P(x + r * 0.34, y + r * 0.42, h * 0.45), P(x + r * 0.62, y + r * 0.5, h * 0.2)]));
  };
  peak(-31, -33, 17, 24); peak(-45, -13, 17, 33); peak(-11, -43, 19, 46);

  const scene = mk("g", {}, g);
  const trees = TREES.filter(([x, y]) => Math.hypot(x + 31, y + 31) > 21 && Math.hypot(x + 12, y + 44) > 19 && Math.hypot(x + 44, y + 14) > 18).map(([x, y], k) => {
    const el = mk("g", {}, scene), trunk = mk("path", { class: "sil" }, el), low = mk("path", { class: "sil" }, el), top = mk("path", { class: "sil" }, el);
    return { x, y, h: 20 + (k * 7 % 5) * 1.8, el, trunk, low, top, s: spring(1), last: "" };
  });
  const disc = (x, y, r, z, n = 20) => circ(r, n).map((q) => P(x + q.u, y + q.v, z));
  function pine(t) {
    const q = clamp(t.s.x, 0.2, 1.1), key = q.toFixed(3);
    if (key === t.last) return;
    t.last = key;
    const h = t.h * q, r = 6.4 * lerp(0.45, 1, q);
    t.trunk.setAttribute("d", poly(hull(disc(t.x, t.y, 1.1, 0, 10).concat(disc(t.x, t.y, 1.1, h * 0.3, 10)))));
    t.low.setAttribute("d", poly(hull(disc(t.x, t.y, r, h * 0.2).concat(disc(t.x, t.y, 0.7, h * 0.78, 8)))));
    t.top.setAttribute("d", poly(hull(disc(t.x, t.y, r * 0.72, h * 0.52).concat(disc(t.x, t.y, 0.6, h * 1.08, 8)))));
  }

  // the tower: splayed legs, two tiers of cross braces, a railed deck, and the cab that turns on it
  const tower = mk("g", {}, scene), at = (sx, sy, z) => { const w = lerp(13, 9, z / DECK); return [sx * w, sy * w, z]; };
  const leg = (sx, sy) => {
    const ring = (z) => { const [x, y] = at(sx, sy, z); return disc(x, y, 1.3, z, 12); };
    mk("path", { class: "sil", d: poly(hull(ring(0).concat(ring(DECK)))) }, tower);
  };
  const brace = (a, b) => {
    let d = "";
    [[4, 28], [28, 52]].forEach(([z0, z1]) => { d += seg(P(...at(...a, z0)), P(...at(...b, z1))) + seg(P(...at(...b, z0)), P(...at(...a, z1))) + seg(P(...at(...a, z1)), P(...at(...b, z1))); });
    mk("path", { class: "nf", d }, tower);
  };
  leg(-1, -1); brace([-1, -1], [1, -1]); brace([-1, -1], [-1, 1]);
  leg(1, -1); leg(-1, 1); brace([1, -1], [1, 1]); brace([-1, 1], [1, 1]); leg(1, 1);
  const D = 15;
  put(solid(tower), prism(P, front, rrect(-D, -D, D, D, 1.6, 4), rrect(-D + 1, -D + 1, D - 1, D - 1, 1, 4), DECK, DECK + 2.6));
  const posts = (pts) => pts.map(([x, y]) => seg(P(x, y, DECK + 2.6), P(x, y, DECK + 9))).join("");
  const e = D - 1;
  mk("path", { class: "nf lo", d: posts([[-e, e], [-e, 0], [-e, -e], [0, -e], [e, -e]]) + open([P(-e, e, DECK + 9), P(-e, -e, DECK + 9), P(e, -e, DECK + 9)]) }, tower);
  const turn = mk("g", {}, tower), bits = { scopeB: mk("path", { class: "sil" }, turn), flapB: mk("path", { class: "sil" }, turn), body: mk("path", { class: "sil" }, turn), win: mk("path", { class: "nf lo" }, turn), flap: mk("path", { class: "sil" }, turn), scope: mk("path", { class: "sil" }, turn), eye: mk("path", { class: "nf" }, turn), roof: solid(turn) };
  mk("path", { class: "nf", d: posts([[-e, e], [0, e], [e, e], [e, 0], [e, -e]]) + open([P(-e, e, DECK + 9), P(e, e, DECK + 9), P(e, -e, DECK + 9)]) }, tower);

  const plume = mk("g", {}, scene), puffs = [4, 3, 2, 1, 0].map((k) => ({ k, el: solid(plume) }));
  const fx = spring(REST[0]), fy = spring(REST[1]), size = spring(0.62);
  let last = "", order = "", over = null, bearing = Math.atan2(REST[1], REST[0]);
  const ang = spring(bearing);

  function cab(a) {
    const c = Math.cos(a), s = Math.sin(a), T = (u, v, z) => P(u * c - v * s, u * s + v * c, z), z0 = DECK + 2.6;
    const ring = (w, z, r = 1.2) => rrect(-w, -w, w, w, r, 4).map((q) => T(q.u, q.v, z));
    bits.body.setAttribute("d", poly(hull(ring(9.5, z0).concat(ring(9.5, CAB)))));
    let d = "";
    for (let f = 0; f < 4; f++) {
      const b = a + f * Math.PI / 2; if (Math.cos(b) + Math.sin(b) < 0.12) continue;
      const F = (v, z) => P(9.5 * Math.cos(b) - v * Math.sin(b), 9.5 * Math.sin(b) + v * Math.cos(b), z);
      for (const v of f === 0 ? [[-7.5, 7.5]] : [[-7.5, -0.8], [0.8, 7.5]]) d += poly([F(v[0], z0 + 5), F(v[1], z0 + 5), F(v[1], CAB - 2), F(v[0], CAB - 2)]);
    }
    bits.win.setAttribute("d", d);
    const near = c + s > 0;
    const flap = poly([T(9.5, -8.5, CAB - 1), T(20, -8.5, CAB + 1), T(20, 8.5, CAB + 1), T(9.5, 8.5, CAB - 1)]);
    const tube = (u, r, z) => Array.from({ length: 18 }, (_, i) => T(u, r * Math.cos(i / 18 * TAU), z + r * Math.sin(i / 18 * TAU)));
    const scope = poly(hull(tube(8, 1.5, z0 + 6.5).concat(tube(21, 2.5, z0 + 8))));
    bits.flapB.setAttribute("d", near ? "" : flap); bits.flap.setAttribute("d", near ? flap : "");
    bits.scopeB.setAttribute("d", near ? "" : scope); bits.scope.setAttribute("d", near ? scope : "");
    bits.eye.setAttribute("d", near ? poly(tube(21, 2.5, z0 + 8)) : "");
    const tip = ring(1.2, TOP + 8, 1);
    bits.roof.sil.setAttribute("d", poly(hull(ring(13, CAB).concat(ring(13, CAB + 1.6), tip))));
    const edges = [[13, 13], [13, -13], [-13, 13], [-13, -13]].filter(([u, v]) => (u * c - v * s) + (u * s + v * c) > 4);
    bits.roof.cr.setAttribute("d", edges.map(([u, v]) => seg(T(u * 0.93, v * 0.93, CAB + 2.6), T(u * 0.1, v * 0.1, TOP + 7))).join(""));
  }

  function draw() {
    const x = fx.x, y = fy.x, q = size.x, key = [x, y, q, ang.x].map((v) => v.toFixed(2)).join();
    trees.forEach(pine);
    if (key === last) return;
    last = key;
    cab(ang.x);
    for (const p of puffs) {
      const [cx, cy] = P(x, y, (4 + p.k * 9.5) * q + 2), dx = [0, 4, -3, 4, 10][p.k] * q * S;
      put(p.el, ballAt([cx + dx, cy], [4.5, 6, 7.2, 8.4, 9.6][p.k] * q * S));
    }
    const all = trees.map((t) => [t.x + t.y, t.el]).concat([[2, tower], [x + y + 3, plume]]).sort((a, b) => a[0] - b[0]);
    const o = all.findIndex((r) => r[1] === plume) + "";
    if (o !== order) { order = o; all.forEach((r) => scene.appendChild(r[1])); }
  }

  const B = register(stage, (dt) => { let m = false; for (const s of [fx, fy, size, ang, ...trees.map((t) => t.s)]) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  function aim() {
    const [x, y] = over ?? REST, a = Math.atan2(y, x);
    fx.t = x; fy.t = y; size.t = over ? 1 : 0.62;
    let d = (a - bearing) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    bearing += d; ang.t = bearing; // the short way round
    for (const t of trees) t.s.t = 1 - (over ? 0.62 : 0.45) * Math.exp(-((Math.hypot(t.x - x, t.y - y) / (over ? spread : 14)) ** 2));
    puffs.forEach((p) => p.el.sil.classList.add("hi"));
    read.textContent = over ? Math.round(((a / TAU * 360) + 495) % 360) + "°" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y), k = clamp(r, 24, 50) / (r || 1);
      over = r > R + 40 ? null : [x * k, y * k]; aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spread = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "wildfirewatch",
  means: "A lookout tower over a pine forest: smoke goes up at the pointer, and the cab turns its shutter and scope to it.",
  rules: [1, 3, 5, 6],
  range: [14, 22, 34],
  tour: [[260, 237], [119, 180], [197, 255], null],
  mount,
});
