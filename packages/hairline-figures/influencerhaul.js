/**
 * Influencer haul: a table on four legs with an unboxing set on it, a ring
 * light on its stand at the back, a parcel in the middle with four flaps,
 * and a phone on a tripod at the front, pointed at the parcel. The pointer
 * on the table opens the flaps: the nearer it comes to the parcel, the
 * further they fold out. At rest the flaps stand up, just opened, and the
 * ring light is bright. The slider is how far they can fold.
 *
 * The pattern: one continuous value from the pointer on a fixed plane (spring).
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TW = 96, TD = 52, TZ = 3, X0 = 38, X1 = 62, Y0 = 14, Y1 = 36, H = TZ + 14, REST = 100;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, -24], [TW, TD, -24], [TW, 0, -24], [0, TD, -24], [12, 14, TZ + 54], [50, 25, H + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the table: legs first, then the top
  for (const [x, y] of [[4, 4], [TW - 4, 4], [4, TD - 4], [TW - 4, TD - 4]]) {
    const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1, 0.5);
    put(solid(g), prism(P, front, r, i, -24, 0));
  }
  const [tr, ti] = rings(0, 0, TW, TD, 3, 1.4);
  put(solid(g), prism(P, front, tr, ti, 0, TZ));

  // the ring light: a weighted foot, a pole, a ring facing the parcel
  put(solid(g), prism(P, front, disc(12, 14, 5), disc(12, 14, 4), TZ, TZ + 1.5));
  const ring = (R) => { const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; pts.push(P(12, 14 + R * Math.cos(a), TZ + 42 + R * Math.sin(a))); } return poly(pts); };
  mk("path", { class: "nf", d: seg(P(12, 14, TZ + 1.5), P(12, 14, TZ + 31)) }, g);
  const light = mk("path", { class: "nf sil", d: ring(11) + ring(8) }, g);

  // the parcel: an open-topped box, then its flaps, far ones first
  const box = solid(g);
  const [br, bi] = rings(X0, Y0, X1, Y1, 1.5, 0.8);
  put(box, prism(P, front, br, bi, TZ, H));
  mk("path", { class: "nf lo", d: seg(P(X0 + 4, Y1, H - 4), P(X1 - 4, Y1, H - 4)) }, box.g);
  // each flap: hinge from a to b, inward direction, length
  const defs = [
    [[X0, Y0], [X1, Y0], [0, 1], (Y1 - Y0) / 2], [[X0, Y0], [X0, Y1], [1, 0], (X1 - X0) / 2],
    [[X1, Y0], [X1, Y1], [-1, 0], (X1 - X0) / 2], [[X0, Y1], [X1, Y1], [0, -1], (Y1 - Y0) / 2],
  ];
  const flaps = defs.map(() => mk("path", { class: "" }, g));

  // the tripod and the phone on it, nearest of all
  const apex = [86, 42, TZ + 20];
  mk("path", { class: "nf", d: [[80, 48], [93, 47], [87, 34]].map(([x, y]) => seg(P(x, y, TZ), P(...apex))).join("") }, g);
  const phone = solid(g);
  const [pr, pi] = rings(85, 36, 87, 48, 1, 0.4);
  put(phone, prism(P, front, pr, pi, TZ + 20, TZ + 42));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(87, 39, 1, 10), TZ + 38)) }, g);

  const ang = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    defs.forEach(([a, b, [ix, iy], L], k) => {
      const tip = (p) => P(p[0] + ix * L * c, p[1] + iy * L * c, H + L * s);
      flaps[k].setAttribute("d", poly([P(a[0], a[1], H), P(b[0], b[1], H), tip(b), tip(a)]));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the table top, which never moves
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -2 || x > TW + 2 || y < -2 || y > TD + 2) return -1;
    return clamp((Math.hypot(x - (X0 + X1) / 2, y - (Y0 + Y1) / 2) - 10) / 36, 0, 1);
  }
  function set(t) {
    const on = t >= 0;
    ang.t = on ? lerp(max, REST, t) : REST;
    light.classList.toggle("hi", !on);
    flaps.forEach((f) => f.classList.toggle("hi", on));
    read.textContent = on ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "influencerhaul",
  means: "An unboxing table with a ring light and a phone on a tripod: the nearer the pointer comes to the parcel, the wider its flaps fold out.",
  rules: [1, 3, 5, 8],
  range: [140, 185, 205],
  tour: [[232, 231], [180, 194], [168, 130], null],
  mount,
});
