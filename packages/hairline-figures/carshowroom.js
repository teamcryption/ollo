/**
 * Car showroom: a hall glazed to the ceiling on two sides under a thin roof,
 * with one car on a turntable, a plant and a desk. The turntable swings round
 * so the car's nose faces the pointer, its bonnet line and glass coming round
 * with it. At rest the car stands three quarters on, bright. The slider is how
 * quickly the turntable follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 108, H = 50, CX = 63, CY = 63, R = 40, K = 1.25, REST = 1.2;
const disc = (x, y, r, n = 64) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// a car at (cx, cy), its nose along angle a: body, cabin, glass, wheels, lamps
function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p), lamps = mk("path", { class: "lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-13, -7.4, 3, 7.4, 3), C2 = rrect(-12, -6.4, 2, 6.4, 2.2);
  return (cx, cy, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), T = (r) => turn(r.map((q) => ({ ...q, u: q.u * K, v: q.v * K })), a, cx, cy), L = (u, v, h) => P(cx + (u * c - v * s) * K, cy + (u * s + v * c) * K, z + h * K);
    const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z + z0 * K), ...ringAt(P, T(top), z + z1 * K)])), crease: open(ringAt(P, run(T(inner), front), z + z1 * K)) });
    const wheel = (u, v, r) => poly(circ(r, 24).map((q) => L(u + q.u, v, 4.8 + q.v)));
    const side = c - s > 0 ? 1 : -1, nose = c + s > 0 ? 1 : -1, sideOn = Math.abs(c - s), noseOn = Math.abs(c + s);
    far.setAttribute("d", [-15, 15].map((u) => wheel(u, -side * 8, 4.8)).join(""));
    taper(body, FOOT, SILL, IN, 3.4, 12);
    near.setAttribute("d", sideOn > 0.1 ? [-15, 15].map((u) => wheel(u, side * 11, 4.8)).join("") : "");
    hubs.setAttribute("d", sideOn > 0.1 ? [-15, 15].map((u) => wheel(u, side * 11, 2.4)).join("") : "");
    taper(cabin, C0, C1, C2, 12, 20);
    // a pane: corners given as [along the face, t up it]
    const onSide = (u, t) => L(lerp(u, u * 0.62 - 2.8, t), side * lerp(9.4, 7.4, t), 12 + 8 * t);
    const onNose = (v, t) => L(nose > 0 ? lerp(12, 3, t) : lerp(-19, -13, t), v * lerp(1, 0.82, t), 12 + 8 * t);
    let d = "";
    if (sideOn > 0.25) d += poly([onSide(-14, 0.14), onSide(-4.6, 0.14), onSide(-4.6, 0.84), onSide(-12, 0.84)]) + poly([onSide(-2.6, 0.14), onSide(8.4, 0.14), onSide(6, 0.84), onSide(-2.6, 0.84)]) + seg(L(-4, side * 11, 4), L(-4, side * 10.6, 10.6));
    if (noseOn > 0.25) d += poly([onNose(-7.4, 0.14), onNose(7.4, 0.14), onNose(6.6, 0.84), onNose(-6.6, 0.84)]);
    glass.setAttribute("d", d);
    lamps.setAttribute("d", noseOn > 0.25 ? [-5.6, 5.6].map((v) => poly(circ(1.5, 14).map((q) => L(nose * 24.8, v + q.u * 1.2, 8.4 + q.v)))).join("") : "");
    return body;
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -4, H + 4], [W, -4, 0], [-4, W, 0], [W, W, -4], [W, -4, H], [-4, W, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(g, -4, -4, W, W, -4, 0, 3, 1.2);
  // the glazed walls: one frame each, tall panes between the mullions, a low rail
  for (const k of [0, 1]) {
    const Q = (a, z) => (k ? P(a, 0, z) : P(0, a, z));
    line(g, poly([Q(0, 0), Q(W, 0), Q(W, H), Q(0, H)]), "sil");
    let d = "";
    for (let i = 0; i < 4; i++) d += poly([Q(i * 27 + 1.6, 2), Q(i * 27 + 25.4, 2), Q(i * 27 + 25.4, H), Q(i * 27 + 1.6, H)]);
    line(g, d);
  }
  // the roof: a thin plate along both walls, cut back in a curve over the car
  const roof = [[-4, -4], [W, -4], [W, 8]];
  for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; roof.push([u * u * W + 2 * u * t * 12 + t * t * 8, u * u * 8 + 2 * u * t * 12 + t * t * W]); }
  roof.push([-4, W]);
  for (const z of [H, H + 4]) line(g, poly(roof.map(([x, y]) => P(x, y, z))), "sil");

  line(g, seg(P(W, -4, H), P(W, -4, H + 4)) + seg(P(-4, W, H), P(-4, W, H + 4)), "nf sil");

  // a desk by the left wall, a plant by the right one
  box(g, 8, 84, 20, 104, 0, 13, 2, 0.9);
  put(solid(g), prism(P, front, disc(95, 13, 5.5, 32), disc(95, 13, 4.5, 32), 0, 9));
  for (const [dx, dy, h] of [[-5, 5, 24], [5, -5, 23], [0, 0, 30]]) {
    const a = P(95, 13, 9), b = P(95 + dx, 13 + dy, 9 + h), m = P(95 + dx * 0.5, 13 + dy * 0.5, 9 + h * 0.55);
    line(g, `M${a[0]} ${a[1]}Q${m[0] - 6} ${m[1]} ${b[0]} ${b[1]}Q${m[0] + 6} ${m[1]} ${a[0]} ${a[1]}Z`, "sil");
  }

  // the turntable and its car
  put(solid(g), prism(P, front, disc(CX, CY, R), disc(CX, CY, R - 2), 0, 4));
  const ticks = line(g, ""), pose = car(mk("g", {}, g), P, front);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, body = null;
  function draw(a) {
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let d = "";
    for (let k = 0; k < 24; k++) { const t = a + (k / 24) * Math.PI * 2, r = k % 6 ? R - 6 : R - 9; d += seg(P(CX + r * Math.cos(t), CY + r * Math.sin(t), 4), P(CX + (R - 3.4) * Math.cos(t), CY + (R - 3.4) * Math.sin(t), 4)); }
    ticks.setAttribute("d", d);
    body = pose(CX, CY, 4, a);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 4); t = Math.hypot(x - CX, y - CY) < 5 ? sp.t : Math.atan2(y - CY, x - CX); }
    sp.t += t - sp.t - Math.PI * 2 * Math.round((t - sp.t) / (Math.PI * 2));
    const deg = Math.round(((sp.t - REST) * 180) / Math.PI);
    read.textContent = p ? (((deg % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  body.sil.classList.add("hi");
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "carshowroom",
  means: "A glazed car showroom: the turntable swings the car round until its nose faces the pointer.",
  rules: [1, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[288, 236], [200, 270], [90, 211], null],
  mount,
});
