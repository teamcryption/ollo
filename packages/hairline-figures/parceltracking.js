/**
 * Parcel tracking: a route board with a raised road winding from a depot to a
 * front door, and a parcel riding along it. The parcel goes to the place on
 * the road nearest the pointer; each stop it has passed stands its pin up,
 * and the pins still to come lie low. At rest it is well on its way, bright. The
 * slider is how tall a passed pin stands.
 *
 * The pattern: one continuous number, the distance along a path, on a spring;
 * the hit is on the board's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const KM = 12, REST = 0.69, RW = 7, RZ = 2, A = 10, HB = 17;
const WAY = [[-38, -38], [42, -38], [42, 2], [-40, 2], [-40, 40], [24, 40]];
const PINS = [{ x: 14, y: -20, at: 0.2 }, { x: 58, y: -14, at: 0.38 }, { x: 2, y: 20, at: 0.6 }, { x: -56, y: 24, at: 0.78 }];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tall = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-66, -56, -6], [66, 56, -6], [66, -56, -6], [-66, 56, -6], [-52, -50, 40], [58, -14, 44]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 1.5, b = 1.2) => {
    const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const line = (d, parent = g, cls = "nf lo") => mk("path", { class: cls, d }, parent);

  // the board, and the road on it: one ribbon with round bends
  box(g, -66, -56, 66, 56, -6, 0, 7, 1.8);
  const off = (w) => {                       // the way, pushed w to its left
    const n = WAY.length, D = (i) => { const a = WAY[i], b = WAY[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    return WAY.map((p, i) => {
      const u = D(Math.max(0, i - 1)), v = D(Math.min(n - 2, i)), k = i && i < n - 1 ? 1 : 0.5;
      return [p[0] + w * k * (u[1] + v[1]), p[1] - w * k * (u[0] + v[0])];
    });
  };
  const turn = (i, w) => { const u = WAY[i - 1], p = WAY[i], v = WAY[i + 1]; return 13 - w * Math.sign((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0])) * -1; };
  const ribbon = (w) => fillet(off(w).concat(off(-w).reverse()), [2, ...[1, 2, 3, 4].map((i) => turn(i, w)), 2, 2, ...[4, 3, 2, 1].map((i) => turn(i, -w)), 2], 8);
  const road = ribbon(RW);
  line(poly(road.map(([x, y]) => P(x, y, 0))), g, "");
  line(poly(road.map(([x, y]) => P(x, y, RZ))), g, "sil");
  // the middle of the road, and the distance along it
  const ctr = fillet(WAY, [0, 13, 13, 13, 13, 0], 10), run = [0];
  for (let i = 1; i < ctr.length; i++) run.push(run[i - 1] + Math.hypot(ctr[i][0] - ctr[i - 1][0], ctr[i][1] - ctr[i - 1][1]));
  const LEN = run[run.length - 1];
  const along = (t) => {
    const s = clamp(t, 0, 1) * LEN;
    let i = 1;
    while (i < run.length - 1 && run[i] < s) i++;
    const f = run[i] === run[i - 1] ? 0 : (s - run[i - 1]) / (run[i] - run[i - 1]);
    return [lerp(ctr[i - 1][0], ctr[i][0], f), lerp(ctr[i - 1][1], ctr[i][1], f)];
  };
  line(open(ctr.map(([x, y]) => P(x, y, RZ))), g, "dash nf");

  // the depot at the start: a low hall with its roller door on the road
  const things = [];
  const add = (x, y) => { const el = mk("g", {}, g), o = { d: x + y, el }; things.push(o); return o; };
  const depot = add(-60, -38).el;
  box(depot, -63, -53, -42, -23, 0, 27, 1.5, 1.4);
  let d = open([P(-42, -47, 0), P(-42, -47, 19), P(-42, -29, 19), P(-42, -29, 0)]);
  for (const z of [5, 10, 15]) d += seg(P(-42, -47, z), P(-42, -29, z));
  line(d, depot);
  // the house at the end, its door on the road
  const home = add(46, 40).el, gab = (x) => [[27, 0], [53, 0], [53, 18], [40, 31], [27, 18]].map(([y, z]) => P(x, y, z));
  line(poly(hull(gab(38).concat(gab(60)))), home, "sil");
  line(poly(gab(60)), home);
  const roof = (y0, z0, y1, z1) => poly(fillet([[36, y0, z0], [62, y0, z0], [62, y1, z1], [36, y1, z1]].map(([x, y, z]) => P(x, y, z)), [1.5, 1.5, 1.5, 1.5], 3));
  line(roof(40, 32.5, 56, 16.5), home, "sil");
  line(poly(fillet([[44, 0], [53, 0], [53, 12], [44, 12]], [0.5, 0.5, 1, 1], 3).map(([x, z]) => P(x, 53, z))), home);
  line(poly(fillet([[35, 6], [45, 6], [45, 16], [35, 16]], [1, 1, 1, 1], 3).map(([y, z]) => P(60, y, z))) + seg(P(60, 40, 6), P(60, 40, 16)), home);

  // the pins: a foot, a stem to a point, and a round head with its eye
  const pins = PINS.map((p) => {
    const o = add(p.x, p.y);
    line(poly(circ(5, 28).map((q) => P(p.x + q.u, p.y + q.v, 0))), o.el, "nf");
    return Object.assign(o, p, { body: line("", o.el, "sil"), eye: line("", o.el, "nf"), z: spring(0), last: NaN });
  });
  const cargo = add(0, 0), crate = solid(cargo.el), tape = line("", cargo.el);

  function drawPin(o) {
    if (o.z.x === o.last) return;
    o.last = o.z.x;
    const [x, y] = P(o.x, o.y, 0), h = lerp(13, 36 * tall, clamp(o.z.x, 0, 1.1)), r = lerp(8.5, 14, clamp(o.z.x, 0, 1.1)), cy = y - h * 1.5;
    const ring = (k) => circ(k, 40).map((q) => [x + q.u, cy + q.v]);
    o.body.setAttribute("d", poly(hull([[x, y]].concat(ring(r)))));
    o.eye.setAttribute("d", poly(ring(r * 0.42)));
  }
  let last = NaN, order = "";
  function drawCargo(t) {
    if (t === last) return;
    last = t;
    const [x, y] = along(lerp(0.075, 0.955, t)), [r, i] = rings(x - A, y - A, x + A, y + A, 1.5, 1.2), z1 = RZ + HB;
    put(crate, prism(P, front, r, i, RZ, z1));
    tape.setAttribute("d", [-2.4, 2.4].map((k) => open([P(x + k, y - A, z1), P(x + k, y + A, z1), P(x + k, y + A, z1 - 6)])).join(""));
    cargo.d = x + y;
    const sorted = [...things].sort((a, b) => a.d - b.d), key = sorted.map((o) => things.indexOf(o)).join();
    if (key !== order) { order = key; sorted.forEach((o) => g.append(o.el)); }
  }
  const go = spring(REST);
  const B = register(stage, (dt) => {
    let m = stepS(go, dt);
    drawCargo(clamp(go.x, 0, 1));
    for (const o of pins) { if (stepS(o.z, dt)) m = true; drawPin(o); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], RZ);
      let bd = Infinity;
      for (let i = 0; i <= 120; i++) { const q = along(i / 120), e = Math.hypot(q[0] - x, q[1] - y); if (e < bd) { bd = e; t = i / 120; } }
      t = clamp((t - 0.075) / 0.88, 0, 1);
    }
    go.t = t;
    pins.forEach((o) => { o.z.t = t >= o.at - 0.04 ? 1 : 0; });
    crate.sil.classList.add("hi");
    read.textContent = p ? (t * KM).toFixed(1) + " km" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tall = v; pins.forEach((o) => { o.last = NaN; }); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "parceltracking",
  means: "A route board from depot to front door: the parcel rides the road to the pointer, and each stop it passes stands its pin up.",
  rules: [1, 3, 5, 6],
  range: [0.75, 1, 1.15],
  tour: [[276, 172], [161, 216], [211, 139], null],
  mount,
});
