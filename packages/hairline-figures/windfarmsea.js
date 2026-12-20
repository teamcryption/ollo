/**
 * Offshore wind farm: three turbines standing in a block of sea on thick
 * foundations, with a substation on its jacket and a service boat. The
 * pointer is where the wind comes from: every nacelle yaws to face it and the
 * blades roll round as it turns, the nearest rotor is bright, and the boat
 * sails along to be near. At rest the
 * three look out to the near left, each a little apart. The slider is how
 * quickly they follow (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle per turbine);
 * the hit is on the sea's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 122, TOWER = 62, RB = 31, TAU = Math.PI * 2;
const SITES = [[46, 42, 1.0, 0.5], [20, 92, 1.25, 1.35], [98, 18, 0.8, 0.95]];
const BLADE = fillet([[2, -1.1], [7, -1.6], [RB, -0.4], [RB + 0.6, 0.2], [RB - 1, 0.7], [8, 4.2], [2, 1.4]], [0.4, 0.8, 0.3, 0.3, 0.4, 1, 0.4], 3);
const wrap = (a) => a - TAU * Math.round(a / TAU);
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[0, W, -16], [W, 0, -16], [W, W, -16], [46, 42, TOWER + RB + 12]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { class: cls, d }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9, p = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(p), prism(P, front, a, i, z0, z1)); };
  const cone = (x, y, r0, r1, z0, z1) => line(poly(hull([...disc(x, y, r0), ...disc(x, y, r1)].map((q, i) => P(q.u, q.v, i < 32 ? z0 : z1)))), "sil");

  // the sea: a bed under a block of water, with short swells on top
  box(0, 0, W, W, -16, -11, 5, 1.4);
  box(0, 0, W, W, -11, 0, 5, 1.4);
  const swell = (x, y, n = 2) => open(Array.from({ length: n * 10 + 1 }, (_, i) => { const t = i / 10; return P(x + t * 9, y - t * 9 + 2.2 * Math.sin(t * TAU), 0); }));
  line([[12, 30], [62, 16], [12, 62], [60, 66], [26, 114], [104, 54], [84, 112], [78, 38]].map(([x, y]) => swell(x, y)).join(""));

  const opts = () => ({ k: 100 * value, c: 18 * Math.sqrt(value) });
  const units = SITES.map(([x, y, yaw, roll], k) => {
    line(poly(disc(x, y, 7.5).map((q) => P(q.u, q.v, 0))));
    cone(x, y, 4.2, 4.2, 0, 11);
    put(solid(g), prism(P, front, disc(x, y, 6.4), disc(x, y, 5.4), 11, 13));
    cone(x, y, 3, 1.7, 13, 13 + TOWER - 2);
    const head = mk("g", {}, g), nac = line("", "sil", head), rotor = mk("g", {}, head);
    const blades = [0, 1, 2].map(() => line("", "sil", rotor)), nose = line("", "sil", rotor);
    return { k, x, y, z: 13 + TOWER, yaw: (yaw * Math.PI) / 2, roll, nac, rotor, blades, nose, sp: spring((yaw * Math.PI) / 2, opts()), drawn: NaN, facingUs: null };
  });

  // the substation: a braced jacket, two decks, a crane and a round landing pad
  const X = 82, Y = 72, LX = 26, LY = 22;
  for (const [x, y] of [[X, Y], [X + LX, Y], [X, Y + LY], [X + LX, Y + LY]]) cone(x, y, 1.5, 1.5, 0, 15);
  line(seg(P(X, Y + LY, 1), P(X + LX, Y + LY, 14)) + seg(P(X, Y + LY, 14), P(X + LX, Y + LY, 1)) + seg(P(X + LX, Y + LY, 1), P(X + LX, Y, 14)) + seg(P(X + LX, Y + LY, 14), P(X + LX, Y, 1)), "nf");
  box(X - 4, Y - 4, X + LX + 4, Y + LY + 4, 15, 18, 2, 1);
  box(X - 1, Y - 1, X + LX + 1, Y + LY + 1, 18, 28, 1.6, 1);
  line([4, 11, 18].map((o) => poly([[o, 20.5], [o + 4.5, 20.5], [o + 4.5, 25.5], [o, 25.5]].map(([u, z]) => P(X + u, Y + LY + 1, z)))).join(""));
  put(solid(g), prism(P, front, disc(X + 12, Y + 11, 11, 40), disc(X + 12, Y + 11, 9.4, 40), 28, 30.5));

  // the service boat: a pointed hull, a wheelhouse and a mast
  const bx = 46, by = 110, boat = mk("g", {}, g), sail = spring(0, opts());
  const HULL = fillet([[-15, -5.5], [5, -5.5], [16, 0], [5, 5.5], [-15, 5.5]], [1.5, 6, 1.5, 6, 1.5], 5);
  const hr = (k, z) => HULL.map(([u, v]) => P(bx + u * k, by + v * k, z));
  line(poly(hull([...hr(0.86, 0), ...hr(1, 7)])), "sil", boat);
  line(poly(hr(0.86, 7)), "nf lo", boat);
  box(bx - 8, by - 3.6, bx + 2, by + 3.6, 7, 14, 1.4, 0.8, boat);
  line(seg(P(bx - 4, by, 14), P(bx - 4, by, 21)), "nf sil", boat);

  function draw(u) {
    const a = u.sp.x;
    if (Math.abs(a - u.drawn) < 1e-4) return;
    u.drawn = a;
    const F = [Math.cos(a), Math.sin(a)], U = [-F[1], F[0]], us = F[0] + F[1] > 0;
    const at = (d, c, z) => P(u.x + F[0] * d + U[0] * c, u.y + F[1] * d + U[1] * c, u.z + z);
    const ring = (d, r) => circ(r, 24).map((q) => at(d, q.u, q.v));
    u.nac.setAttribute("d", poly(hull([...ring(-8, 2.4), ...ring(4, 3)])));
    u.nose.setAttribute("d", poly(hull([...ring(4.4, 2.8), ...ring(8, 0.9)])));
    u.blades.forEach((el, i) => {
      const t = u.roll + (a - u.yaw) * 1.8 + (i * TAU) / 3, c = Math.cos(t), s = Math.sin(t);
      el.setAttribute("d", poly(BLADE.map(([r, w]) => at(5.4, r * c - w * s, r * s + w * c))));
    });
    if (us !== u.facingUs) { u.facingUs = us; if (us) u.rotor.before(u.nac); else u.rotor.after(u.nac); }
  }
  let sailed = NaN;
  function steer() {
    if (Math.abs(sail.x - sailed) < 1e-2) return;
    sailed = sail.x;
    const a = P(0, 0, 0), b = P(sailed, 0, 0);
    boat.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { let m = stepS(sail, dt); steer(); for (const u of units) { if (stepS(u.sp, dt)) m = true; draw(u); } return m; });
  bag.add(B.unregister);

  function aim(p) {
    let near = units[0], deg = 0;
    sail.t = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = (u) => Math.hypot(x - u.x, y - u.y);
      sail.t = clamp(x - bx, -24, 56);
      near = units.reduce((a, b) => (d(b) < d(a) ? b : a));
      for (const u of units) if (d(u) > 4) u.sp.t += wrap(Math.atan2(y - u.y, x - u.x) - u.sp.t);
      deg = Math.round((wrap(near.sp.t) * 360) / TAU + 360) % 360;
    } else for (const u of units) u.sp.t += wrap(u.yaw - u.sp.t);
    for (const u of units) for (const el of [...u.blades, u.nose]) el.classList.toggle("hi", u === near);
    read.textContent = p ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  units.forEach(draw);
  aim(null);
  return { set: (v) => { for (const s of [sail, ...units.map((u) => u.sp)]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "windfarmsea",
  means: "An offshore wind farm: three turbines in the sea yaw to face the pointer, and the service boat sails along.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[257, 230], [71, 203], [329, 203], null],
  mount,
});
