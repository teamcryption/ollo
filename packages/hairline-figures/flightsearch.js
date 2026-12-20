/**
 * Flight search: a globe on a stand with a route arching over it from pin to
 * pin, an airliner on the route, and a magnifier lying beside with the
 * destination pin in its lens. The pointer's side to side is how far along
 * the plane has flown, and the globe turns under it the other way. At rest
 * the plane is a third of the way, bright. The slider is how far the globe turns.
 *
 * The pattern: one continuous value (a spring); the hit is the pointer's
 * screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.72, GX = 42, GY = 42, GZ = 55, R = 37, REST = 0.34, B0 = 5, KM = 11600;
const V = [0.6124, 0.6124, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sph = (lon, lat) => [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))];
// land as [lon, lat] outlines, lon measured from the side facing the viewer
const LAND = [
  [[-62, 64], [-36, 68], [-12, 62], [-10, 52], [-24, 44], [-26, 34], [-36, 28], [-46, 36], [-52, 48], [-66, 54]],
  [[-32, 22], [-20, 22], [-8, 10], [-4, -4], [-14, -14], [-16, -30], [-24, -44], [-29, -30], [-30, -12], [-40, 2], [-38, 14]],
  [[14, 60], [48, 64], [78, 54], [66, 34], [46, 26], [34, 38], [16, 42]],
  [[6, 28], [20, 30], [36, 26], [48, 10], [38, 2], [38, -14], [28, -32], [20, -28], [18, -8], [6, 0], [0, 12]],
  [[60, -8], [82, -10], [84, -28], [62, -30]],
  [[-100, 40], [-76, 44], [-72, 22], [-90, 10], [-106, 20]],
];
const FROM = sph(45 + 62, 18), TO = sph(45 - 62, 24);
const PLANE = [[15, 0], [12, 2.2], [4, 2.5], [-3, 15], [-7, 15], [-4, 2.4], [-11, 1.9], [-14, 6.5], [-17, 6.5], [-15.5, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 84, 0], [126, 0, 0], [126, 84, 0], [GX - 8, GY - 8, GZ + R + 20]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const disc = (x, y, r, n) => circ(r, n || 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (x, y, r, b, z0, z1, n) => { const s = solid(g); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };
  const on = (n, r) => P(GX + n[0] * r, GY + n[1] * r, GZ + n[2] * r);

  const slab = solid(g);
  put(slab, prism(P, front, rrect(0, 0, 126, 84, 16, 12), rrect(1.6, 1.6, 124.4, 82.4, 14.4, 12), 0, B0));
  // the stand and the ball
  drum(GX, GY, 21, 1.8, B0, B0 + 4, 48);
  drum(GX, GY, 5, 1, B0 + 4, GZ - R + 3, 24);
  const [ox, oy] = P(GX, GY, GZ);
  mk("path", { class: "sil", d: poly(circ(R * S, 72).map((q) => [ox + q.u, oy + q.v])) }, g);
  const net = mk("path", { class: "nf lo" }, g), land = mk("path", {}, g);

  // a point on the far side slides to the ball's edge, so land meets the limb
  const limb = (n) => { const d = dot3(n, V); return d >= 0 ? n : unit(n.map((v, i) => v - d * V[i])); };
  function drawBall(a) {
    let d = "";
    const line = (f) => {
      let part = [];
      for (let i = 0; i <= 48; i++) {
        const n = f(i / 48);
        if (dot3(n, V) > 0) part.push(on(n, R));
        else { if (part.length > 1) d += open(part); part = []; }
      }
      if (part.length > 1) d += open(part);
    };
    for (const lat of [-30, 0, 30, 60]) line((t) => sph(225 + t * 360, lat));
    for (let m = 0; m < 12; m++) line((t) => sph(45 + a + m * 30, -80 + t * 160));
    net.setAttribute("d", d);
    let l = "";
    for (const shape of LAND) {
      if (shape.every(([lon, lat]) => dot3(sph(45 + lon + a, lat), V) < 0.05)) continue;
      const soft = fillet(shape, shape.map(() => 5), 5);
      l += poly(soft.map(([lon, lat]) => on(limb(sph(45 + lon + a, lat)), R)));
    }
    land.setAttribute("d", l);
  }

  // the route: a great circle between two pins, arching off the ball
  const om = Math.acos(dot3(FROM, TO));
  const along = (t) => {
    const a = Math.sin((1 - t) * om) / Math.sin(om), b = Math.sin(t * om) / Math.sin(om), h = R + 1 + 13 * Math.sin(Math.PI * t);
    return FROM.map((v, i) => (a * v + b * TO[i]) * h);
  };
  const at = (p) => P(GX + p[0], GY + p[1], GZ + p[2]);
  const ahead = mk("path", { class: "nf dash" }, g), flown = mk("path", { class: "nf sil" }, g);
  for (const n of [FROM, TO]) {
    const [x, y] = on(n, R + 1);
    mk("path", { class: "sil", d: poly(circ(3.4 * S, 20).map((q) => [x + q.u, y + q.v])) }, g);
    mk("path", { class: "nf lo", d: poly(circ(1.4 * S, 14).map((q) => [x + q.u, y + q.v])) }, g);
  }
  const body = mk("path", { class: "sil" }, g), fin = mk("path", { class: "sil" }, g);
  function drawPlane(t) {
    const run = (a, b) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(at(along(lerp(a, b, i / 40)))); return open(pts); };
    flown.setAttribute("d", run(0, t));
    ahead.setAttribute("d", run(t, 1));
    const p = along(t), q = along(t + 0.01), f = unit(q.map((v, i) => v - p[i])), s = unit(cross(unit(p), f)), n = cross(f, s);
    const put3 = ([a, b, c]) => at(p.map((v, i) => v + f[i] * a + s[i] * b + n[i] * (c || 0)));
    const whole = PLANE.concat(PLANE.slice(1, -1).reverse().map(([a, b]) => [a, -b]));
    body.setAttribute("d", poly(fillet(whole.map(put3), whole.map((_, i) => (i ? 1.4 : 3)), 3)));
    fin.setAttribute("d", poly([[-9, 0, 0], [-14, 0, 8], [-17, 0, 8], [-15.5, 0, 0]].map(put3)));
  }

  // the magnifier lying on the slab, the destination pin standing in its lens
  const LX = 101, LY = 28;
  const [hr, hi] = rings(LX - 4.5, LY + 25, LX + 4.5, LY + 52, 4, 1.2), [nr, ni] = rings(LX - 2.4, LY + 16, LX + 2.4, LY + 28, 1, 0.6);
  put(solid(g), prism(P, front, nr, ni, B0, B0 + 3.4));
  const grip = solid(g);
  put(grip, prism(P, front, hr, hi, B0, B0 + 5));
  drum(LX, LY, 20, 1.2, B0, B0 + 5, 56);
  mk("path", { d: poly(ringAt(P, disc(LX, LY, 15.5, 48), B0 + 5)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, disc(LX, LY, 12, 48).slice(26, 35), B0 + 5)) }, g);
  const [tx, ty] = P(LX, LY, B0 + 23);
  mk("path", { class: "sil", d: poly(hull(circ(6.5 * S, 32).map((q) => [tx + q.u, ty + q.v]).concat([P(LX, LY, B0 + 5)]))) }, g);
  mk("path", { class: "nf lo", d: poly(circ(2.6 * S, 20).map((q) => [tx + q.u, ty + q.v])) }, g);

  const sp = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt), key = sp.x + turn * 10;
    if (key !== last) { last = key; drawBall((sp.x - 0.5) * turn); drawPlane(clamp(sp.x, 0.02, 0.98)); }
    return moving;
  });
  bag.add(B.unregister);
  body.classList.add("hi");
  fin.classList.add("hi");

  const xa = at(along(0))[0], xb = at(along(1))[0];
  function aim(p) {
    const t = p ? clamp((p[0] - xa) / (xb - xa), 0.08, 0.92) : REST;
    sp.t = t;
    read.textContent = p ? Math.round((t * KM) / 100) * 100 + " km" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turn = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "flightsearch",
  means: "A globe with a route arching over it: the plane flies to where the pointer is while the globe turns beneath, a magnifier beside.",
  rules: [1, 3, 5, 8],
  range: [20, 60, 100],
  tour: [[135, 120], [200, 110], [170, 130], null],
  mount,
});
