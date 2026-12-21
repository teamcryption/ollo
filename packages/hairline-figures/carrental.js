/**
 * Car rental desk: three cars parked nose out in a row, and the rental
 * counter beside them with its key board and a key for each car lying on the
 * top. The pointer picks a car by where it is along the row: that car pulls
 * out of its bay and its key slides across the counter, the others easing
 * back after it, staggered from it. At rest the middle car is half out,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the rest centres'
 * screen x, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tset, tval, tween, tdone,
  disposer, pointer, put, register, solid,
} = HL;

const K = 0.95, XS = [12, 40, 68], Y0 = 30, OUT = 24, NOSE = Math.PI / 2, KY = [10, 22, 34], REST = 1;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p), lamps = mk("path", { class: "lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-13, -7.4, 3, 7.4, 3), C2 = rrect(-12, -6.4, 2, 6.4, 2.2);
  return (cx, cy, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), T = (r) => turn(r.map((q) => ({ ...q, u: q.u * K, v: q.v * K })), a, cx, cy), L = (u, v, h) => P(cx + (u * c - v * s) * K, cy + (u * s + v * c) * K, z + h * K);
    const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z + z0 * K), ...ringAt(P, T(top), z + z1 * K)])), crease: open(ringAt(P, run(T(inner), front), z + z1 * K)) });
    const wheel = (u, v, r) => poly(circ(r, 24).map((q) => L(u + q.u, v, 4.8 + q.v)));
    far.setAttribute("d", [-15, 15].map((u) => wheel(u, 8, 4.8)).join(""));
    taper(body, FOOT, SILL, IN, 3.4, 12);
    near.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 4.8)).join(""));
    hubs.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 2.4)).join(""));
    taper(cabin, C0, C1, C2, 12, 20);
    const onSide = (u, t) => L(lerp(u, u * 0.62 - 2.8, t), -lerp(9.4, 7.4, t), 12 + 8 * t);
    const onNose = (v, t) => L(lerp(12, 3, t), v * lerp(1, 0.82, t), 12 + 8 * t);
    glass.setAttribute("d", poly([onSide(-14, 0.14), onSide(-4.6, 0.14), onSide(-4.6, 0.84), onSide(-12, 0.84)]) + poly([onSide(-2.6, 0.14), onSide(8.4, 0.14), onSide(6, 0.84), onSide(-2.6, 0.84)]) + poly([onNose(-7.4, 0.14), onNose(7.4, 0.14), onNose(6.6, 0.84), onNose(-6.6, 0.84)]));
    lamps.setAttribute("d", [-5.6, 5.6].map((v) => poly(circ(1.5, 14).map((q) => L(24.8, v + q.u * 1.2, 8.4 + q.v)))).join(""));
    return body;
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-2, -2, -4], [114, -2, -4], [-2, 82, -4], [114, 82, -4], [94, 2, 40], [XS[0], Y0 + OUT + 24, 0]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the slab, the bay lines between the cars
  box(g, -2, -2, 114, 82, -4, 0, 4, 1.2);
  line(g, [-1, 26, 54, 82].map((x) => seg(P(x, 4, 0), P(x, 46, 0))).join(""));
  const cars = XS.map((x) => ({ x, pose: car(mk("g", {}, g), P, front), tw: tween(0), drawn: NaN, body: null }));
  // the counter: a body, an overhanging top and the key board with its hooks
  box(g, 96, 0, 110, 44, 0, 19, 3, 1.2);
  box(g, 94, -1, 112, 46, 19, 21.5, 2, 0.8);
  box(g, 96, 2, 98, 42, 21.5, 40, 1, 0.5);
  line(g, KY.map((y) => seg(P(98, y, 34), P(99.4, y, 34)) + poly([P(98.1, y - 3, 31), P(98.1, y + 3, 31), P(98.1, y + 3, 37), P(98.1, y - 3, 37)])).join(""));
  const keys = KY.map(() => ({ s: solid(g), ring: mk("path", { class: "nf sil" }, g), tw: tween(0), drawn: NaN }));

  function drawAll(now) {
    let moving = false;
    cars.forEach((c, i) => {
      const t = tval(c.tw, now), k = keys[i], y = KY[i];
      if (t !== c.drawn) { c.drawn = t; c.body = c.pose(c.x, Y0 + t * OUT, 0, NOSE); }
      const kt = Math.max(0, tval(k.tw, now));
      if (kt !== k.drawn) {
        k.drawn = kt;
        const x = 99.5 + kt * 3.5;
        const [a, b] = rings(x, y - 2, x + 5, y + 2, 1, 0.5);
        put(k.s, prism(P, front, a, b, 21.5, 23));
        k.ring.setAttribute("d", poly(circ(1.8, 16).map((q) => P(x + 6.6 + q.u, y + q.v, 21.6))));
      }
      moving = moving || !tdone(c.tw, now) || !tdone(k.tw, now);
    });
    return moving;
  }
  const B = register(stage, (dt, now) => drawAll(now));
  bag.add(B.unregister);

  let lit = null;
  function choose(a, now = performance.now()) {
    cars.forEach((c, i) => {
      const d = Math.abs(i - a) * 50 * stag;
      tset(c.tw, i === a ? 1 : a === REST ? 0 : -0.06, now, d);
      tset(keys[i].tw, i === a ? 1 : 0, now, d);
    });
  }
  function aim(p) {
    let a = REST;
    if (p) {
      let best = Infinity;
      cars.forEach((c, i) => { const dx = Math.abs(P(c.x, Y0, 0)[0] - p[0]); if (dx < best) { best = dx; a = i; } });
    }
    choose(a);
    if (!p) { tset(cars[REST].tw, 0.45, performance.now(), 0); tset(keys[REST].tw, 0.45, performance.now(), 0); }
    if (lit) lit.classList.remove("hi");
    drawAll(performance.now());
    lit = cars[a].body.sil;
    lit.classList.add("hi");
    read.textContent = p ? "car " + (a + 1) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  drawAll(performance.now());
  aim(null);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "carrental",
  means: "A car rental desk: the pointer picks one of three parked cars, which pulls out of its bay as its key slides across the counter.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[229, 137], [190, 150], [150, 160], null],
  mount,
});
