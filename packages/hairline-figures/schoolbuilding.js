/**
 * School building: a gabled centre with a clock, a double door, steps and a
 * bell cupola, between two long wings with rows of classroom windows. The
 * pointer draws a wing out: its end follows the pointer along the building,
 * more windows coming out of the centre, and the other wing follows half as
 * far. At rest the wings are uneven, the far one longer, and the clock is bright. The
 * slider is how long a wing can get.
 *
 * The pattern: a continuous value per part, followed by springs.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HALF = 20, MIN = 30, MAX = 84, REST = [66, 36], Y0 = 4, Y1 = 34, YC = 46, WALL = 25, RIDGE = 36, EAVE = 38, PEAK = 57, BASE = 3, PITCH = 11.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-MAX - 6, -4, 0], [MAX + 6, 62, 0], [MAX + 6, -4, 0], [-MAX - 6, 62, 0], [0, 20, 80]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1.2) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const quad = (f, u0, z0, u1, z1) => poly(fillet([[u0, z0], [u1, z0], [u1, z1], [u0, z1]], [0.7, 0.7, 0.7, 0.7], 3).map(([u, z]) => f(u, z)));
  const onY = (y) => (u, z) => P(u, y, z), onX = (x) => (u, z) => P(x, u, z);

  box(g, -MAX - 6, -4, MAX + 6, 62, 0, BASE, 5, 2);
  const wing = (side) => {
    const grp = mk("g", {}, g);
    return { side, wall: solid(grp), win: mk("path", { class: "nf lo" }, grp), roof: solid(grp), e: spring(REST[side]), last: NaN };
  };
  const left = wing(0);

  // the centre: one gabled solid, with its rake, eave and ridge creased
  const mid = mk("g", {}, g), gab = (y) => fillet([[-HALF, BASE], [HALF, BASE], [HALF, EAVE], [0, PEAK], [-HALF, EAVE]], [0.6, 0.6, 1.4, 1.4, 1.4], 4).map(([x, z]) => P(x, y, z));
  put(solid(mid), {
    sil: poly(hull(gab(0).concat(gab(YC)))),
    crease: open([P(HALF, 1, EAVE), P(HALF, YC, EAVE), P(0, YC, PEAK - 0.6), P(0, 2, PEAK - 0.6)]),
  });
  mk("path", { class: "nf lo", d: quad(onY(YC), -7, BASE, 7, 20) + seg(P(0, YC, BASE), P(0, YC, 20)) + quad(onY(YC), -16.5, 10, -10.5, 20) + quad(onY(YC), 10.5, 10, 16.5, 20)
    + quad(onY(YC), -16.5, 26, -10.5, 35) + quad(onY(YC), 10.5, 26, 16.5, 35) }, mid);
  const face = (r) => circ(r, 36).map((q) => P(q.u, YC, 37 + q.v));
  const clock = mk("path", { class: "sil", d: poly(face(7.4)) }, mid);
  mk("path", { class: "nf lo", d: poly(face(5.9)) + open([P(0, YC, 41.4), P(0, YC, 37), P(3, YC, 35.4)]) }, mid);
  // the bell cupola on the ridge
  box(mid, -5, 14, 5, 24, 54, 65, 1.2, 0.8);
  mk("path", { class: "nf lo", d: quad(onY(24), -2.6, 58, 2.6, 63.5) + quad(onX(5), 16.4, 58, 21.6, 63.5) }, mid);
  mk("path", { class: "sil", d: poly(hull(fillet([[-7, 12], [7, 12], [7, 26], [-7, 26]], [1, 1, 1, 1], 4).map(([x, y]) => P(x, y, 65)).concat([P(0, 19, 76)]))) }, mid);
  mk("path", { class: "nf lo", d: seg(P(6.6, 25.6, 65.4), P(0, 19, 75.4)) }, mid);
  const right = wing(1);
  // the steps stand in front of everything
  box(g, -12, YC, 12, YC + 10, BASE, BASE + 2.4, 1.2, 0.9);
  box(g, -10, YC, 10, YC + 5, BASE + 2.4, BASE + 4.8, 1.2, 0.9);

  function draw(w) {
    const e = w.e.x;
    if (e === w.last) return;
    w.last = e;
    const s = w.side ? 1 : -1, x0 = w.side ? HALF : -e, x1 = w.side ? e : -HALF;
    const [o, i] = rings(x0, Y0, x1, Y1, 1.2, 0.8);
    put(w.wall, prism(P, front, o, i, BASE, WALL));
    let d = "";
    for (let u = e - 3; u - 8 > HALF + 1.5; u -= PITCH) {
      const a = s * u, b = s * (u - 8);
      d += quad(onY(Y1), Math.min(a, b), 9, Math.max(a, b), 20) + seg(P((a + b) / 2, Y1, 9), P((a + b) / 2, Y1, 20));
    }
    if (w.side) d += quad(onX(x1), 8, 9, 17, 20) + quad(onX(x1), 21, 9, 30, 20);
    w.win.setAttribute("d", d);
    const ym = (Y0 + Y1) / 2, rx0 = w.side ? HALF : x0 - 2, rx1 = w.side ? x1 + 2 : -HALF;
    const tri = (x) => fillet([[Y0 - 2, WALL], [Y1 + 2, WALL], [ym, RIDGE]], [0.8, 0.8, 1], 4).map(([y, z]) => P(x, y, z));
    put(w.roof, { sil: poly(hull(tri(rx0).concat(tri(rx1)))), crease: open([P(rx0, ym, RIDGE - 0.4), P(rx1, ym, RIDGE - 0.4), P(rx1, Y1 + 1.4, WALL + 0.5)]) });
  }
  draw(left); draw(right);
  const B = register(stage, (dt) => {
    const a = stepS(left.e, dt), b = stepS(right.e, dt);
    draw(left); draw(right);
    return a || b;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen x read along the wings' fixed front line
  const ox = P(0, Y1, 13)[0], ux = P(1, Y1, 13)[0] - ox;
  let at = null;
  function aim(x) {
    at = x;
    const side = x === null ? -1 : x < 0 ? 0 : 1, e = x === null ? 0 : clamp(Math.abs(x), MIN, reach);
    [left, right].forEach((w, k) => {
      w.e.t = side < 0 ? REST[k] : k === side ? e : MIN + (e - MIN) * 0.5;
      w.wall.sil.classList.toggle("hi", k === side);
      w.roof.sil.classList.toggle("hi", k === side);
    });
    clock.classList.toggle("hi", side < 0);
    read.textContent = side < 0 ? "rest" : Math.round(left.e.t + right.e.t) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: ([sx]) => aim((sx - ox) / ux), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "schoolbuilding",
  means: "A school with a clock gable, a bell cupola and two classroom wings: the wing on the pointer's side extends to reach it.",
  rules: [1, 3, 5, 8],
  range: [56, 72, 84],
  tour: [[280, 200], [95, 120], [240, 190], null],
  mount,
});
