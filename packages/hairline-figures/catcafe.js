/**
 * Cat cafe: a corner of a cafe with steps running up both walls, round tables
 * with cups, and five cats. The pointer picks a step by where it stands
 * across the wall; the leading cat hops to it and the others follow a step
 * behind each. At rest the first cats have set off, the leader bright. The
 * slider is the stagger between the cats.
 *
 * The pattern: one of many in a single row (riffle), hit on the fixed steps.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Chains of balls [x, y, z, r], each joined to the next: the outline of a soft body. */
function chains(P, S, list, cut = 0) {
  const ball = (c) => { const q = P(c[0], c[1], c[2]), r = Math.max(0.1, c[3] * S - cut); return Array.from({ length: 20 }, (_, i) => [q[0] + r * Math.cos(i * Math.PI / 10), q[1] + r * Math.sin(i * Math.PI / 10)]); };
  return list.map((ch) => ch.length < 2 ? poly(hull(ball(ch[0]))) : ch.slice(1).map((b, i) => poly(hull(ball(ch[i]).concat(ball(b))))).join("")).join("");
}
/** A soft body: its strokes first, then its fill over them, so only the outer line is left. */
function soft(parent) {
  const sil = mk("path", { class: "sil" }, parent), fo = mk("path", { class: "fo" }, parent), mark = mk("path", { class: "nf lo" }, parent);
  return { sil, dress(P, S, list, d = "") { sil.setAttribute("d", chains(P, S, list)); fo.setAttribute("d", chains(P, S, list, 0.7)); mark.setAttribute("d", d); } };
}
/** A local frame: f forward, s to the side, h up, turned by deg and scaled by k. */
const frame = (x, y, z, deg, k = 1) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return (f, q, h, r = 0) => [x + k * (f * c - q * s), y + k * (f * s + q * c), z + k * h, k * r]; };

const W = 104, H = 88, FAV = 3;
const STEPS = [[10, 90, 9], [10, 70, 18], [10, 50, 27], [10, 30, 36], [30, 10, 45], [50, 10, 54], [70, 10, 63], [90, 10, 72]];
const FLOOR = [[24, 92], [26, 70], [28, 48], [44, 28], [70, 28]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 1.78, C = Cam(45, 0.5, S);
  fit(C, [[0, W, -5], [W, 0, -5], [W, W, -5], [0, 0, H], [90, 10, 96]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, b = 1) => put(solid(g), prism(P, front, disc(x, y, r, 40), disc(x, y, r - b, 40), z0, z1));
  box(0, 0, W, W, 5, 2, -5, 0);
  mk("path", { d: poly(fillet([P(0, W - 3, 0), P(0, W - 3, H), P(0, 0, H), P(W - 3, 0, H), P(W - 3, 0, 0), P(W - 3, 4, 0), P(4, 4, 0), P(4, W - 3, 0)], [1, 4, 4, 4, 1, 1, 1, 1])), class: "sil" }, g);
  mk("path", { d: open([P(4, W - 4, H - 2), P(4, 4, H - 2), P(W - 4, 4, H - 2)]) + seg(P(4, 4, 0), P(4, 4, H - 2)), class: "nf lo" }, g);
  // a cat door at the foot of the right wall, round at the top
  const arch = [[58, 0], [58, 14], [61, 20], [66, 22], [71, 20], [74, 14], [74, 0]];
  mk("path", { d: poly(fillet(arch.map(([x, z]) => P(x, 4, z)), [1, 8, 8, 8, 8, 8, 1])), class: "nf" }, g);
  const planks = STEPS.map(([x, y, z], k) => (k < 4 ? box(4, y - 8, 17, y + 8, 2.5, 1, z - 2.5, z) : box(x - 7, 4, x + 7, 15, 2.5, 1, z - 2.5, z)));

  const cats = FLOOR.map((f, i) => ({ i, f, tail: mk("path", { class: "nf" }, g), b: soft(g), t: tween(Math.max(0, FAV - i)), last: NaN }));
  // the tables, a cup on each, and stools
  const stool = (x, y) => { drum(x, y, 2, 0, 9, 0.6); drum(x, y, 7, 9, 12); };
  const table = (x, y, r) => {
    drum(x, y, 7, 0, 1.6); drum(x, y, 1.8, 1.6, 17, 0.5); drum(x, y, r, 17, 19.5, 1.6); drum(x, y, 8, 19.5, 20.6, 1.2);
    mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => P(x + 4.6 + 2.6 * Math.cos(i * 0.314), y - 4.6 - 2.6 * Math.cos(i * 0.314), 25.4 + 3.4 * Math.sin(i * 0.314)))), class: "nf" }, g);
    put(solid(g), { sil: poly(hull(ringAt(P, disc(x, y, 3.4), 20.6).concat(ringAt(P, disc(x, y, 5.6), 30)))), crease: poly(ringAt(P, disc(x, y, 4.6), 30)) });
  };
  table(86, 54, 13); stool(62, 64); table(60, 90, 13); stool(88, 84);

  /** A sitting cat with its feet at [x, y, z], looking along deg. */
  function drawCat(c, t) {
    if (t === c.last) return;
    c.last = t;
    const n = Math.min(7, Math.floor(t)), q = t - n, at = (k) => (k === 0 ? [...c.f, 0] : STEPS[k - 1]), a = at(n), b = at(Math.min(8, n + 1));
    const hop = Math.sin(Math.PI * q) * 7, F = frame(lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q) + hop, 45 + (c.i % 2 ? 24 : -24), 1.5);
    const p = (f, s, h) => P(...F(f, s, h));
    c.tail.setAttribute("d", open([p(-2, 2.5, 1), p(-1, 5, 0.8), p(1, 6.6, 1.2), p(2, 7.4, 3), p(1.4, 7.6, 5)]));
    c.b.dress(P, S, [
      [F(-1, 0, 3.4, 3.5), F(0.6, 0, 8, 2.3)], [F(1.4, 0, 11.4, 3.1)], [F(2.4, 1.2, 6, 1), F(3.2, 1.2, 1, 1)], [F(2.4, -1.2, 6, 1), F(3.2, -1.2, 1, 1)],
      [F(1.4, 1.6, 12.6, 1.4), F(1.4, 2.5, 15.6, 0.25)], [F(1.4, -1.6, 12.6, 1.4), F(1.4, -2.5, 15.6, 0.25)],
    ], seg(p(4.2, 1.2, 11.8), p(4.2, 1.2, 11.2)) + seg(p(4.2, -1.2, 11.8), p(4.2, -1.2, 11.2)) + seg(p(3.4, 0, 1), p(3, 0, 5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cats) { drawCat(c, tval(c.t, now)); if (!tdone(c.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = STEPS.map(([x, y, z]) => P(x, y, z));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 24 && sy > 8 && sy < 300 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const n = a < 0 ? FAV : a + 1, now = performance.now();
    cats.forEach((c, i) => { tset(c.t, Math.max(0, n - i), now, i * stag); c.b.sil.classList.toggle("hi", i === 0); });
    read.textContent = a < 0 ? "rest" : Math.min(n, 5) + (n > 1 ? " cats" : " cat");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "catcafe",
  means: "A cat cafe with steps up its walls: the leading cat hops to the step under the pointer, and the others follow behind it.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[99, 212], [225, 125], [301, 114], null],
  mount,
});
