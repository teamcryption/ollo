/**
 * Robot mop dock: a docking tower with two water tanks on top and a ramp at
 * its foot, and a round robot mop on the floor in front of it. The pointer's
 * place along the floor sets how far home the robot is: near the dock it
 * rolls up the ramp and the clean tank's water line rises. At rest the robot
 * is out mopping, bright. The slider is the spring's stiffness.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 13, YC = 30, XD = 31, XO = 80, REST = 0.3;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-6, 2, 0], [96, 58, 0], [96, 2, 0], [-6, 58, 0], [8, 30, 60]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the floor and the dock: ramp, tower, two tanks
  const [fr, fi] = rings(-6, 2, 96, 58, 10, 2);
  put(solid(g), prism(P, front, fr, fi, -3, 0));
  const [rr, ri] = rings(0, 12, 46, 48, 6, 1.4);
  put(solid(g), prism(P, front, rr, ri, 0, 1.6));
  const [tr, ti] = rings(0, 13, 17, 47, 5, 1.4);
  const tower = solid(g);
  put(tower, prism(P, front, tr, ti, 1.6, 44));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(17, 30, 5, 20), (q) => q.nu > 0), 20)) }, tower.g);
  const [ar, ai] = rings(1.5, 14.5, 15.5, 29, 4, 1.2);
  put(solid(g), prism(P, front, ar, ai, 44, 58));
  const [br, bi] = rings(1.5, 31, 15.5, 45.5, 4, 1.2);
  const tank = solid(g);
  put(tank, prism(P, front, br, bi, 44, 58));
  const water = mk("path", { class: "nf lo" }, tank.g);
  const wring = run(rings(1.5, 31, 15.5, 45.5, 4, 0.1)[0], front);

  // the robot: a low disc with a lidar turret and a bumper line
  const bot = solid(g), turret = mk("path", { class: "nf" }, bot.g), bump = mk("path", { class: "nf lo" }, bot.g);
  const t = spring(REST, { k: 100 * (0.6 + k), c: 18 });
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const x = XO - (XO - XD) * v, z = x - R < 46 ? 1.6 : 0;
    put(bot, prism(P, front, disc(x, YC, R, 40), disc(x, YC, R - 1.5, 40), z, z + 6));
    const tp = disc(x - 4, YC, 4, 20);
    turret.setAttribute("d", poly(hull(ringAt(P, tp, z + 6).concat(ringAt(P, tp, z + 9)))));
    bump.setAttribute("d", open(ringAt(P, run(disc(x, YC, R, 40), (q) => q.nu > 0.3), z + 3)));
    water.setAttribute("d", open(ringAt(P, wring, 46 + 10 * v)));
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  let act;
  function set(v) {
    if (v === act) return;
    act = v;
    t.t = v === null ? REST : v;
    bot.sil.classList.toggle("hi", v === null);
    water.classList.toggle("hi", v !== null);
    water.classList.toggle("lo", v === null);
    read.textContent = v === null ? "rest" : Math.round(v * 100) + "%";
    B.wake();
  }
  // the hit: the pointer on the floor plane, which never moves
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -6 || x > 96 || y < 2 || y > 58) return null;
    return Math.round(Math.max(0, Math.min(1, (XO + 6 - x) / (XO + 6 - XD - 6))) * 20) / 20;
  }
  draw(REST);
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { k = v; t.k = 100 * (0.6 + v); }, destroy: bag.dispose };
}

hairline({
  name: "robotmop",
  means: "A robot mop and its dock: the nearer the pointer to the dock, the further home the robot rolls and the higher the tank fills.",
  rules: [1, 3, 5, 8],
  range: [0, 0.4, 1],
  tour: [[232, 246], [205, 224], [175, 201], null],
  mount,
});
