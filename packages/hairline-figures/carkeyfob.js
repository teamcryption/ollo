/**
 * Keyless entry: a hatchback on its driveway and a big key fob lying beside
 * it, its ring on the ground. Bring the pointer within range of the car and it
 * wakes: the door pins pop up one after the other from the nearer door, the
 * headlamps light and throw their beams on the drive, and the fob's signal
 * ripples out across the ground. At rest the car is
 * locked and the fob's button is bright. The slider is the fob's range.
 *
 * The pattern: a discrete change (in range or not) on the long ease, the pins
 * staggered by distance from the pointer; the hit is on the ground plane.
 */
const {
  Cam, circ, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj,
  tdone, tset, tval, tween, disposer, pointer, put, register, solid,
} = HL;

const CL = 64, CW = 28, X0 = 26, PINS = [X0 + 20, X0 + 36];
// a car along x, its nose at x0 + CL, the near side at y0 + CW; returns its lamps
function car(g, P, front, x0, y0, z0) {
  const tap = (f, t, i, za, zb) => put(solid(g), { sil: poly(hull([...ringAt(P, f, za), ...ringAt(P, t, zb)])), crease: open(ringAt(P, run(i, front), zb)) });
  const wheel = (x, y, r) => poly(circ(r, 24).map((q) => P(x + q.u, y, z0 + 7 + q.v)));
  const X = [x0 + 13, x0 + CL - 13], yn = y0 + CW;
  mk("path", { d: X.map((x) => wheel(x, y0 + 2, 7)).join("") }, g);
  tap(rrect(x0, y0, x0 + CL, yn, 6), rrect(x0 + 0.6, y0 + 0.6, x0 + CL - 0.6, yn - 0.6, 6), rrect(x0 + 2, y0 + 2, x0 + CL - 2, yn - 2, 5), z0 + 4, z0 + 17);
  mk("path", { d: X.map((x) => wheel(x, yn, 7)).join("") }, g);
  mk("path", { class: "nf lo", d: X.map((x) => wheel(x, yn, 3.4)).join("") + seg(P(x0 + 29, yn, z0 + 6), P(x0 + 29, yn, z0 + 16)) }, g);
  tap(rrect(x0 + 10, y0 + 2, x0 + 46, yn - 2, 4), rrect(x0 + 14, y0 + 4.5, x0 + 40, yn - 4.5, 3), rrect(x0 + 15.4, y0 + 5.9, x0 + 38.6, yn - 5.9, 2), z0 + 17, z0 + 27);
  const S = (x, t) => P(x, lerp(yn - 2, yn - 4.5, t), z0 + 17 + 10 * t), N = (y, t) => P(lerp(x0 + 46, x0 + 40, t), y, z0 + 17 + 10 * t);
  const lamp = (y) => poly(circ(2.2, 12).map((q) => P(x0 + CL, y + q.u * 1.4, z0 + 12.5 + q.v * 0.8)));
  mk("path", { class: "nf lo", d: poly([S(x0 + 13, 0.15), S(x0 + 28, 0.15), S(x0 + 28, 0.85), S(x0 + 17, 0.85)]) + poly([S(x0 + 30, 0.15), S(x0 + 43.5, 0.15), S(x0 + 39, 0.85), S(x0 + 30, 0.85)]) + poly([N(y0 + 5, 0.15), N(yn - 5, 0.15), N(yn - 6, 0.85), N(y0 + 6, 0.85)]) }, g);
  return mk("path", { class: "lo", d: lamp(y0 + 5.5) + lamp(yn - 5.5) }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let range = 52 * value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-10, -8, -3], [132, -8, -3], [-10, 68, -3], [132, 68, -3], [X0 + 30, 4, 32]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, -10, -8, 132, 68, -3, 0, 5, 1.4);
  mk("path", { class: "nf lo", d: seg(P(X0 - 6, 36, 0), P(128, 36, 0)) }, g);
  const beams = mk("path", { class: "nf lo" }, g), waves = mk("path", { class: "nf lo" }, g);
  const lamps = car(g, P, front, X0, 0, 0);
  const pins = PINS.map((x) => ({ s: solid(g), x, z: tween(0.6), last: NaN }));
  // the fob: a rounded pebble, two buttons, a ring through its tail on the ground
  mk("path", { class: "nf sil", d: poly(circ(6, 28).map((q) => P(4 + q.u, 52 + q.v, 0))) + poly(circ(4.4, 28).map((q) => P(4 + q.u, 52 + q.v, 0))) }, g);
  const [fr, fi] = rings(8, 42, 40, 62, 9, 1.8);
  put(solid(g), prism(P, front, fr, fi, 0, 7));
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const btn = solid(g);
  put(btn, prism(P, front, disc(20, 52, 4), disc(20, 52, 3.2), 7, 8.6));
  put(solid(g), prism(P, front, disc(31, 52, 3.4), disc(31, 52, 2.7), 7, 8.2));
  mk("path", { class: "nf lo", d: poly(circ(1.6, 12).map((q) => P(13 + q.u, 52 + q.v, 7))) }, g);
  const beam = tween(0);
  let lastB = NaN, on = false;
  function draw(now) {
    for (const p of pins) {
      const h = tval(p.z, now);
      if (h === p.last) continue;
      p.last = h;
      const [r, i] = rings(p.x - 1.6, CW - 4.6, p.x + 1.6, CW - 1.4, 1.4, 0.5);
      put(p.s, prism(P, front, r, i, 17, 17 + h));
    }
    const b = tval(beam, now);
    if (b === lastB) return;
    lastB = b;
    let d = "", w = "";
    if (b > 0.3) for (let k = 0; k < 3; k++) { const r = (b / 38) * (16 + k * 10), pts = []; for (let i = 0; i <= 16; i++) { const a = -2.5 + (2.2 * i) / 16; pts.push(P(24 + r * Math.cos(a), 46 + r * Math.sin(a), 0)); } w += open(pts); }
    waves.setAttribute("d", w);
    if (b > 0.3) for (const y of [5.5, CW - 5.5]) d += seg(P(X0 + CL + 1, y, 0), P(X0 + CL + 1 + b, y - b * 0.3, 0)) + seg(P(X0 + CL + 1, y, 0), P(X0 + CL + 1 + b, y + b * 0.3, 0)) + seg(P(X0 + CL + 1 + b, y - b * 0.3, 0), P(X0 + CL + 1 + b, y + b * 0.3, 0));
    beams.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(beam, now) || pins.some((p) => !tdone(p.z, now)); });
  bag.add(B.unregister);
  function aim(p) {
    const now = performance.now();
    let d = Infinity, x = 0;
    if (p) { [x] = unproj(C, p[0], p[1], 0); const [, y] = unproj(C, p[0], p[1], 0); d = Math.hypot(x - (X0 + CL / 2), y - CW / 2); }
    on = d < range;
    const a = x < (PINS[0] + PINS[1]) / 2 ? 0 : 1;
    pins.forEach((q, i) => tset(q.z, on ? 7 : 0.6, now, on ? Math.abs(i - a) * 160 : 0));
    tset(beam, on ? 38 : 0, now, on ? 200 : 0);
    lamps.classList.toggle("hi", on);
    lamps.classList.toggle("lo", !on);
    btn.sil.classList.toggle("hi", !on);
    read.textContent = p ? (d / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  draw(performance.now());
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { range = 52 * v; }, destroy: bag.dispose };
}

hairline({
  name: "carkeyfob",
  means: "A big key fob beside a car: bring the pointer in range and the door pins pop up, the lamps light and throw beams.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[199, 178], [250, 200], [120, 150], null],
  mount,
});
