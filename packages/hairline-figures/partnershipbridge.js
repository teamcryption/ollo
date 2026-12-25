/**
 * Partnership bridge: two cliffs over water, each with half a bridge and a
 * person at its end, holding out a hand. The nearer the pointer is to the
 * middle, the farther both halves reach, until they join and the hands meet.
 * At rest the halves stand apart, the left one bright. The slider is how far
 * the halves draw back when the pointer is at the side.
 *
 * The pattern: one continuous value, read from the pointer's place across.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 200, D = 60, H = 50, A = 56, B0 = W - A, MID = W / 2, Y0 = 19, Y1 = 41, TOP = H + 3.5, REST = 0.24;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let back = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, 0, -8], [W, D, -8], [W, 0, -8], [0, D, -8], [12, 12, H + 34]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(-4, -4, W + 4, D + 4, 16, 10), rrect(-2, -2, W + 2, D + 2, 14, 10), -8, 0));
  for (const [x, y] of [[76, 46], [92, 22], [108, 50], [124, 34], [88, 62]]) { const [a, b] = P(x, y, 0); path(`M${a - 9} ${b}q4.5 -3.6 9 0t9 0`, "nf lo"); }

  /** A cliff: a rough block, wider at its foot, with ledges on its two near faces. */
  function cliff(x, ledges) {
    const shape = (k) => fillet([[4, 2], [A - 3, 0], [A, D - 8], [A - 9, D], [8, D], [0, D - 12]].map(([u, v]) => [x + A / 2 + (u - A / 2) * k, D / 2 + (v - D / 2) * k]), [5, 4, 4, 5, 6, 5], 4);
    const at = (k, z) => shape(k).map(([u, v]) => P(u, v, z));
    path(poly(hull(at(1.04, 0).concat(at(1, H * 0.45), at(0.98, H)))), "sil");
    // the crease: the near side of the top, from its right corner round to its left
    path(open(shape(0.92).slice(8, 28).map(([u, v]) => P(u, v, H))), "nf lo");
    for (const l of ledges) path(open(l.map(([u, v, z]) => P(x + u, v, z))), "nf lo");
  }
  function pine(x, y, h) {
    const [a, b] = P(x, y, H), w = h * 0.3;
    path(`M${a - 1.4} ${b}V${b - h * 0.3}h2.8V${b}Z`, "");
    for (const [z, k] of [[0.2, 1], [0.46, 0.72]]) path(poly(fillet([[a - w * k, b - h * z], [a + w * k, b - h * z], [a, b - h * (z + 0.52)]], [2, 2, 1.5], 3)), "sil");
  }
  const man = () => ({ body: path("", ""), arm: path("", "nf"), head: path("", "") });
  function stand(m, x, dir) {
    const y = (Y0 + Y1) / 2, h = P(x, y, TOP + 25), q = [];
    m.body.setAttribute("d", poly(hull(ringAt(P, disc(x, y, 5.6), TOP).concat(ringAt(P, disc(x, y, 3.4), TOP + 18)))));
    m.arm.setAttribute("d", seg(P(x + dir * 3.2, y, TOP + 15), P(x + dir * 10, y, TOP + 13)));
    for (let i = 0; i < 24; i++) q.push([h[0] + 7.4 * Math.cos(i * Math.PI / 12), h[1] + 7.4 * Math.sin(i * Math.PI / 12)]);
    m.head.setAttribute("d", poly(q));
  }
  /** The arch under a half, from its tip back to its cliff's foot. */
  const arch = (root, tip) => Array.from({ length: 15 }, (_, i) => { const t = i / 14; return P(lerp(tip, root, t), Y1, H - 1 - 17 * (1 - Math.sqrt(1 - t * t * 0.98))); });
  const rail = (x0, x1, y) => { const n = 3; let d = seg(P(x0, y, TOP + 8), P(x1, y, TOP + 8)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); d += seg(P(x, y, TOP), P(x, y, TOP + 8)); } return d; };

  cliff(0, [[[8, 60, 34], [24, 60, 30], [40, 60, 33]], [[14, 60, 16], [34, 60, 13]], [[57, 46, 12], [57, 30, 9]], [[56, 16, 36], [56, 6, 33]]]);
  pine(9, 14, 46); pine(22, 8, 34);
  const left = { sil: path("", "sil hi"), cr: path("", "nf lo"), r0: path("", "nf"), m: man(), r1: path("", "nf") };
  const right = { back: path("", "fo"), sil: path("", "sil"), cr: path("", "nf lo"), r0: path("", "nf") };
  cliff(B0, [[[8, 60, 32], [26, 60, 35], [42, 60, 30]], [[18, 60, 14], [40, 60, 17]], [[57, 48, 36], [57, 30, 32]], [[57, 34, 14], [57, 16, 18]]]);
  pine(B0 + 42, 9, 40);
  const road = path(open([P(B0, Y0, TOP), P(B0 + 36, Y0, TOP), P(B0 + 36, Y0, H), P(B0 + 36, Y1, H), P(B0, Y1, H)]), "sil");
  path(open([P(B0, Y1 - 1.5, TOP), P(B0 + 34.5, Y1 - 1.5, TOP), P(B0 + 34.5, Y0, TOP)]), "nf lo");
  right.m = man(); right.r1 = path("", "nf");

  let last = NaN;
  function draw(v) {
    if (Math.abs(v - last) < 0.0005) return;
    last = v;
    const e = lerp(8, MID - A, v), a = A + e, b = B0 - e, set = (el, d) => el.setAttribute("d", d);
    set(left.sil, poly([P(20, Y0, TOP), P(a, Y0, TOP), P(a, Y0, H - 1), ...arch(A, a), P(A, Y1, H), P(20, Y1, H), P(20, Y1, TOP)]));
    set(left.cr, open([P(20, Y1 - 1.5, TOP), P(a - 1.5, Y1 - 1.5, TOP), P(a - 1.5, Y0, TOP)]));
    const r = [P(B0, Y0, TOP), P(b, Y0, TOP), P(b, Y1, TOP), ...arch(B0, b)];
    set(right.back, poly([...r, P(B0, Y1, TOP)])); set(right.sil, open(r));
    set(right.cr, seg(P(b, Y1 - 1.5, TOP), P(B0, Y1 - 1.5, TOP)));
    set(left.r0, rail(24, a, Y0 + 1)); set(left.r1, rail(24, a, Y1 - 1));
    set(right.r0, rail(b, B0 + 32, Y0 + 1)); set(right.r1, rail(b, B0 + 32, Y1 - 1));
    stand(left.m, a - 10, 1); stand(right.m, b + 10, -1);
  }
  const s = spring(REST), B = register(stage, (dt) => { const on = stepS(s, dt); draw(s.x); return on; });
  bag.add(B.unregister);
  const mx = P(MID, D / 2, H)[0], half = mx - P(A * 0.6, D / 2, H)[0];
  function set(p) {
    const v = p ? 1 - clamp((Math.abs(p[0] - mx) - 8) / half, 0, 1) * back : REST;
    s.t = v;
    for (const el of [right.sil, road]) el.classList.toggle("hi", !!p);
    read.textContent = p ? Math.round(v * 100) + "%" : "rest";
    B.wake();
  }
  set(null);
  draw(REST);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { back = v; }, destroy: bag.dispose };
}

hairline({
  name: "partnershipbridge",
  means: "Two cliffs with half a bridge each: the nearer the pointer is to the middle, the farther the halves reach, until they join.",
  rules: [1, 3, 5, 6],
  range: [0.6, 0.85, 1],
  tour: [[120, 130], [200, 140], [290, 200], null],
  mount,
});
