/**
 * Road trip map: a folded paper map standing in its creases, a road running
 * across all four panels past hills and a lake, three pins along it, and a
 * small car on the road. The pointer picks the nearest place on the road and
 * the car drives there, lighting the road behind it; the pins it comes close
 * to jump. At rest the car has just set off. The slider is how high pins jump.
 *
 * The pattern: a continuous aim on one number; the hit is the nearest point of
 * the fixed road on a fixed plane.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, open, poly, proj, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, N = 4, D = 84, LO = 2, HI = 13, REST = 0.17, KM = 480;
const zAt = (x) => { const f = clamp(x / W, 0, N), k = Math.min(N - 1, Math.floor(f)), t = f - k; return k % 2 ? lerp(HI, LO, t) : lerp(LO, HI, t); };
const road = (t) => { const x = 9 + t * 102; return [x, 44 + 19 * Math.sin(t * 6.6 + 2.5) * (0.75 + 0.25 * t)]; };
const PINS = [0.03, 0.55, 0.97];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let jump = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, 0, LO], [N * W, 0, LO], [0, D, LO - 2], [N * W, D, LO - 2], [10, 10, 36]], 200, 170);
  const P = proj(C);
  const on = (x, y, h = 0) => P(x, y, zAt(x) + h);
  const g = mk("g", {}, svg);

  // the sheet: its paper edge, then four panels, the outer corners rounded
  const folds = [0, 1, 2, 3, 4].map((k) => k * W);
  const edge = folds.map((x) => on(x, D)), under = folds.map((x) => on(x, D, -2.2)).reverse();
  mk("path", { class: "sil", d: poly(edge.concat(under)) }, g);
  mk("path", { class: "sil", d: poly([on(N * W, 0), on(N * W, D), on(N * W, D, -2.2), on(N * W, 0, -2.2)]) }, g);
  for (let k = 0; k < N; k++) {
    const a = k * W, b = a + W, l = k === 0 ? 6 : 0.4, r = k === N - 1 ? 6 : 0.4;
    mk("path", { class: "sil", d: poly(fillet([on(a, 0), on(b, 0), on(b, D), on(a, D)], [l, r, r, l], 5)) }, g);
  }
  // the lake: two shores on the second panel
  for (const [m, cls] of [[1, ""], [0.62, "nf lo"]]) {
    const pts = [];
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, q = m * (1 + 0.16 * Math.sin(2 * a + 1)); pts.push(on(45 + 9 * q * Math.cos(a), 66 + 11 * q * Math.sin(a), 0.2)); }
    mk("path", { class: cls, d: poly(pts) }, g);
  }

  // the road: a raised band, its far part a dashed centre line, the driven part bright
  const M = 120, mid = [], left = [], right = [];
  const dirAt = (t) => { const a = road(t - 0.004), b = road(t + 0.004), n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
  for (let i = 0; i <= M; i++) {
    const t = i / M, [x, y] = road(t), [dx, dy] = dirAt(t);
    mid.push([x, y]); left.push(on(x - dy * 4, y + dx * 4, 0.6)); right.push(on(x + dy * 4, y - dx * 4, 0.6));
  }
  mk("path", { d: poly(left.concat(right.slice().reverse())) }, g);
  mk("path", { class: "nf dash", d: open(mid.map(([x, y]) => on(x, y, 0.6))) }, g);
  const trail = mk("path", { class: "nf hi" }, g);

  // what stands on the map, each in its own group so the car can pass between them
  const things = [];
  const thing = (x, y) => { const t = { d: x + y, g: mk("g", {}, g) }; things.push(t); return t; };
  for (const [x, y, r, h] of [[93, 22, 8, 11], [107, 13, 11, 17], [106, 73, 8, 11]]) {
    const t = thing(x, y), z = zAt(x), foot = ringAt(P, rrect(x - r, y - r, x + r, y + r, r, 8), z), top = P(x, y, z + h);
    mk("path", { class: "sil", d: poly(fillet(hull(foot.concat([top])), hull(foot.concat([top])).map((p) => (p[1] === top[1] ? 5 : 0.5)), 4)) }, t.g);
    mk("path", { class: "nf lo", d: open([P(x - r * 0.3, y + r * 0.3, z + h * 0.62), P(x, y + r * 0.12, z + h * 0.48), P(x + r * 0.1, y, z + h * 0.6), P(x + r * 0.34, y - r * 0.3, z + h * 0.56)]) }, t.g);
  }
  const ball = (c, r, n = 28) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]);
  const pins = PINS.map((t) => {
    const s = road(t), dir = dirAt(t), x = s[0] + dir[1] * 8, y = s[1] - dir[0] * 8, th = thing(x, y);
    return { t, x, y, body: mk("path", { class: "sil" }, th.g), eye: mk("path", { class: "nf lo" }, th.g), z: spring(0), last: NaN };
  });
  const car = { g: mk("g", {}, g) };
  car.body = solid(car.g);
  car.cab = solid(car.g);
  car.wheels = [0, 1].map(() => mk("path", {}, car.g));

  function drawPin(p) {
    if (p.z.x === p.last) return;
    p.last = p.z.x;
    const c = on(p.x, p.y, 19 + p.z.x), tip = on(p.x, p.y, p.z.x);
    p.body.setAttribute("d", poly(hull(ball(c, 12).concat(ball(tip, 0.8, 8)))));
    p.eye.setAttribute("d", poly(ball(c, 4.4)));
  }
  let lastT = NaN;
  function drawCar(t) {
    if (t === lastT) return;
    lastT = t;
    const [x, y] = road(t), [dx, dy] = dirAt(t);
    const at = (f, l, h) => { const px = x + dx * f - dy * l, py = y + dy * f + dx * l; return P(px, py, lerp(zAt(x + dx * 4), zAt(x - dx * 4), (4 - f) / 8) + h); };
    const ring = (f0, f1, w, h) => rrect(f0, -w, f1, w, 2.2, 4).map((q) => at(q.u, q.v, h));
    put(car.body, { sil: poly(hull(ring(-10.5, 10.5, 5.6, 2).concat(ring(-10, 10, 5.2, 8)))), crease: "" });
    put(car.cab, { sil: poly(hull(ring(-7.6, 5.2, 4.8, 8).concat(ring(-5.8, 2.4, 4, 14)))), crease: poly(ring(-5, 1.6, 3.2, 14)) });
    const side = dx * 1 - dy > 0 ? 5.7 : -5.7;
    car.wheels.forEach((w, i) => w.setAttribute("d", poly(Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * Math.PI * 2; return at((i ? 6.2 : -6.2) + 3 * Math.cos(a), side, 3 + 3 * Math.sin(a)); }))));
    const n = Math.max(1, Math.round(t * M));
    trail.setAttribute("d", open(mid.slice(0, n + 1).map(([a, b]) => on(a, b, 0.6))));
    const near = things.filter((q) => q.d > x + y).sort((a, b) => a.d - b.d);
    things.slice().sort((a, b) => a.d - b.d).forEach((q) => g.append(q.g));
    if (near.length) near[0].g.before(car.g); else g.append(car.g);
  }

  const pos = spring(REST);
  const B = register(stage, (dt) => {
    let moving = stepS(pos, dt);
    drawCar(clamp(pos.x, 0.02, 0.98));
    for (const p of pins) { if (stepS(p.z, dt)) moving = true; drawPin(p); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the nearest place on the road, on a fixed plane through the folds
  function aim(pt) {
    let t = REST;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], (LO + HI) / 2);
      if (x < -14 || x > N * W + 14 || y < -20 || y > D + 14) pt = null;
      else { let bd = 1e9; mid.forEach((m, i) => { const d = Math.hypot(m[0] - x, m[1] - y); if (d < bd) { bd = d; t = i / M; } }); t = clamp(t, 0.06, 0.94); }
    }
    pos.t = t;
    for (const p of pins) p.z.t = pt ? jump * Math.max(0, 1 - Math.abs(p.t - t) / 0.45) : p.t > 0.5 && p.t < 0.6 ? 3 : 0;
    for (const s of [car.body, car.cab]) s.sil.classList.toggle("hi", true);
    read.textContent = pt ? Math.round(t * KM) + " km" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { jump = v; }, destroy: bag.dispose };
}

hairline({
  name: "roadtripmap",
  means: "A folded road map: the car drives to the place on the road nearest the pointer, and the pins it comes close to jump.",
  rules: [1, 3, 5, 6],
  range: [8, 20, 26],
  tour: [[130, 160], [215, 175], [252, 204], null],
  mount,
});
