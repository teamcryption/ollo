/**
 * Test drive-through: a road with its lane lines, an open gable tent over
 * the far end of the lane, a booth beside the lane with a hatch window and
 * a swinging arm, and three cars queued in the lane. The pointer picks a car
 * by where it is along the queue: it rolls forward, the cars beside it creep
 * after it, staggered, and the booth's arm swings down toward the lane the
 * nearer the chosen car is. At rest the arm is half raised, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest centre.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, F0 = 22, GAP = 36, CL = 28, PV = [9, -8.5, 13], AL = 24;
const REST = [3, 0, 1], ARM = [2, 32, 52], ARM_REST = 62, CAM = [0.6124, 0.6124, 0.5];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
function plate(P, o, U, W, w, h, r, t, Nv, b = 0.5) {
  const at = (q) => add(add(o, U, q.u), W, q.v);
  const top = rrect(0, 0, w, h, r, 3).map(at), bot = top.map((p) => add(p, Nv, -t));
  let ins = rrect(b, b, w - b, h - b, Math.max(0.2, r - b), 3).map(at);
  if (Nv[0] * CAM[0] + Nv[1] * CAM[1] + Nv[2] * CAM[2] < 0) ins = ins.map((p) => add(p, Nv, -t));
  return { sil: poly(hull(top.concat(bot).map((p) => P(...p)))), crease: poly(ins.map((p) => P(...p))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-42, -24, 0], [112, -24, 0], [-42, 30, 0], [112, 30, 0], [PV[0], PV[1], PV[2] + AL + 2], [-20, 8, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts) => poly(pts.map((p) => P(...p)));

  // the road and its lane lines
  const road = box(-42, -24, 112, 30, 0, 2, 6, 1.8);
  mk("path", { class: "nf lo", d: seg(P(-38, -1, 2), P(108, -1, 2)) + seg(P(-38, 18, 2), P(108, 18, 2)) }, road.g);

  // the tent: four posts and a gable canopy
  for (const [x, y] of [[-36, -6], [-6, -6], [-36, 22], [-6, 22]]) box(x - 1, y - 1, x + 1, y + 1, 2, 24, 0.8, 0.3);
  const foot = rrect(-39, -9, -3, 25, 2, 3), ridge = rrect(-39, 7.5, -3, 8.5, 0.4, 2);
  const tent = solid(g);
  tent.sil.setAttribute("d", poly(hull(ringAt(P, foot, 24).concat(ringAt(P, ridge, 34)))));
  tent.cr.setAttribute("d", seg(P(-38, 8, 34), P(-4, 8, 34)) + seg(P(-3.5, 8, 33.6), P(-3.5, -8, 24.4)) + seg(P(-38, 25, 24), P(-4, 25, 24)));

  // the booth: body, roof cap, hatch window
  const booth = box(2, -22, 16, -9, 2, 26, 2, 0.8);
  mk("path", { class: "nf lo", d: face(rrect(4.5, 11, 13.5, 21, 1.2, 3).map((q) => [q.u, -8.9, q.v])) }, booth.g);
  box(0, -24, 18, -7, 26, 28.5, 2.2, 0.8);
  const arm = solid(g), armA = tween(ARM_REST);
  let armLast = NaN;

  // the cars, far to near
  const cars = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    cars.push({ k, f: F0 + k * GAP, body: solid(grp), cab: solid(grp), wheels: mk("path", {}, grp), hubs: mk("path", { class: "nf lo" }, grp), off: tween(REST[k]), last: NaN });
  }

  function drawCar(c, off) {
    if (off === c.last) return;
    c.last = off;
    const f = c.f - off, [o, i] = rings(f, 1, f + CL, 15, 4, 1.2);
    put(c.body, prism(P, front, o, i, 3, 10));
    const ft = rrect(f + 8, 2, f + 22, 14, 3, 3), tp = rrect(f + 10.5, 3.5, f + 19, 12.5, 2.5, 3), inn = rrect(f + 11.5, 4.5, f + 18, 11.5, 1.6, 3);
    c.cab.sil.setAttribute("d", poly(hull(ringAt(P, ft, 10).concat(ringAt(P, tp, 16)))));
    c.cab.cr.setAttribute("d", poly(ringAt(P, inn, 16)));
    let w = "", h = "";
    for (const cx of [f + 6.5, f + CL - 6.5]) {
      const ring = (r) => { const p = []; for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2; p.push(P(cx + r * Math.cos(a), 15.3, 3.8 + r * Math.sin(a))); } return poly(p); };
      w += ring(3.8); h += ring(1.6);
    }
    c.wheels.setAttribute("d", w);
    c.hubs.setAttribute("d", h);
  }
  function drawArm(deg) {
    if (deg === armLast) return;
    armLast = deg;
    const a = (deg * Math.PI) / 180, U = [0, Math.cos(a), Math.sin(a)], W = [1, 0, 0], Nv = [0, -Math.sin(a), Math.cos(a)];
    put(arm, plate(P, add(add(PV, W, -1.1), Nv, 1.1), U, W, AL, 2.2, 1, 2.2, Nv));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(armA, now);
    drawArm(tval(armA, now));
    for (const c of cars) { drawCar(c, tval(c.off, now)); if (!tdone(c.off, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cars.map((c) => P(c.f + CL / 2, 8, 8));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 34 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cars.forEach((c, k) => {
      tset(c.off, a < 0 ? REST[k] : [7, 3, 1][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.body.sil.classList.toggle("hi", k === a);
      c.cab.sil.classList.toggle("hi", k === a);
    });
    tset(armA, a < 0 ? ARM_REST : ARM[a], now, 0);
    arm.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " cars" : " car");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "covidtesting",
  means: "A drive-through test lane: the car under the pointer rolls up, the queue creeps after it, and the booth's arm swings down.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[195, 163], [289, 210], [242, 187], null],
  mount,
});
