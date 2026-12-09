/**
 * Sand digger: a playground ride-on digger on a square pad, a seat with its
 * backrest and two levers on a turning post, and a boom that bends at an
 * elbow down to a scoop. The pointer is where to dig: the seat turns to face
 * it, the boom reaches out to it and the scoop dips into the sand. At rest the
 * scoop is lifted to one side, full, bright. The slider is how quickly the
 * digger follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs); the hit is on the ground plane.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const REST_A = 0.35, REST_R = 31, REST_Z = 9, PIV = 18;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.95);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([41 * Math.cos(a), 41 * Math.sin(a), 0], [20 * Math.cos(a), 20 * Math.sin(a), 32]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-19, -19, 19, 19, 6, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  // a little spilled sand round the pad
  [[24, 6], [27, -9], [21, 18], [-6, 25], [30, 2]].forEach(([x, y]) => place(flatDot(g, C, 1, "dot off"), P(x, y, 0)));
  const arm = mk("g", {}, g), body = mk("g", {}, g);
  const boom = mk("path", { class: "nf sil" }, arm), scoop = solid(arm), sand = mk("path", { class: "nf lo" }, arm);
  scoop.sil.classList.add("hi");
  put(solid(body), prism(P, front, rings(-2.5, -2.5, 2.5, 2.5, 2.5, 0.8)[0], null, 3, 14));
  const seat = solid(body), back = solid(body), levers = mk("path", { class: "nf lo" }, body);
  const SEAT = rings(-6, -5, 6, 5, 2.4, 1), BACK = rings(-8, -5, -5.6, 5, 1.1, 0.5), SCOOP = rings(-4.5, -4, 4.5, 4, 2, 0.9);

  const sp = { a: spring(REST_A), r: spring(REST_R), z: spring(REST_Z) };
  const set = (v) => { for (const s of Object.values(sp)) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } };
  set(value);
  let drawn = "", backFirst = null;
  function draw() {
    const a = sp.a.x, r = sp.r.x, z = sp.z.x, key = a.toFixed(4) + r.toFixed(2) + z.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const c = Math.cos(a), s = Math.sin(a), L = (u, v, w) => P(u * c - v * s, u * s + v * c, w);
    const T = (ring, du = 0) => turn(ring.map((q) => ({ ...q, u: q.u + du })), a);
    put(seat, prism(P, front, T(SEAT[0]), T(SEAT[1]), 14, 17));
    put(back, prism(P, front, T(BACK[0]), T(BACK[1]), 17, 28));
    levers.setAttribute("d", seg(L(4, -3, 17), L(7, -3.5, 24)) + seg(L(4, 3, 17), L(7, 3.5, 24)));
    const ex = 6 + (r - 6) * 0.45, ez = 30 - (REST_Z - z) * 0.4;
    let d = "";
    for (const v of [-1.1, 1.1]) d += seg(L(6, v, PIV), L(ex, v, ez)) + seg(L(ex, v, ez), L(r, v, z + 6));
    boom.setAttribute("d", d);
    put(scoop, prism(P, front, T(SCOOP[0], r), T(SCOOP[1], r), z, z + 5));
    sand.setAttribute("d", z > 4 ? seg(L(r - 3, -2, z + 5.6), L(r + 3, 2, z + 5.6)) + seg(L(r - 3, 2, z + 5.6), L(r + 2, -1, z + 5.6)) : "");
    const bf = c + s < -0.2;
    if (bf !== backFirst) { backFirst = bf; if (bf) body.before(arm); else body.after(arm); }
    // the backrest goes behind the seat when it stands on the far side
    if (c + s > 0) seat.g.before(back.g); else seat.g.after(back.g);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of Object.values(sp)) if (stepS(s, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { sp.a.t += wrap(REST_A - sp.a.t); sp.r.t = REST_R; sp.z.t = REST_Z; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = p, d = Math.hypot(x, y);
    if (d > 6) sp.a.t += wrap(Math.atan2(y, x) - sp.a.t);
    sp.r.t = clamp(d, 20, 36); sp.z.t = 0.6;
    read.textContent = Math.round(((sp.a.t * 180) / Math.PI % 360 + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.hypot(x, y) > 56 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "sanddigger",
  means: "A playground sand digger: the seat turns to the pointer, the boom reaches out and the scoop dips into the sand there.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 208], [330, 200], [80, 200], null],
  mount,
});
