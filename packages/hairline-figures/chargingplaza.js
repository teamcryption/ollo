/**
 * EV charging plaza: three bays side by side, a charger at the head of each, a
 * car on its cable, and one solar canopy over the chargers. The bay under the
 * pointer charges fullest, the others less with distance, and the canopy tips
 * its panels down towards the viewer. At rest the canopy lies almost level and
 * the middle charger is bright. The slider is how quickly it all follows.
 *
 * The pattern: continuous levels with a falloff from the pointer (a spring per
 * bay, one for the canopy); the hit is on the ground, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 126, BAY = 40, X0 = 23, DEPTH = 96, HZ = 54, HY = 12, BACK = 26, FRONT = 24, CELLS = 7;
const LEVEL = [0.5, 0.67, 0.34], FAV = 1, TILT = [4, 34];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// a car at (cx, cy), its nose along angle a: body, cabin, glass, wheels, lamps
function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p), lamps = mk("path", { class: "lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-13, -7.4, 3, 7.4, 3), C2 = rrect(-12, -6.4, 2, 6.4, 2.2);
  return (cx, cy, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), T = (r) => turn(r, a, cx, cy), L = (u, v, h) => P(cx + u * c - v * s, cy + u * s + v * c, z + h);
    const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z + z0), ...ringAt(P, T(top), z + z1)])), crease: open(ringAt(P, run(T(inner), front), z + z1)) });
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
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, -12, 72], [W, -12, 72], [0, DEPTH, 0], [W, 0, 0], [W, DEPTH, -4], [0, -14, 60]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const opts = () => ({ k: 100 * value, c: 18 * Math.sqrt(value) });

  box(g, 0, 0, W, DEPTH, -4, 0, 4, 1.3);
  let d = "";
  for (let k = 0; k <= 3; k++) d += seg(P(X0 - 20 + k * BAY, 28, 0), P(X0 - 20 + k * BAY, DEPTH - 6, 0));
  line(g, d);
  for (const x of [8, W - 8]) box(g, x - 2, HY - 4, x + 2, HY, 0, HZ - 1, 1, 0.5);

  // a charger: a post with a screen, its level shown as a column of bars
  const bays = LEVEL.map((v, k) => {
    const x = X0 + k * BAY, post = box(g, x - 8, 8, x + 8, 17, 0, 32, 3, 1);
    line(g, poly(rrect(x - 5, 9, x + 5, 28, 1.6).map((q) => P(q.u, 17, q.v))));
    return { k, x, post, bar: line(g, "", ""), sp: spring(v, opts()), drawn: NaN };
  });
  const roof = line(g, "", "sil"), face = line(g, "", "sil"), grid = line(g, "");
  for (const b of bays) {
    // the cable from the charger's side, sagging to the car's nose
    const a = P(b.x + 8, 13, 20), e = P(b.x + 6, 33, 9), m = P(b.x + 15, 24, -4);
    line(g, `M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${e[0]} ${e[1]}`, "nf sil");
    car(mk("g", {}, g), P, front)(b.x, 59, 0, Math.PI / 2);
  }

  function level(b) {
    const v = b.sp.x;
    if (Math.abs(v - b.drawn) < 1e-3) return;
    b.drawn = v;
    let s = "";
    for (let i = 0; i < 6; i++) {
      const f = clamp(v * 6 - i, 0, 1);
      if (f > 0.12) s += poly(rrect(b.x - 3.6, 10.4 + i * 2.85, b.x + 3.6, 10.4 + i * 2.85 + 2 * f, 0.5).map((q) => P(q.u, 17, q.v)));
    }
    b.bar.setAttribute("d", s);
  }
  const sun = spring(0, opts());
  let tipped = NaN;
  function canopy(t) {
    if (Math.abs(t - tipped) < 1e-3) return;
    tipped = t;
    const a = (lerp(TILT[0], TILT[1], t) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const Q = (x, v, up) => P(x, HY - 2 + v * c + up * s, HZ - v * s + up * c);
    const plate = (up, i) => rrect(i, -BACK + i, W - i, FRONT - i, 2.5).map((q) => Q(q.u, q.v, up));
    roof.setAttribute("d", poly(hull([...plate(0, 0), ...plate(3, 0)])));
    face.setAttribute("d", poly(plate(3, 1.2)));
    let l = "";
    for (let i = 1; i < CELLS; i++) l += seg(Q((i * W) / CELLS, -BACK + 1.2, 3), Q((i * W) / CELLS, FRONT - 1.2, 3));
    for (let i = 1; i < 4; i++) l += seg(Q(1.2, lerp(-BACK, FRONT, i / 4), 3), Q(W - 1.2, lerp(-BACK, FRONT, i / 4), 3));
    grid.setAttribute("d", l);
  }
  const draw = () => { bays.forEach(level); canopy(sun.x); };
  const B = register(stage, (dt) => { let m = stepS(sun, dt); for (const b of bays) if (stepS(b.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let near = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), along = clamp(x, X0, X0 + 2 * BAY);
      near = bays[Math.round((along - X0) / BAY)];
      for (const b of bays) b.sp.t = clamp(1.04 - Math.abs(b.x - along) / 95, 0.12, 1);
      sun.t = clamp(1.25 - Math.max(0, Math.abs(y - 45) - 20) / 90, 0.45, 1);
    } else { bays.forEach((b, k) => { b.sp.t = LEVEL[k]; }); sun.t = 0; }
    for (const b of bays) b.post.sil.classList.toggle("hi", b === (near || bays[FAV]));
    read.textContent = near ? Math.round(near.sp.t * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { for (const s of [sun, ...bays.map((b) => b.sp)]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "chargingplaza",
  means: "An EV charging plaza: the bay under the pointer charges fullest and the solar canopy tips its panels to the sun.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[130, 205], [178, 228], [227, 252], null],
  mount,
});
