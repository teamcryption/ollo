/**
 * Shop checkout: a lane with a long belt of five groceries, a scanner window
 * with its upright screen, a card reader on the customer's side, the lane
 * light on its pole, and two paper bags at the end. The pointer's place along
 * the lane says how far the shopping has gone: the belt carries the goods
 * along, the one on the scanner is bright, and those past it hop into the
 * bags. At rest the second item is being scanned. The slider is the stagger.
 *
 * The pattern: a train of things along one line; the hit is the pointer's x
 * on the counter's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, L = 150, W = 40, Z = 26, SX = 87, STEP = 18, YC = 18, BAG = [117, 138], BH = 17, FAV = 1;
// each grocery: kind, half width, half depth, height, and the bag place it drops into
const GOODS = [
  { t: "box", a: 5, b: 8, h: 30, bag: 1, dy: -7 }, { t: "milk", a: 6, b: 7, h: 22, bag: 1, dy: 8 }, { t: "can", a: 5.6, b: 5.6, h: 17, bag: 0, dy: -8 },
  { t: "bottle", a: 5, b: 5, h: 23, bag: 0, dy: 7 }, { t: "box", a: 7, b: 10, h: 15, bag: 0, dy: 0 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.94);
  fit(C, [[-2, 0, 0], [L, W + 4, 0], [L, 0, 0], [-2, W + 4, 0], [0, 0, Z + 30], [84, 0, Z + 62], [L, 0, Z + 42]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const top = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), z));

  // the counter: plinth, body, the belt let into its top with its slats, the scanner window
  box(2, 2, L - 2, W - 2, 0, 4, 2, 1);
  const body = box(0, 0, L, W, 4, Z, 3, 1.4);
  mk("path", { class: "nf lo", d: seg(P(3, W, 9), P(L - 3, W, 9)) + [46, 100].map((x) => seg(P(x, W, 9), P(x, W, Z - 4))).join("") + seg(P(3, W, Z - 4), P(L - 3, W, Z - 4)) }, body.g);
  mk("path", { class: "nf", d: top(5, 5, SX - 12, W - 5, 2, Z) }, g);
  const slats = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: top(SX - 10, 7, SX + 10, W - 9, 2, Z) }, g);
  mk("path", { class: "nf lo", d: seg(P(SX - 5, 14, Z), P(SX + 5, 25, Z)) + seg(P(SX + 5, 14, Z), P(SX - 5, 25, Z)) }, g);

  // the lane light on its pole, then the cashier's screen on a stem, both behind the goods
  box(81, 1.5, 84, 4.5, Z, Z + 44, 1.5, 0.6);
  const lamp = circ(6.5, 24).map((q) => ({ ...q, u: q.u + 82.5, v: q.v + 3 })), li = circ(5.2, 24).map((q) => ({ ...q, u: q.u + 82.5, v: q.v + 3 }));
  put(solid(g), prism(P, front, lamp, li, Z + 44, Z + 60));
  box(100, 2, 104, 5, Z, Z + 14, 1, 0.5);
  const scr = box(90, 1, 114, 5, Z + 12, Z + 30, 1.4, 0.7);
  mk("path", { class: "nf lo", d: poly(rrect(92.5, Z + 14.5, 111.5, Z + 27.5, 1, 3).map((q) => P(q.u, 5, q.v))) + seg(P(95, 5, Z + 24), P(106, 5, Z + 24)) + seg(P(95, 5, Z + 20.5), P(102, 5, Z + 20.5)) }, scr.g);

  // the two bags, open at the top, with a fold line down the side
  const lane = mk("g", {}, g), bags = BAG.map((x) => {
    const s = box(x - 9, 4, x + 9, W - 6, Z, Z + BH, 1.4, 1, lane);
    mk("path", { class: "nf lo", d: top(x - 7.6, 5.4, x + 7.6, W - 7.4, 1, Z + BH) + open([[x - 7.6, Z + BH - 5], [x + 7.6, Z + BH - 5]].map(([u, z]) => P(u, W - 6, z))) + open([P(x + 9, 19, Z + BH - 1), P(x + 9, 19, Z + 8), P(x + 9, 12, Z + 1)]) + seg(P(x + 9, 19, Z + 8), P(x + 9, 26, Z + 1)) }, s.g);
    return { key: x, g: s.g };
  });
  const goods = GOODS.map((o, k) => { const s = solid(lane); return { ...o, k, s, m: mk("path", { class: "nf lo" }, s.g), u: tween(k - FAV), last: NaN, key: 0, g: s.g }; });

  // the card reader on the customer's edge
  const rd = box(62, W, 76, W + 5, 10, 30, 1.6, 0.8);
  mk("path", { class: "nf lo", d: poly(rrect(64, 21.5, 74, 27.8, 0.8, 3).map((q) => P(q.u, W + 5, q.v))) + [0, 1, 2].map((i) => [0, 1].map((j) => seg(P(65 + i * 3.2, W + 5, 18 - j * 3.4), P(66.8 + i * 3.2, W + 5, 18 - j * 3.4))).join("")).join("") }, rd.g);

  /** An item at u: 0 on the scanner, positive back along the belt, −1 and below in its bag. */
  function draw(o, u) {
    const t = clamp(-u, 0, 1), bx = BAG[o.bag], x = u > 0 ? SX - u * STEP : SX + (bx - SX) * t, y = YC + o.dy * t;
    const inBag = t > 0.8, rim = Z + BH;
    let z = Z + (rim - o.h * 0.35 - Z) * t + Math.sin(t * Math.PI) * 34;
    const zt = z + o.h;
    if (inBag) z = Math.max(z, rim);
    o.key = t > 0 ? bx + 0.5 + o.dy * 0.01 : x;
    const round = o.t === "can" || o.t === "bottle";
    const ring = (a, b) => (round ? circ(a, 24) : rrect(-a, -b, a, b, 1.2, 3)).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    const r = ring(o.a, o.b), i = ring(o.a - 1, o.b - 1);
    const arc = (rr, h) => open(ringAt(P, run(rr, front).slice(1, -1), h));
    let m = "";
    if (o.t === "milk" || o.t === "bottle") {
      // a shoulder: the gable's ridge on the carton, the neck and cap on the bottle
      const milk = o.t === "milk", r2 = milk ? ring(0.9, o.b) : ring(1.9, 1.9), h2 = zt + (milk ? 6 : 5), h3 = h2 + (milk ? 3 : 5);
      const a = ringAt(P, r, z).concat(ringAt(P, r, zt)), b = ringAt(P, r2, h2).concat(ringAt(P, r2, h3));
      if (milk) o.s.sil.setAttribute("d", poly(hull(a.concat(b))));
      else o.s.sil.setAttribute("d", poly(bottle(x, y, z, zt, h2, h3, o.a)));
      o.s.cr.setAttribute("d", arc(r, zt) + arc(r2, h2));
    } else put(o.s, prism(P, front, r, i, z, zt));
    if (zt - 8 > z) m += arc(r, zt - (o.t === "can" ? 3 : 6));
    if (zt - 14 > z && o.t !== "can") m += arc(r, zt - 12);
    o.m.setAttribute("d", m);
  }
  // a bottle's outline: the body, a shoulder in to the neck, and the neck's round top
  function bottle(x, y, z, z1, z2, z3, a) {
    const w = a * C.S, n = 1.9 * C.S, at = (zz) => P(x, y, zz), el = (zz, rr, a0, a1) => { const [cx, cy] = at(zz), q = []; for (let i = 0; i <= 10; i++) { const t = a0 + (a1 - a0) * i / 10; q.push([cx + rr * Math.cos(t), cy + rr * C.k * Math.sin(t)]); } return q; };
    const sh = (d) => { const p0 = at(z1), p1 = at(z2), q = []; for (let i = 0; i <= 8; i++) { const t = i / 8, e = t * t * (3 - 2 * t); q.push([p0[0] + d * (w + (n - w) * e), p0[1] + (p1[1] - p0[1]) * t]); } return q; };
    return [...el(z, w, 0, Math.PI), ...sh(-1), ...el(z3, n, Math.PI, 2 * Math.PI), ...sh(1).reverse()];
  }

  let painted = "", run0 = NaN;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const o of goods) { const u = tval(o.u, now); if (u !== o.last) { draw(o, u); o.last = u; } if (!tdone(o.u, now)) moving = true; }
    // the belt's slats run with the last item on it
    const b = goods[N - 1].last;
    if (b !== run0) { run0 = b; let d = ""; for (let i = 0; i < 8; i++) { const x = 8 + ((((i - b) * 9) % 72) + 72) % 72; if (x < SX - 14) d += seg(P(x, 6, Z), P(x, W - 6, Z)); } slats.setAttribute("d", d); }
    const order = [...goods, ...bags].sort((p, q) => p.key - q.key), key = order.map((o) => o.k ?? "b").join();
    if (key !== painted) { painted = key; for (const o of order) lane.appendChild(o.g); }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z + 8);
    if (x < -6 || x > L + 6 || y < -24 || y > W + 16) return -1;
    return clamp(Math.floor((x / L) * N), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? FAV : a;
    act = a;
    goods.forEach((o, k) => {
      tset(o.u, Math.max(-1, k - to), now, Math.abs(k - to) * stag);
      o.s.sil.classList.toggle("hi", k === to);
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " items" : " item");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "posscheckout",
  means: "A shop checkout: the pointer along the lane runs the belt, the item on the scanner is bright and those past it hop into the bags.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[108, 109], [204, 157], [300, 205], null],
  mount,
});
