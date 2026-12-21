/**
 * Assembly robots: a conveyor line with rollers, a car body (lower body and
 * glasshouse, wheel arches on its side) riding on a skid, and two welding
 * arms standing behind the line, each a base, a turret, an upper arm, a
 * forearm and a torch. The pointer picks a station along the line: the car
 * slides there and that station's arm reaches down onto the rear deck, its
 * torch spark lit. At rest the car sits at the first arm, mid-weld, the spark
 * bright. The slider is how long the arm waits for the car.
 *
 * The pattern: a discrete choice along one row (riffle); the hit is nearest
 * station by screen x, from the stations' fixed centres.
 */
const {
  Cam, circ, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween, facing,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const AX = [40, 82], AY = -27, SH = 12, L1 = 20, L2 = 18, CX = [2, 54, 96], WELDS = [0, 8, 16], REST = 1;
const UP = [9, 22], DOWN = [21, 11];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wait = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-24, -34, 0], [120, 14, 0], [120, -34, 0], [-24, 14, 0], [AX[0], AY, 40], [CX[2], 0, 26]], 200, 166);
  const P = proj(C), front = facing(C), vs = Math.hypot(...P(0, 0, 1).map((v, i) => v - P(0, 0, 0)[i]));
  const capsule = (a, b, r) => {
    const pa = P(...a), pb = P(...b), pts = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, c = Math.cos(t) * r * vs, s = Math.sin(t) * r * vs; pts.push([pa[0] + c, pa[1] + s], [pb[0] + c, pb[1] + s]); }
    return poly(hull(pts));
  };
  const g = mk("g", {}, svg);

  // the arms' bases and upper arms stand behind the line
  const arms = AX.map((ax, k) => {
    put(solid(g), prism(P, front, disc(ax, AY, 7, 28), disc(ax, AY, 6, 28), 0, 5));
    put(solid(g), prism(P, front, disc(ax, AY, 4.5), null, 5, SH));
    return { ax, k, upper: mk("path", { class: "sil" }, g), t: tween(k === 0 ? 1 : 0), last: NaN };
  });

  // the conveyor, rollers on top
  const [cr, ci] = rings(-24, -12, 120, 12, 4, 1.2);
  const line = solid(g);
  put(line, prism(P, front, cr, ci, 0, 6));
  let rl = "";
  for (let x = -16; x <= 112; x += 8) rl += seg(P(x, -10, 6), P(x, 10, 6));
  mk("path", { class: "nf lo", d: rl }, line.g);

  // the car on its skid
  const car = mk("g", {}, g), skid = solid(car), lower = solid(car);
  const cabin = { g: mk("g", {}, car) };
  cabin.sil = mk("path", { class: "sil" }, cabin.g);
  cabin.cr = mk("path", { class: "nf lo" }, cabin.g);
  const arches = mk("path", { class: "nf lo" }, car);
  const cx = tween(CX[REST]);
  let carLast = NaN;
  function drawCar(x) {
    if (x === carLast) return;
    carLast = x;
    const [sr, si] = rings(x - 17, -8, x + 17, 8, 2, 0.6);
    put(skid, prism(P, front, sr, si, 6, 8));
    const [lr, li] = rings(x - 20, -10, x + 20, 10, 5, 1.2);
    put(lower, prism(P, front, lr, li, 8, 17));
    const foot = rrect(x - 11, -9, x + 9, 9, 4, 6), top = rrect(x - 6, -7.5, x + 4, 7.5, 3, 6), inner = rrect(x - 5, -6.5, x + 3, 6.5, 2, 6);
    cabin.sil.setAttribute("d", poly(hull(ringAt(P, foot, 17).concat(ringAt(P, top, 25)))));
    cabin.cr.setAttribute("d", poly(ringAt(P, inner, 25)) + seg(P(x - 1, 9, 17.5), P(x - 1, 7.8, 24.5)));
    let d = "";
    for (const wx of [x - 12, x + 12]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push(P(wx + 5 * Math.cos(a), 10, 8 + 5 * Math.sin(a))); }
      d += open(pts);
    }
    arches.setAttribute("d", d);
  }

  // forearms and torches go in front of the car
  arms.forEach((a) => {
    a.fore = mk("path", { class: "sil" }, g);
    a.torch = mk("path", { class: "sil" }, g);
    a.spark = flatDot(g, C, 1.6, "dot off");
  });
  function drawArm(a, t) {
    if (t === a.last) return;
    a.last = t;
    const wy = UP[0] + (DOWN[0] - UP[0]) * t, wz = UP[1] + (DOWN[1] - UP[1]) * t;
    const d = Math.min(Math.hypot(wy, wz), L1 + L2 - 0.1), phi = Math.atan2(wz, wy);
    const a1 = phi + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const sh = [a.ax, AY, SH], el = [a.ax, AY + L1 * Math.cos(a1), SH + L1 * Math.sin(a1)], wr = [a.ax, AY + wy, SH + wz];
    const tip = [a.ax, wr[1] + 1.5, wr[2] - 5];
    a.upper.setAttribute("d", capsule(sh, el, 3.2));
    a.fore.setAttribute("d", capsule(el, wr, 2.4));
    a.torch.setAttribute("d", capsule(wr, tip, 1));
    place(a.spark, P(...tip));
  }

  const B = register(stage, (_dt, now) => {
    drawCar(tval(cx, now));
    let m = !tdone(cx, now);
    arms.forEach((a) => { drawArm(a, tval(a.t, now)); if (!tdone(a.t, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 10);
    if (x < -28 || x > 124 || y < -36 || y > 18) return -1;
    let b = -1, bd = Infinity;
    CX.forEach((x0, k) => { const d = Math.abs(P(x0, 0, 10)[0] - sx); if (d < bd) { bd = d; b = k; } });
    return b;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), st = a < 0 ? REST : a;
    act = a;
    tset(cx, CX[st], now, 0);
    arms.forEach((arm, k) => {
      const on = st === k + 1;
      tset(arm.t, on ? 1 : 0, now, on ? wait : 0);
      arm.spark.setAttribute("class", on ? (a < 0 ? "dot" : "dot m") : "dot off");
    });
    [lower.sil, cabin.sil].forEach((s) => s.classList.toggle("hi", a >= 0));
    read.textContent = a < 0 ? "rest" : WELDS[a] + " welds";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wait = v; }, destroy: bag.dispose };
}

hairline({
  name: "assemblyrobots",
  means: "A car assembly line: the body slides to the station under the pointer and that welding arm reaches down onto it.",
  rules: [1, 4, 5, 8],
  range: [0, 300, 600],
  tour: [[110, 100], [193, 140], [260, 174], null],
  mount,
});
