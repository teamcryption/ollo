/**
 * Online banking: a phone lying on its back with a small bank standing on its
 * screen, steps, four columns and a pediment, a coin half way into a slot in
 * the roof's ridge, and six stacks of coins on the screen before it. The
 * pointer picks a stack: it grows tall, the stacks around it grow less,
 * staggered from it, and the coin drops into the roof. At rest the stacks are
 * low and uneven and the coin is bright. The slider is the stagger.
 *
 * The pattern: one of many on a plane; the hit is read on a fixed plane.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, L = 116, Z = 6, R = 8, T = 3, RIDGE = 55, XS = [13, 32, 51], YS = [65, 89];
const REST = [3, 1, 2, 1, 3, 1], TALL = [11, 7, 4, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, L, 0], [W, L, 0], [32, 27, RIDGE + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // the phone: its body, the screen's edge and the home bar
  box(0, 0, W, L, 0, Z, 10, 1.2);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(4, 4, W - 4, L - 4, 7, 8), Z)) + seg(P(24, L - 8, Z), P(40, L - 8, Z)) }, g);

  // the bank: two steps, the hall with its door, four columns, the beam and the pediment
  box(8, 8, 56, 50, Z, Z + 3);
  box(11, 10, 53, 46, Z + 3, Z + 6);
  box(15, 12, 49, 34, Z + 6, 37);
  mk("path", { class: "nf lo", d: open([P(28, 34, 12), P(28, 34, 28), P(36, 34, 28), P(36, 34, 12)]) }, g);
  const col = circ(3, 16), colIn = circ(2.2, 16);
  for (const x of [16, 26.7, 37.3, 48]) {
    const at = (q) => q.map((s) => ({ ...s, u: s.u + x, v: s.v + 40 }));
    put(solid(g), prism(P, front, at(col), at(colIn), Z + 6, 37));
  }
  box(11, 10, 53, 45, 37, 41);
  const tri = (y, b) => [P(10 + b * 2.4, y, 41 + b * 0.8), P(32, y, RIDGE - b * 1.4), P(54 - b * 2.4, y, 41 + b * 0.8)];
  const roof = solid(g);
  put(roof, { sil: poly(hull(tri(46, 0).concat(tri(9, 0)))), crease: open(tri(46, 0).slice(1)) + poly(tri(46, 1.7)) });

  // the coin in the roof's slot: only the part above the ridge is drawn
  const coin = solid(g), cz = tween(RIDGE + 4);
  let coinLast = NaN;
  function drawCoin(z) {
    if (z === coinLast) return;
    coinLast = z;
    const face = (x, r) => {
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([x, 27 + r * Math.cos(a), z + r * Math.sin(a)]); }
      return pts.map(([a, b, c]) => P(a, b, Math.max(c, RIDGE - 0.6)));
    };
    put(coin, { sil: poly(hull(face(30.6, 9.5).concat(face(33.4, 9.5)))), crease: poly(face(33.4, 7)) });
  }

  // the stacks, far to near: a cylinder with one arc for each coin
  const ring = circ(R, 32);
  const stacks = [];
  YS.forEach((y, r) => XS.forEach((x, c) => {
    const s = solid(g), at = ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    stacks.push({ r, c, x, y, s, at, near: at.filter((q) => q.nu + q.nv > -0.01), n: tween(REST[r * 3 + c]), last: NaN });
  }));
  function draw(k, n) {
    if (n === k.last) return;
    k.last = n;
    const top = Z + n * T, hole = k.at.map((q) => ({ u: k.x + (q.u - k.x) * 0.62, v: k.y + (q.v - k.y) * 0.62 }));
    let cr = poly(ringAt(P, hole, top));
    const s = k.near.slice().sort((a, b) => (a.u - a.v) - (b.u - b.v));
    for (let i = 0; i < n - 0.05; i++) cr += open(s.map((q) => P(q.u, q.v, top - i * T)));
    put(k.s, { sil: poly(hull(ringAt(P, k.at, Z).concat(ringAt(P, k.at, top)))), crease: cr });
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(cz, now);
    drawCoin(tval(cz, now));
    for (const k of stacks) { draw(k, tval(k.n, now)); if (!tdone(k.n, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z + 5);
    if (x < -6 || x > W + 6 || y < 48 || y > L + 4) return -1;
    let best = -1, bd = Infinity;
    stacks.forEach((k, i) => { const d = Math.hypot(k.x - x, k.y - y); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = stacks[a >= 0 ? a : Math.max(act, 0)];
    act = a;
    let sum = 0;
    stacks.forEach((k, i) => {
      const d = Math.abs(k.r - from.r) + Math.abs(k.c - from.c), n = a < 0 ? REST[i] : TALL[d];
      sum += n;
      tset(k.n, n, now, d * stag);
      k.s.sil.classList.toggle("hi", i === a);
    });
    tset(cz, a < 0 ? RIDGE + 4 : RIDGE - 4, now, 0);
    coin.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : sum + " coins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "onlinebanking",
  means: "A bank standing on a phone's screen: the coin stack under the pointer grows tall, and the stacks around it grow after it.",
  rules: [1, 2, 5, 9],
  range: [0, 45, 90],
  tour: [[115, 200], [188, 196], [220, 212], null],
  mount,
});
