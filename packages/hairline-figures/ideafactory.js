/**
 * Idea factory: a machine with a funnel full of raw bits on its top, two
 * gears on its side and a belt that carries light bulbs out of it. The
 * pointer's place along the belt sets how many bulbs have come out: they roll
 * to it, the gears turn with them and the bulb in front lights. At rest three
 * are out and the first is lit. The slider is the length of its rays.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 176, D = 60, MX = 58, MY = 54, MZ = 50, BZ = 15, BY = 27, N = 4, GAP = 28, X0 = 74, REST = 3, R = 9.6, TAU = Math.PI * 2;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let ray = value;
  const S = 1.8, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -7], [L, D, -7], [L, 0, -7], [0, D, -7], [10, 10, 84], [46, 8, 84]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ball = (c, r, n = 28) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * TAU), c[1] + r * Math.sin((i / n) * TAU)]);
  block(-4, -4, L, D + 2, -7, 0, 9, 2);
  // the machine, its chimney and its funnel
  block(0, 0, MX, MY, 0, MZ, 7, 2);
  block(5, 5, 15, 15, MZ, MZ + 26, 5, 1.4);
  const fx = 33, fy = 29;
  path(poly(ringAt(P, disc(fx, fy, 20), MZ + 25)), "sil");
  path(poly(ringAt(P, disc(fx, fy, 17.6), MZ + 25)), "nf lo");
  for (const [x, y, z, r] of [[27, 22, 27, 6.5], [40, 24, 27, 6], [32, 33, 27, 7]]) path(poly(ball(P(x, y, MZ + z), r * S)), "");
  // the near half of the funnel covers the lower part of the bits
  const half = (r, z) => Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 4 + (i / 24) * Math.PI; return P(fx + r * Math.cos(a), fy + r * Math.sin(a), z); });
  path(poly([...half(20, MZ + 25), ...half(7, MZ + 7).slice(-1), ...half(7, MZ).reverse(), half(7, MZ + 7)[0]]), "sil");
  path(open(half(7, MZ + 7)), "nf lo");

  // the hatch the bulbs come out of, and the belt under it
  const arch = (k) => { const q = [[BY - 13 + k, BZ - 4]]; for (let i = 0; i <= 14; i++) { const a = Math.PI - (i / 14) * Math.PI; q.push([BY + (13 - k) * Math.cos(a), 32 + (10 - k) * Math.sin(a)]); } q.push([BY + 13 - k, BZ - 4]); return q.map(([y, z]) => P(MX, y, z)); };
  path(poly(arch(0)), "");
  path(poly(arch(2)), "nf lo");
  const side = (y) => [[MX, 2], [MX, BZ]].concat(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return [L - 13 + 6.5 * Math.cos(a), BZ - 6.5 + 6.5 * Math.sin(a)]; })).map(([x, z]) => P(x, y, z));
  path(poly(hull(side(BY - 14).concat(side(BY + 14)))), "sil");
  path(open([P(MX, BY + 12.6, BZ), P(L - 12, BY + 12.6, BZ)]), "nf lo");
  let d = "";
  for (let x = MX + 12; x < L - 8; x += 22.5) d += poly(disc(x, BZ - 6.5, 3.4, 20).map((q) => P(q.u, BY + 14, q.v)));
  path(d, "nf lo");

  // the gears on the near side, each with its own thickness
  const gear = (x, z, r, n) => ({ x, z, r, n, back: path("", ""), face: path("", "sil"), hub: path(poly(disc(x, z, r * 0.36, 20).map((q) => P(q.u, MY + 4, q.v))), "nf lo") });
  const gears = [gear(19, 29, 13, 10), gear(43, 18, 9, 7)];
  function turn(q, a) {
    const pts = [];
    for (let i = 0; i < q.n; i++) for (const [f, r] of [[-0.3, 0.8], [-0.2, 1.06], [0.2, 1.06], [0.3, 0.8]]) { const t = a + ((i + f) / q.n) * TAU; pts.push([q.x + q.r * r * Math.cos(t), q.z + q.r * r * Math.sin(t)]); }
    q.back.setAttribute("d", poly(pts.map(([x, z]) => P(x, MY, z))));
    q.face.setAttribute("d", poly(pts.map(([x, z]) => P(x, MY + 4, z))));
  }

  // the bulbs: the first one out is the farthest along, so it is painted last
  const bulbs = [];
  for (let i = N - 1; i >= 0; i--) { const b = mk("g", {}, g); bulbs[i] = { rays: path("", "nf hi", b), cap: path("", "", b), glass: path("", i ? "sil" : "sil hi", b), wire: path("", i ? "nf lo" : "nf hi", b) }; }
  function bulb(b, x, lit) {
    const k = clamp((x - MX - 2) / 12, 0, 1), set = (el, v) => el.setAttribute("d", v);
    if (k <= 0) { for (const el of [b.rays, b.cap, b.glass, b.wire]) set(el, ""); return; }
    const c = P(x, BY, BZ + 19.5 * k), r = R * S * k, w = r * 0.34;
    set(b.cap, poly(hull(ringAt(P, disc(x, BY, 4.4 * k, 20), BZ).concat(ringAt(P, disc(x, BY, 4.4 * k, 20), BZ + 7 * k)))));
    set(b.glass, poly(hull(ball(c, r, 40).concat(ringAt(P, disc(x, BY, 4.8 * k, 20), BZ + 7 * k)))));
    const h = (w * 2) / 3;
    set(b.wire, `M${c[0] - w * 0.5} ${c[1] + r * 0.95}L${c[0] - w} ${c[1]}` + `q${h / 2} ${-w * 1.5} ${h} 0`.repeat(3) + `L${c[0] + w * 0.5} ${c[1] + r * 0.95}`);
    let q = "";
    if (lit) for (const a of [-126, -102, -78, -54]) { const t = (a * Math.PI) / 180; q += seg([c[0] + Math.cos(t) * (r + 5), c[1] + Math.sin(t) * (r + 5)], [c[0] + Math.cos(t) * (r + 5 + ray), c[1] + Math.sin(t) * (r + 5 + ray)]); }
    set(b.rays, q);
  }
  let last = NaN;
  function draw(n) {
    if (n === last) return;
    last = n;
    bulbs.forEach((b, i) => bulb(b, X0 + GAP * (n - 1 - i), i === 0));
    turn(gears[0], -n * 1.1);
    turn(gears[1], (n * 1.1 * 10) / 7 + 0.3);
  }
  const out = tween(REST), B = register(stage, (_dt, now) => { draw(tval(out, now)); return !tdone(out, now); });
  bag.add(B.unregister);
  // the hit: the bulbs' places along the belt, which never move
  const spots = Array.from({ length: N }, (_, i) => P(X0 + GAP * i, BY, BZ + 18)[0]);
  let act = null;
  function set(p) {
    const n = p ? spots.reduce((m, x, i) => (Math.abs(x - p[0]) < Math.abs(spots[m] - p[0]) ? i : m), 0) + 1 : 0;
    if (n === act) return;
    act = n;
    tset(out, n || REST, performance.now(), 0);
    read.textContent = n ? n + (n > 1 ? " ideas" : " idea") : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ray = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "ideafactory",
  means: "A machine that makes ideas: bulbs roll out along the belt to the pointer, the gears turn, and the bulb in front lights.",
  rules: [1, 5, 6, 8],
  range: [4, 8, 12],
  tour: [[186, 165], [293, 216], [222, 182], null],
  mount,
});
