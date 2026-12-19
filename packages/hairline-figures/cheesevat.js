/**
 * Cheese kettle: a copper kettle hung by its bail from a crane arm, the arm
 * turning on a tall post beside a ring hearth with crossed logs. The arm
 * swings round the post toward the pointer, on a spring, carrying the kettle
 * over the fire or away from it. At rest it is swung aside, the kettle
 * bright. The slider is how far round the arm may swing.
 *
 * The pattern: a continuous aim on an angle; the hit is on the ground plane,
 * which never moves. The kettle moves past the post, so its group is moved
 * in paint order, not redrawn.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PH = 92, AZ = 84, AL = 58, FA = 40, REST = -40, MIN = -60;
const FX = AL * Math.cos(rad(FA)), FY = AL * Math.sin(rad(FA));
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rot = (ring, t, x, y) => {
  const c = Math.cos(t), s = Math.sin(t);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.8);
  const pts = [];
  for (let a = MIN; a <= 150; a += 15) {
    const x = AL * Math.cos(rad(a)), y = AL * Math.sin(rad(a));
    pts.push([x - 18, y - 18, 0], [x + 18, y + 18, 0], [x + 18, y - 18, 0], [x - 18, y + 18, 0], [x, y, AZ + 4]);
  }
  pts.push([0, 0, PH + 3]);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the hearth: a low stone ring and two crossed logs
  put(solid(g), prism(P, front, disc(FX, FY, 22, 44), disc(FX, FY, 19, 44), 0, 4));
  const log = rrect(-13, -2.5, 13, 2.5, 2.4, 3), logIn = rrect(-12, -1.5, 12, 1.5, 1.4, 3);
  put(solid(g), prism(P, front, rot(log, rad(-50), FX, FY), rot(logIn, rad(-50), FX, FY), 3, 7));
  put(solid(g), prism(P, front, rot(log, rad(30), FX, FY), rot(logIn, rad(30), FX, FY), 6, 10));
  // the post and its foot
  const post = mk("g", {}, g);
  const [fr, fi] = rings(-9, -9, 9, 9, 4, 1.5);
  put(solid(post), prism(P, front, fr, fi, 0, 4));
  put(solid(post), prism(P, front, disc(0, 0, 4, 20), disc(0, 0, 3, 20), 4, PH));
  // the swinging part: arm, brace, kettle, bail
  const sw = mk("g", {}, g);
  const arm = solid(sw), brace = mk("path", { class: "nf" }, sw);
  const bail = mk("path", { class: "nf" }, sw), ksil = mk("path", { class: "sil hi" }, sw), rim = mk("path", { class: "nf lo" }, sw);
  const armO = rrect(0, -2, AL + 3, 2, 1.8, 3), armI = rrect(1, -1, AL + 2, 1, 0.9, 3);
  const ang = spring(REST);
  let last = NaN, lastNear = null;
  function draw(a) {
    if (a === last) return;
    last = a;
    const t = rad(a), c = Math.cos(t), s = Math.sin(t), kx = AL * c, ky = AL * s;
    put(arm, prism(P, front, rot(armO, t, 0, 0), rot(armI, t, 0, 0), AZ, AZ + 4));
    brace.setAttribute("d", seg(P(0, 0, AZ - 26), P(AL * 0.55 * c, AL * 0.55 * s, AZ)));
    const body = [];
    for (const [r, z] of [[10, 14], [15, 19], [18, 28], [18, 42]]) body.push(...ringAt(P, disc(kx, ky, r, 36), z));
    ksil.setAttribute("d", poly(hull(body)));
    rim.setAttribute("d", poly(ringAt(P, disc(kx, ky, 16, 36), 42)));
    const hook = P(kx, ky, AZ);
    bail.setAttribute("d", seg(P(kx - 18 * s, ky + 18 * c, 40), hook) + seg(P(kx + 18 * s, ky - 18 * c, 40), hook));
    const near = kx + ky > 0;
    if (near !== lastNear) { lastNear = near; if (near) post.after(sw); else sw.after(post); }
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y);
    if (r < 16 || r > 130) return leave();
    ang.t = clamp((Math.atan2(y, x) * 180) / Math.PI, MIN, maxA);
    read.textContent = Math.round(Math.abs(ang.t - FA)) + "°";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "cheesevat",
  means: "A copper cheese kettle on a crane arm: the arm swings round its post toward the pointer, over the fire or away.",
  rules: [1, 3, 5, 8],
  range: [100, 130, 150],
  tour: [[209, 255], [99, 190], [301, 190], null],
  mount,
});
