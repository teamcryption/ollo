/**
 * Esports arena: a stage with two team desks facing each other, three players
 * and three monitors at each, and a cube of four giant screens hung from a
 * truss over the middle. The pointer walks round the stage and the cube comes
 * down and turns one screen to face it; the ring of lights on the floor turns with it, and
 * the players nearest lean in. At rest the cube hangs a little off square.
 * The slider is how heavily the cube follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the stage's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const { fillet } = HL;
const S = 1.72, L = 110, W = 96, CX = L / 2, CY = W / 2, Q = 20, Z0 = 44, Z1 = 76, TOP = 92, REST = 62;

/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.6) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 24), x, y), z0).concat(ringAt(P, sh(circ(b, 24), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 24), x, y), front), z1)) : "",
  });
  /** An ellipse standing up to the viewer, round a screen point. */
  const oval = ([cx, cy], rx, ry = rx, t = 0) => poly(Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2, u = rx * S * Math.cos(a), v = ry * S * Math.sin(a);
    return [cx + u * Math.cos(t) - v * Math.sin(t), cy + u * Math.sin(t) + v * Math.cos(t)];
  }));
  const person = (par) => ({ body: solid(par), head: path(par, "sil") });
  const stand = (p, x, y, z, h, r) => { put(p.body, cone(x, y, r * 0.6, r, z, z + h)); p.head.setAttribute("d", oval(P(x, y, z + h + r * 0.8), r * 0.85)); };
  return { line, shape, path, box, cone, oval, person, stand };
}
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let over = null, last = "", turn = REST;
  const C = Cam(45, 0.5, S);
  fit(C, [[-8, -8, -9], [L + 8, W + 8, -9], [L + 8, -8, -9], [-8, W + 8, -9], [CX, -4, TOP + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, oval, person, stand } = kit(P, front, S);

  box(g, -8, -8, L + 8, W + 8, -9, -5, 12, 1.4);
  box(g, 0, 0, L, W, -5, 0, 8, 1.4);
  const floor = path(g, "nf lo"), ring = path(g, "nf");

  // a truss tower: two rails and the lattice between them
  const tower = (par, y) => {
    box(par, CX - 6, y - 5, CX + 6, y + 5, 0, 2.5, 1.2, 0.7);
    box(par, CX - 2.6, y - 2.6, CX + 2.6, y + 2.6, 2.5, TOP, 0.8, 0.6);
    let d = "", e = "";
    for (let z = 5, k = 0; z < TOP - 8; z += 8, k++) { const a = k % 2 ? 2 : -2; d += line([CX + a, y + 2.6, z], [CX - a, y + 2.6, z + 8]); e += line([CX + 2.6, y + a, z], [CX + 2.6, y - a, z + 8]); }
    path(par, "nf lo", d + e);
  };
  tower(g, 1);

  // a team: its desk and monitors, the players behind it
  const team = (x, s) => {
    const a = mk("g", {}, g), seats = mk("g", {}, a), desk = mk("g", {}, a), men = [];
    if (s < 0) a.append(desk, seats);
    box(desk, x - 5, 12, x + 5, W - 12, 0, 11, 1.6, 0.8);
    if (s > 0) path(desk, "nf", [24, CY, W - 24].map((y) => shape([x + 5, y - 7, 2.5], [x + 5, y + 7, 2.5], [x + 5, y + 7, 8.5], [x + 5, y - 7, 8.5])).join(""));
    for (const y of [24, CY, W - 24]) {
      const m = x + 2 * s, e = solid(desk);
      put(e, prism(P, front, ...rings(m - 1.2, y - 7.5, m + 1.2, y + 7.5, 0.6, 0.4), 13.5, 23));
      if (s < 0) path(desk, "nf lo", shape([m + 1.2, y - 6, 15], [m + 1.2, y + 6, 15], [m + 1.2, y + 6, 21.5], [m + 1.2, y - 6, 21.5]));
      const q = mk("g", {}, seats), px = x - 13 * s;
      const chair = () => box(q, px - 5.5 * s - 1.3, y - 4.5, px - 5.5 * s + 1.3, y + 4.5, 3, 21, 1.2, 0.7);
      if (s > 0) chair();
      const who = person(q), set = path(q, "nf");
      if (s < 0) chair();
      men.push({ x: px, y, s, who, set, sp: spring(0), last: NaN });
    }
    return men;
  };
  const men = [...team(26, 1), ...team(L - 26, -1)];

  const cube = mk("g", {}, g), cables = path(cube, "nf"), body = solid(cube), faces = path(cube, "nf"), art = path(cube, "nf lo"), lit = path(cube, "nf hi");
  box(g, CX - 2.6, -1, CX + 2.6, W + 1, TOP, TOP + 5, 0.8, 0.6);
  let lat = "";
  for (let y = 2, k = 0; y < W - 4; y += 8, k++) lat += line([CX + 2.6, y, TOP + (k % 2 ? 0.8 : 4.2)], [CX + 2.6, y + 8, TOP + (k % 2 ? 4.2 : 0.8)]);
  path(g, "nf lo", lat);
  tower(g, W - 1);

  /** What each screen shows, in its own face: u across and v up, both 0 to 1. */
  const box4 = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d], [a, b]];
  const dial = (u, v, r) => Array.from({ length: 25 }, (_, i) => [u + r * Math.cos(i / 24 * 6.2832), v + r * 1.35 * Math.sin(i / 24 * 6.2832)]);
  const ART = [
    [[[0.12, 0.2], [0.3, 0.62], [0.42, 0.42], [0.6, 0.78], [0.88, 0.2], [0.12, 0.2]], dial(0.8, 0.76, 0.06)],
    [dial(0.28, 0.6, 0.1), dial(0.72, 0.6, 0.1), [[0.13, 0.2], [0.2, 0.42], [0.36, 0.42], [0.43, 0.2]], [[0.57, 0.2], [0.64, 0.42], [0.8, 0.42], [0.87, 0.2]], [[0.5, 0.18], [0.5, 0.84]]],
    [dial(0.5, 0.5, 0.25), dial(0.5, 0.5, 0.12), [[0.5, 0.08], [0.5, 0.92]], [[0.16, 0.5], [0.84, 0.5]]],
    [box4(0.14, 0.18, 0.26, 0.46), box4(0.34, 0.18, 0.46, 0.8), box4(0.54, 0.18, 0.66, 0.62), box4(0.74, 0.18, 0.86, 0.36)],
  ];
  const low = spring(0), ang = spring(REST, { k: 100 / value, c: 18 / Math.sqrt(value) });
  function draw() {
    const a0 = ang.x, z0 = Z0 + 3 - low.x, z1 = Z1 + 3 - low.x, key = a0.toFixed(2) + "," + low.x.toFixed(2);
    if (key === last) return;
    last = key;
    const at = (a, r, z) => [CX + r * Math.cos(rad(a)), CY + r * Math.sin(rad(a)), z], R2 = Q * Math.SQRT2;
    const foot = [45, 135, 225, 315].map((d) => at(a0 + d, R2, 0)), ringZ = (z) => foot.map((p) => P(p[0], p[1], z));
    const round = (pts) => fillet(pts, pts.map(() => 2.5));
    body.sil.setAttribute("d", poly(round(hull(ringZ(z0).concat(ringZ(z1))))));
    let f = "", d = "", hi = "";
    for (let i = 0; i < 4; i++) {
      const a = a0 + i * 90, see = Math.cos(rad(a - 45));
      if (see < 0.06) continue;
      const nx = Math.cos(rad(a)), ny = Math.sin(rad(a)), on = (u, v) => [CX + nx * Q + ny * Q * (2 * u - 1) * 0.9, CY + ny * Q - nx * Q * (2 * u - 1) * 0.9, lerp(z0 + 2.5, z1 - 2.5, v)];
      const frame = shape(on(0, 0), on(1, 0), on(1, 1), on(0, 1));
      if (i === 0) hi = frame; else f += frame;
      d += ART[i].map((l) => line(...l.map(([u, v]) => on(u, v)))).join("");
    }
    body.cr.setAttribute("d", poly(ringZ(z1)));
    faces.setAttribute("d", f); art.setAttribute("d", d); lit.setAttribute("d", hi);
    cables.setAttribute("d", foot.map((p) => line([lerp(CX, p[0], 0.75), lerp(CY, p[1], 0.75), z1], [CX, lerp(CY, p[1], 0.3), TOP])).join(""));
    let ticks = "", fl = shape(...circ(25, 64).map((q) => [CX + q.u, CY + q.v, 0]));
    for (let k = 0; k < 12; k++) ticks += line(at(a0 + k * 30, k ? 19 : 8, 0), at(a0 + k * 30, 22.5, 0));
    floor.setAttribute("d", fl + shape(...foot.map((p) => [lerp(CX, p[0], 0.42), lerp(CY, p[1], 0.42), 0]))); ring.setAttribute("d", ticks);
    if (!hi) lit.setAttribute("d", line(at(a0, 8, 0), at(a0, 22.5, 0))); // its screen faces away: the pointer's mark on the floor is lit instead
  }
  const B = register(stage, (dt) => {
    const a = stepS(ang, dt), b = stepS(low, dt);
    let m = a || b;
    draw();
    for (const q of men) {
      if (stepS(q.sp, dt)) m = true;
      if (Math.abs(q.sp.x - q.last) < 0.01) continue;
      q.last = q.sp.x;
      const x = q.x + q.s * q.sp.x * 0.35, h = 17 + q.sp.x;
      stand(q.who, x, q.y, 0, h, 3.8);
      const c = P(x, q.y, h + 3), r = 3.9 * S;
      q.set.setAttribute("d", open(Array.from({ length: 13 }, (_, i) => [c[0] - r * Math.cos(i / 12 * Math.PI), c[1] - r * Math.sin(i / 12 * Math.PI)])));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    // a whole number of turns is added so the cube always takes the short way round
    const a = over ? Math.atan2(over[1] - CY, over[0] - CX) * 180 / Math.PI : REST;
    turn = a + 360 * Math.round((turn - a) / 360);
    ang.t = turn; low.t = over ? 9 : 0;
    for (const q of men) q.sp.t = over ? 9 * clamp(1.1 - Math.hypot(q.x - over[0], q.y - over[1]) / 46, 0, 1) : q.x < CX && q.y === CY ? 5 : 0;
    read.textContent = over ? ((Math.round(a) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -70 || y < -70 || x > L + 22 || y > W + 22 ? null : [x, y]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { ang.k = 100 / v; ang.c = 18 / Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "esportsarena",
  means: "An esports stage: two teams face each other under a cube of giant screens that turns one screen toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 2.4],
  tour: [[277, 228], [200, 275], [110, 215], null],
  mount,
});
