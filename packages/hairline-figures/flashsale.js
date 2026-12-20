/**
 * Flash sale: a shop window with a big clock on its fascia and five price
 * tags hung on strings inside the glass. The pointer runs along the window:
 * the tag under it drops furthest, its neighbours less, and the clock's hand
 * sweeps round with it. At rest the tags hang at uneven lengths, one bright.
 * The slider is how far the tags drop.
 *
 * The pattern: a falloff along a row (terrain, in one line); the hit is the
 * window's front plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, mk, open, place, poly, prism, proj, rings, seg, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 122, D = 28, H = 72, N = 5, Y = D, X0 = 8, X1 = W - 8, Z0 = 9, Z1 = 56;
const XS = [20, 40.5, 61, 81.5, 102], REST = [5, 13, 4, 16, 8], FAV = 3, TW = 8, TL = 21, CX = 61, CZ = 78, CR = 20;

/** An extruded outline: front points F, the same points at the back B. Its silhouette and the visible front edges. */
function slab(F, B) {
  const n = F.length, e = [B[0][0] - F[0][0], B[0][1] - F[0][1]];
  let area = 0;
  F.forEach((p, i) => { const q = F[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const back = F.map((p, i) => { const q = F[(i + 1) % n]; return ((q[1] - p[1]) * e[0] - (q[0] - p[0]) * e[1]) * Math.sign(area) > 1e-6; });
  const out = [], cr = [];
  F.forEach((p, i) => {
    const a = back[(i + n - 1) % n], b = back[i];
    out.push(a ? B[i] : p);
    if (a !== b) out.push(b ? B[i] : p);
    if (b) cr.push(seg(p, F[(i + 1) % n]));
  });
  return { sil: poly(out), crease: cr.join("") };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-5, -3, -5], [W + 5, D + 11, -5], [W + 5, -3, -5], [-5, D + 11, -5], [0, 0, H], [CX, D, CZ + CR]], 200, 164);
  const P = proj(C), front = facing(C), F = (x, z) => P(x, Y, z);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-5, -3, W + 5, D + 11, -5, 0, 4, 1.4);
  box(0, 0, W, D, 0, H, 2.5, 1.2);
  // a side door, round the corner
  mk("path", { class: "nf lo", d: open([P(W, 21, 0), P(W, 21, 40), P(W, 8, 40), P(W, 8, 0)]) + seg(P(W, 18, 19), P(W, 18, 23)) }, g);
  // the window: its opening, and the floor and back corner seen through it
  mk("path", { class: "sil", d: poly(fillet([F(X0, Z0), F(X1, Z0), F(X1, Z1), F(X0, Z1)], [3, 3, 3, 3], 4)) }, g);
  mk("path", { class: "nf lo", d: open([F(X0 + 1, Z0 + 1), F(X0 + 18, Z0 + 14.7), F(X1, Z0 + 14.7)]) + seg(F(X0 + 18, Z0 + 14.7), F(X0 + 18, Z1)) }, g);

  const tags = XS.map((x, k) => {
    const grp = mk("g", {}, g), str = mk("path", { class: "nf" }, grp), el = solid(grp), marks = mk("path", { class: "nf lo" }, grp);
    return { k, x, str, el, marks, s: spring(REST[k]), last: NaN };
  });
  box(-1.5, D - 1, W + 1.5, D + 4, 57, 60, 1.2, 0.6);
  // lamps along the fascia, either side of the clock
  for (const x of [8, 20, 32, 90, 102, 114]) place(mk("circle", { class: "dot m", r: 2.2 }, g), F(x, 66));
  // the clock: a thick disc on the fascia
  const disc = (r, y) => Array.from({ length: 56 }, (_, i) => P(CX + r * Math.sin(i / 28 * Math.PI), y, CZ + r * Math.cos(i / 28 * Math.PI)));
  const YC = D + 7, clock = solid(g);
  put(clock, slab(disc(CR, YC), disc(CR, D)));
  const pol = (r, a) => P(CX + r * Math.sin(a), YC, CZ + r * Math.cos(a));
  let ticks = poly(disc(CR - 2.6, YC));
  for (let i = 0; i < 12; i++) ticks += seg(pol(CR - (i % 3 ? 5.5 : 7.5), i * Math.PI / 6), pol(CR - 4, i * Math.PI / 6));
  mk("path", { class: "nf lo", d: ticks }, g);
  const hands = mk("path", { class: "nf sil" }, g);
  place(mk("circle", { class: "dot m", r: 2.4 }, g), P(CX, YC, CZ));
  const hand = spring(1.1);
  let lastA = NaN;

  function draw(t) {
    if (t.s.x === t.last) return;
    t.last = t.s.x;
    const z = Z1 - t.s.x, w = TW;
    const shape = [[t.x - 3.6, z], [t.x + 3.6, z], [t.x + w, z - 5.5], [t.x + w, z - TL], [t.x - w, z - TL], [t.x - w, z - 5.5]];
    const at = (y) => fillet(shape.map(([x, zz]) => P(x, y, zz)), [1.5, 1.5, 2, 3, 3, 2], 4);
    put(t.el, slab(at(Y), at(Y - 2)));
    t.str.setAttribute("d", seg(F(t.x, Z1 + 1), F(t.x, z - 4)));
    const ring = Array.from({ length: 12 }, (_, i) => F(t.x + 1.5 * Math.cos(i * Math.PI / 6), z - 4.6 + 1.5 * Math.sin(i * Math.PI / 6)));
    t.marks.setAttribute("d", poly(ring) + seg(F(t.x - 4.5, z - 11.5), F(t.x + 4.5, z - 11.5)) + seg(F(t.x - 4.5, z - 15.5), F(t.x + 1.5, z - 15.5)));
  }
  const B = register(stage, (dt) => {
    let moving = stepS(hand, dt);
    for (const t of tags) { if (stepS(t.s, dt)) moving = true; draw(t); }
    if (hand.x !== lastA) { lastA = hand.x; hands.setAttribute("d", seg(pol(0, 0), pol(CR - 6, hand.x)) + seg(pol(0, 0), pol(9, hand.x / 12 - 1.1))); }
    return moving;
  });
  bag.add(B.unregister);

  const O = F(0, 0), U = F(1, 0), V = F(0, 1);
  function aim(p) {
    let x = null;
    if (p) {
      const q = (p[0] - O[0]) / (U[0] - O[0]), z = (p[1] - O[1] - q * (U[1] - O[1])) / (V[1] - O[1]);
      if (q > -12 && q < W + 25 && z > -20 && z < 105) x = clamp(q, XS[0], XS[N - 1]);
    }
    const on = x === null ? FAV : Math.round((x - XS[0]) / (XS[1] - XS[0]));
    tags.forEach((t, k) => {
      const d = x === null ? 0 : Math.abs(t.x - x) / 20.5;
      t.s.t = x === null ? REST[k] : clamp(3 + 21 * Math.exp(-d * d * 0.55) * reach, 2, 24.5);
      t.el.sil.classList.toggle("hi", k === on);
    });
    const f = x === null ? 0 : (x - XS[0]) / (XS[N - 1] - XS[0]);
    hand.t = x === null ? 1.1 : 1.8 + f * 4.2;
    read.textContent = x === null ? "rest" : Math.round(10 + f * 60) + "% off";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "flashsale",
  means: "A shop window in a flash sale: the price tag under the pointer drops, its neighbours follow, and the clock's hand sweeps.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.1],
  tour: [[156, 159], [241, 202], [127, 145], null],
  mount,
});
