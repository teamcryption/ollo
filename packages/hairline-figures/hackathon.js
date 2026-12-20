/**
 * Hackathon: five laptops round a table, a stool at each, an open pizza box in the
 * middle, cables running in under it, and a countdown clock standing behind. The
 * pointer goes round the table as round a clock: the clock's hand follows it
 * through the day, the laptop it passes opens wide and the others close
 * with distance. At rest the lids stand at different angles, one bright. The
 * slider is how quickly the hand and the lids follow.
 *
 * The pattern: a continuous aim (terrain's spring); the hit is on the table
 * top's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, R = 47, TZ = 24, H0 = 24, HW = 12.5, DEP = 16, HOURS = 24, RESTH = 15.5, FAV = 1;
const LIDS = [24, 108, 62, 104, 76], TAU = Math.PI * 2, Q = Math.SQRT1_2;
const wrap = (a) => a - Math.round(a);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-45, 45, 0], [45, -45, 0], [45, 45, 0], [-42, -42, 73]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cyl = (r, z0, z1, b, n = 64) => put(solid(g), prism(P, front, circ(r, n), b ? circ(r - b, n) : null, z0, z1));
  const line = (d, cls = "nf lo", p = g) => mk("path", { class: cls, d }, p);

  cyl(64, 0, 2, 1.6, 80);
  // the countdown clock: a round dial on two legs, turned to face the viewer
  const CB = -33, face = (u, v, d = 0) => P(CB + (u + d) * Q, CB + (-u + d) * Q, 54 + v);
  for (const u of [-9, 9]) line(poly(hull([face(u - 1.3, -52), face(u + 1.3, -52), face(u - 1.3, -10), face(u + 1.3, -10)])), "sil");
  const ring = (r, d, n = 64) => circ(r, n).map((q) => face(q.u, q.v, d));
  line(poly(hull(ring(22, -5).concat(ring(22, 0)))), "sil");
  line(poly(ring(20, 0)));
  const clockAt = (h, r) => { const a = (h / HOURS) * TAU; return face(r * Math.sin(a), r * Math.cos(a)); };
  let ticks = "";
  for (let h = 0; h < HOURS; h++) ticks += seg(clockAt(h, h % 6 ? 17 : 14.6), clockAt(h, 18.6));
  line(ticks);
  const gone = line("", "nf"), hand = line("", "nf sil");

  // a round stool at each place: the far ones painted before the table, the near ones after
  const stool = (i) => {
    const a = ((i * 72 + 9) * Math.PI) / 180, at = (r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + 52 * Math.cos(a), v: q.v + 52 * Math.sin(a) }));
    put(solid(g), prism(P, front, at(5, 28), null, 2, 3.4));
    put(solid(g), prism(P, front, at(1.6, 16), null, 3.4, 12));
    put(solid(g), prism(P, front, at(8, 40), at(6.8, 40), 12, 15));
  };
  [3, 4, 2].forEach(stool);
  // the table
  cyl(22, 2, 4.5, 1.4);
  cyl(4, 4.5, TZ - 3, 0, 28);
  cyl(R, TZ - 3, TZ, 1.6, 80);

  [0, 1].forEach(stool);

  // cables, in under the pizza box
  const laps = [];
  for (let i = 0; i < N; i++) laps.push({ i, a: ((i * 72 + 9) * Math.PI) / 180 });
  for (const l of laps) {
    const p = [], o = [Math.cos(l.a), Math.sin(l.a)];
    for (let k = 0; k <= 14; k++) { const r = 8 + k * 1.3, w = 4 * Math.sin((k / 14) * TAU) + 5; p.push(P(o[0] * r - o[1] * w, o[1] * r + o[0] * w, TZ)); }
    line(open(p));
    Object.assign(l, { x: o[0] * 32, y: o[1] * 32, o });
    l.h = (Math.atan2(l.x - l.y, -(l.x + l.y)) / TAU + 1) % 1;
  }

  const pizza = { x: -2, y: -2 };
  for (const it of [...laps, pizza].sort((p, q) => p.x + p.y - q.x - q.y)) {
    if (it === pizza) {
      const [lr, li] = rings(-13, -11, -11, 11, 0.8, 0.4), [br, bi] = rings(-11, -11, 11, 11, 1.2, 0.9);
      put(solid(g), prism(P, front, lr, li, TZ, TZ + 21));
      put(solid(g), prism(P, front, br, bi, TZ, TZ + 3));
      // the pizza, one slice gone
      const at = (r, a) => P(r * Math.cos(a), r * Math.sin(a), TZ + 3), arc = (r) => { const p = []; for (let k = 0; k <= 30; k++) p.push(at(r, 0.9 + (k / 30) * TAU * 0.833)); return p; };
      line(poly([at(0, 0), ...arc(9.2)]), "nf");
      line(open(arc(7.6)) + [1, 2, 3, 4].map((k) => seg(at(0, 0), at(7.6, 0.9 + (k * TAU) / 6))).join(""));
      continue;
    }
    const grp = mk("g", {}, g), [cx, sx] = it.o;
    const turn = (r) => r.map((q) => ({ u: q.u * cx - q.v * sx, v: q.u * sx + q.v * cx, nu: q.nu * cx - q.nv * sx, nv: q.nu * sx + q.nv * cx }));
    const [br, bi] = rings(H0, -HW, H0 + DEP, HW, 1.8, 0.8);
    put(solid(grp), prism(P, front, turn(br), turn(bi), TZ, TZ + 1.8));
    const onB = (x0, y0, x1, y1) => poly(turn(rrect(x0, y0, x1, y1, 0.7, 3)).map((q) => P(q.u, q.v, TZ + 1.8)));
    line(onB(H0 + 2.4, -HW + 2, H0 + 9, HW - 2) + onB(H0 + 10.6, -3.4, H0 + 14.4, 3.4) + seg(P((H0 + 5.7) * cx - 10.5 * -sx, (H0 + 5.7) * sx - 10.5 * cx, TZ + 1.8), P((H0 + 5.7) * cx + 10.5 * -sx, (H0 + 5.7) * sx + 10.5 * cx, TZ + 1.8)), "nf lo", grp);
    it.lid = line("", "sil", grp);
    it.scr = line("", "nf lo", grp);
    it.sp = spring(LIDS[it.i], { k: 100 * value, c: 18 * Math.sqrt(value), eps: 0.05 });
    it.last = NaN;
  }

  const LID = rrect(-HW, 0, HW, DEP, 1.8, 4), INN = rrect(-HW + 1.6, 1.6, HW - 1.6, DEP - 1.6, 0.8, 3), MARK = circ(2, 16).map((q) => ({ u: q.u, v: q.v + DEP / 2 }));
  function draw(l) {
    if (Math.abs(l.sp.x - l.last) < 0.02) return;
    l.last = l.sp.x;
    const f = (l.sp.x * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f), [ox, oy] = l.o;
    // a point of the lid: across u, s up from the hinge, t through its thickness to the back
    const at = (u, v, t) => { const r = H0 + v * c - t * s, z = TZ + 2 + v * s + t * c; return P(ox * r - oy * u, oy * r + ox * u, z); };
    l.lid.setAttribute("d", poly(hull(LID.map((q) => at(q.u, q.v, 0)).concat(LID.map((q) => at(q.u, q.v, 1.2))))));
    const seen = s * (ox + oy) * 0.612 - c * 0.5 > 0;
    l.scr.setAttribute("d", seen ? poly(INN.map((q) => at(q.u, q.v, 0))) + [[12, -2], [9.4, 4], [6.8, 0]].map(([v, e]) => seg(at(-8, v, 0), at(e, v, 0))).join("") : poly(MARK.map((q) => at(q.u, q.v, 1.2))));
  }
  const hs = spring(RESTH / HOURS, { k: 100 * value, c: 18 * Math.sqrt(value), eps: 0.0005 });
  let hl = NaN;
  function drawHand() {
    if (Math.abs(hs.x - hl) < 1e-4) return;
    hl = hs.x;
    const h = (((hs.x % 1) + 1) % 1) * HOURS, p = [];
    for (let k = 0; k <= 48; k++) p.push(clockAt((h * k) / 48, 11));
    gone.setAttribute("d", open(p));
    hand.setAttribute("d", seg(clockAt(h, 0), clockAt(h, 16)));
  }
  const B = register(stage, (dt) => {
    let m = stepS(hs, dt);
    drawHand();
    for (const l of laps) { if (stepS(l.sp, dt)) m = true; draw(l); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let h = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x, y);
      if (r < R + 22) h = r < 5 ? ((hs.t % 1) + 1) % 1 : (Math.atan2(x - y, -(x + y)) / TAU + 1) % 1;
    }
    hs.t += wrap((h === null ? RESTH / HOURS : h) - hs.t);
    let near = laps[FAV], bd = 9;
    for (const l of laps) {
      const d = h === null ? 0 : Math.abs(wrap(h - l.h));
      if (h !== null && d < bd) { bd = d; near = l; }
      l.sp.t = h === null ? LIDS[l.i] : 8 + 104 * Math.max(0, 1 - Math.max(0, d - 0.07) / 0.26);
    }
    for (const l of laps) l.lid.classList.toggle("hi", l === near);
    read.textContent = h === null ? "rest" : Math.round(h * HOURS) + " h";
    B.wake();
  }
  drawHand();
  laps.forEach(draw);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of [hs, ...laps.map((l) => l.sp)]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "hackathon",
  means: "Laptops round a pizza box under a countdown clock: the pointer goes round the table, the hand follows and the laptop it passes opens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[128, 225], [253, 216], [128, 169], null],
  mount,
});
