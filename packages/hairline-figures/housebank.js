/**
 * House bank: a money box in the shape of a house, a door and windows in its
 * walls, a gabled roof for a lid, and a coin standing half way into the slot
 * along the ridge. The pointer picks a place in the box: the roof lifts off,
 * the coin drops through the slot, and the stacks of coins inside grow, tallest
 * under the pointer. At rest the lid is barely open and the coin is bright.
 * The slider is the stagger.
 *
 * The pattern: a falloff over a small grid; the hit is on the stacks' rest pose.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 76, D = 54, ZW = 32, RISE = 28, OV = 5, TH = 4, CH = 3.2, CR = 9.5, COIN = 16, LIFT = 48, LOW = 5;
const COUNT = [[5, 4, 6], [4, 6, 3]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95), ZT = ZW + RISE + TH;
  fit(C, [[-10, -10, -4], [W + 10, D + 10, -4], [W + 10, -10, -4], [-10, D + 10, -4], [-OV, D / 2, ZT + LIFT], [W / 2, D / 2, ZT + LIFT + 4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-10, -10, W + 10, D + 10, 6, 2), -4, 0));

  // the open box: its back, then the stacks, then the near walls over them
  const [o] = rings(0, 0, W, D, 2, 1), [i] = rings(3, 3, W - 3, D - 3, 1.2, 0.5);
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, o, 0), ...ringAt(P, o, ZW)])) }, g);
  mk("path", { class: "nf lo", d: seg(P(3, 3, ZW), P(3, 3, 8)) }, g);
  const stacks = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = 15 + c * 23, y = 16 + r * 22, f = run(disc(x, y, CR), front).slice(2, -2), s = solid(g);
    stacks.push({ x, y, f, s, rest: COUNT[r][c], h: tween(COUNT[r][c] * CH), last: NaN });
  }
  const of = run(o, front), nf = run(i, front);
  mk("path", { class: "fo", d: poly([...ringAt(P, of, 0), ...ringAt(P, nf, ZW).reverse()]) }, g);
  mk("path", { class: "nf sil", d: poly([...ringAt(P, of, 0), ...ringAt(P, of, ZW).reverse()]) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, nf, ZW)) }, g);
  const win = (f) => poly([f(0, 0), f(1, 0), f(1, 1), f(0, 1)]) + seg(f(0.5, 0), f(0.5, 1)) + seg(f(0, 0.5), f(1, 0.5));
  for (const x of [8, 54]) mk("path", { class: "nf lo", d: win((a, b) => P(x + a * 14, D, 11 + b * 13)) }, g);
  mk("path", { class: "nf", d: open([P(31, D, 0), P(31, D, 22), P(45, D, 22), P(45, D, 0)]) }, g);
  mk("path", { class: "nf lo", d: win((a, b) => P(W, 34 - a * 14, 11 + b * 13)) + seg(P(42, D, 10), P(42, D, 12)) }, g);
  put(solid(g), prism(P, front, ...rings(29, D, 47, D + 6, 1, 0.8), 0, 2.4));

  // the roof: far slope, gable end, the coin in the ridge, then the near slope in front of it
  const roof = mk("g", {}, g), ym = D / 2, k = RISE / ym;
  const E = (pts, x) => fillet(pts, pts.map(() => 0.7), 3).map(([y, z]) => P(x, y, z));
  const tri = [[0, ZW], [D, ZW], [ym, ZW + RISE]];
  function slab(ye, par) {
    const ze = ZW - OV * k, q = [[ye, ze], [ym, ZW + RISE], [ym, ZW + RISE + TH], [ye, ze + TH]];
    mk("path", { class: "sil", d: poly(hull([...E(q, -OV), ...E(q, W + OV)])) }, par);
    mk("path", { class: "nf lo", d: poly(E(q, W + OV)) }, par);
  }
  mk("path", { class: "sil", d: poly(hull([...E(tri, 0), ...E(tri, W)])) }, roof);
  slab(-OV, roof);
  const coin = mk("g", {}, roof), round = (r, y) => {
    const out = [];
    for (let n = 0; n < 44; n++) { const a = (n / 44) * Math.PI * 2; out.push(P(W / 2 + r * Math.cos(a), y, ZW + RISE + TH + r * Math.sin(a))); }
    return out;
  };
  mk("path", { class: "sil hi", d: poly(hull([...round(COIN, ym - 2), ...round(COIN, ym + 1.4)])) }, coin);
  const coinSil = coin.lastChild;
  mk("path", { class: "nf lo", d: poly(round(COIN - 1, ym + 1.4)) + poly(round(COIN - 5, ym + 1.4)) }, coin);
  slab(D + OV, roof);
  // the slot's lip along the ridge, and two courses of tiles on the near slope
  const on = (x, t, up = TH) => P(x, ym + t * (ym + OV), ZW + RISE + up - t * (ym + OV) * k);
  mk("path", { class: "nf lo", d: poly([on(16, 0.06), on(W - 16, 0.06), on(W - 16, 0.16), on(16, 0.16)]) + seg(on(-OV + 1, 0.45), on(W + OV - 1, 0.45)) + seg(on(-OV + 1, 0.73), on(W + OV - 1, 0.73)) }, roof);

  const lift = tween(LOW), drop = tween(0);
  let lastL = NaN, lastD = NaN;
  const shift = (el, z) => el.setAttribute("transform", `translate(0 ${(P(0, 0, z)[1] - P(0, 0, 0)[1]).toFixed(2)})`);
  function draw(s, h) {
    if (h === s.last) return;
    s.last = h;
    const p = prism(P, front, disc(s.x, s.y, CR), disc(s.x, s.y, CR - 2.6), 1, 1 + h);
    for (let z = CH; z < h - 1; z += CH) p.crease += open(ringAt(P, s.f, 1 + z));
    put(s.s, p);
  }
  const B = register(stage, (_dt, now) => {
    for (const s of stacks) draw(s, tval(s.h, now));
    const l = tval(lift, now), d = tval(drop, now);
    if (l !== lastL) shift(roof, lastL = l);
    if (d !== lastD) shift(coin, lastD = d);
    return [lift, drop, ...stacks.map((s) => s.h)].some((t) => !tdone(t, now));
  });
  bag.add(B.unregister);

  const mids = stacks.map((s) => P(s.x, s.y, ZW));
  function hit([sx, sy]) {
    if (sx < 90 || sx > 310 || sy < 70 || sy > 305) return -1;
    let best = 0, bd = Infinity;
    mids.forEach((m, n) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = n; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), c = stacks[a < 0 ? 4 : a];
    let sum = 0;
    act = a;
    for (const s of stacks) {
      const d = Math.hypot(s.x - c.x, s.y - c.y) / 22, n = a < 0 ? s.rest : Math.max(s.rest, Math.round(14 - d * 2.6));
      sum += n;
      tset(s.h, n * CH, now, d * stag);
      s.s.sil.classList.toggle("hi", a >= 0 && s === c);
    }
    tset(lift, a < 0 ? LOW : LIFT, now, 0);
    tset(drop, a < 0 ? 0 : -COIN - 5, now, 0);
    coinSil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : sum + " coins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "housebank",
  means: "A house-shaped money box: its roof lifts, the coin drops in, and the stack under the pointer grows tallest.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 120],
  tour: [[140, 190], [185, 200], [250, 210], null],
  mount,
});
