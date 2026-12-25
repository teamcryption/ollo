/**
 * Hood dryer: a salon chair on a round pedestal, armrests and a tall back,
 * a client's head above the back, and a hood dryer on a stand behind it,
 * hinged at the top of its arm. The pointer's place along the chair tilts
 * the hood down over the head. At rest the hood is tipped half up, bright.
 * The slider is how far the hood tips back when raised.
 *
 * The pattern: one continuous value on a spring, read from the ground plane;
 * the hood is a dome hull turned about its hinge.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SX = -26, HX = -12, HZ = 80, CX = 4, R = 15, DH = 16, ZB = 60, REST = 35;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[SX - 12, -24, -3], [46, 24, -3], [46, -24, -3], [SX - 12, 24, -3], [SX, 0, 90], [CX + 20, 0, 96], [-40, 0, 92]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(SX - 12, -24, 46, 24, 6, 2); put(solid(g), prism(P, front, r, i, -3, 0)); }

  // the stand: foot, pole and arm reaching forward to the hinge
  put(solid(g), prism(P, front, disc(SX, 0, 10), disc(SX, 0, 8.5), 0, 2));
  put(solid(g), prism(P, front, disc(SX, 0, 1.8, 12), disc(SX, 0, 1.1, 12), 2, HZ + 4));
  { const [r, i] = rings(SX - 1, -1.5, HX + 1, 1.5, 1, 0.5); put(solid(g), prism(P, front, r, i, HZ + 1, HZ + 4)); }

  // the chair: pedestal, seat, back, armrests
  put(solid(g), prism(P, front, disc(CX + 6, 0, 11), disc(CX + 6, 0, 9.5), 0, 2));
  put(solid(g), prism(P, front, disc(CX + 6, 0, 2.6, 14), disc(CX + 6, 0, 1.6, 14), 2, 18));
  { const [r, i] = rings(-10, -15, 6, 15, 5, 1.4); put(solid(g), prism(P, front, r, i, 18, 52)); }
  { const [r, i] = rings(-8, -15, 30, 15, 6, 1.6); put(solid(g), prism(P, front, r, i, 18, 26)); }
  for (const y of [-17, 13]) { const [r, i] = rings(-6, y, 28, y + 4, 2, 0.8); put(solid(g), prism(P, front, r, i, 30, 34)); }
  // the head: a ball resting above the chair back
  const head = [];
  for (let k = -3; k <= 3; k++) head.push(...ringAt(P, disc(CX, 0, 8 * Math.cos(k * 0.5), 24), 56 + 8 * Math.sin(k * 0.5)));
  mk("path", { class: "sil", d: poly(hull(head)) }, g);

  const hood = mk("path", { class: "sil hi" }, g), rim = mk("path", { class: "nf lo" }, g);
  const a = spring(REST);
  let last = NaN;
  const turn = (x, y, z, t) => { const c = Math.cos(t), s = Math.sin(t), dx = x - HX, dz = z - HZ; return P(HX + dx * c - dz * s, y, HZ + dx * s + dz * c); };
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const t = -deg * Math.PI / 180, pts = [], lip = [];
    for (let k = 0; k <= 6; k++) {
      const q = (k / 6) * Math.PI / 2, rr = R * Math.cos(q), zz = ZB + DH * Math.sin(q);
      for (let i = 0; i < 32; i++) { const b = (i / 32) * Math.PI * 2; pts.push(turn(CX + rr * Math.cos(b), rr * Math.sin(b), zz, t)); }
    }
    for (let i = 0; i < 40; i++) { const b = (i / 40) * Math.PI * 2; lip.push(turn(CX + (R - 2) * Math.cos(b), (R - 2) * Math.sin(b), ZB + 1, t)); }
    hood.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(lip));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < SX - 12 || x > 46 || y < -24 || y > 24) return leave();
    a.t = Math.round(maxA * (1 - clamp((x - SX) / (40 - SX), 0, 1)));
    read.textContent = a.t + "°";
    B.wake();
  }
  function leave() { a.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "hairdryerstand",
  means: "A salon chair under a hood dryer on a stand: along the chair the pointer tilts the hood down over the client's head.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 70],
  tour: [[172, 191], [196, 236], [219, 280], null],
  mount,
});
