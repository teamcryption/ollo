/**
 * Masterplan model: a display table on four legs carrying a model district,
 * with a river winding across it, a footbridge, and a park with a pond and
 * trees. The blocks near the pointer rise out of the table top, the nearest
 * to its full height and bright, the rest less the further off they stand.
 * At rest the district slopes from one tall tower. The slider is how far
 * the rise reaches.
 *
 * The pattern: a falloff on a spring per block (terrain); the hit is the
 * table top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 122, D = 94, T = 40;
// x0, y0, x1, y1, height, a set-back upper part, share of its height at rest
const BLOCKS = [
  [6, 6, 24, 25, 32, 1, 0.95], [30, 7, 45, 22, 18, 0, 0.8], [6, 33, 22, 51, 17, 0, 0.7], [28, 31, 44, 54, 25, 0, 0.55], [6, 60, 20, 85, 20, 0, 0.35], [25, 64, 35, 85, 13, 0, 0.3],
  [80, 6, 97, 22, 36, 1, 0.5], [102, 6, 116, 28, 20, 0, 0.35], [78, 29, 95, 46, 23, 0, 0.35], [101, 35, 116, 52, 29, 1, 0.22],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[0, 0, T], [W, D, 0], [W, 0, T], [0, D, T], [15, 15, T + 32], [88, 14, T + 36]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  for (const [x, y] of [[5, 5], [5, D - 11], [W - 11, 5], [W - 11, D - 11]]) box(g, x, y, x + 6, y + 6, 0, T - 5, 1, 0.8);
  box(g, 0, 0, W, D, T - 6, T, 4, 2);

  // the river: two banks and a thread of current
  const cx = (y) => 58 + 9 * Math.sin((y / D) * Math.PI * 1.6);
  const bank = (o, a = 1.5, b = D - 1.5) => open(Array.from({ length: 33 }, (_, i) => { const y = a + (b - a) * i / 32; return P(cx(y) + o, y, T); }));
  mk("path", { class: "nf", d: bank(-7) + bank(7) }, g);
  mk("path", { class: "nf lo", d: bank(-1.5, 8, 26) + bank(2, 34, 50) + bank(-1.5, 68, 86) }, g);

  const items = [];
  const add = (x, y, make) => items.push({ d: x + y, make });
  const blocks = BLOCKS.map(([x0, y0, x1, y1, h, tier, rest]) => ({ x0, y0, x1, y1, h, tier, rest, x: (x0 + x1) / 2, y: (y0 + y1) / 2, sp: spring(rest), last: NaN }));
  for (const b of blocks) add(b.x, b.y, (p) => { b.el = solid(p); b.fl = mk("path", { class: "nf lo" }, p); if (b.tier) b.up = solid(p); });
  add(60, 58, (p) => box(p, 49, 55, 73, 60, T, T + 3, 1, 0.7));
  // the park: a pond and trees
  add(60, 60, (p) => mk("path", { class: "nf lo", d: poly(ringAt(P, circ(1, 40).map((q) => ({ ...q, u: 92 + 11 * q.u, v: 73 + 6.5 * q.v })), T)) }, p));
  for (const [x, y, r] of [[74, 66, 4.2], [78, 84, 5], [92, 60.5, 3.8], [108, 63, 5], [112, 77, 4.2], [98, 86, 4.6], [60, 88, 3.8]]) add(x, y, (p) => {
    const c = P(x, y, T + 5 + r);
    mk("path", { class: "nf", d: seg(P(x, y, T), P(x, y, T + 6)) }, p);
    mk("path", { d: poly(hull(circ(r * C.S, 24).map((q) => [c[0] + q.u, c[1] + q.v]))) }, p);
  });
  items.sort((a, b) => a.d - b.d).forEach((it) => it.make(mk("g", {}, g)));

  function draw(b, f) {
    if (f === b.last) return;
    b.last = f;
    const h = Math.max(1.4, b.h * f), z1 = T + (b.tier ? h * 0.62 : h), [o, i] = rings(b.x0, b.y0, b.x1, b.y1, 1.2, 0.9);
    put(b.el, prism(P, front, o, i, T, z1));
    if (b.tier) { const [o2, i2] = rings(b.x0 + 3.5, b.y0 + 3.5, b.x1 - 3.5, b.y1 - 3.5, 1, 0.8); put(b.up, prism(P, front, o2, i2, z1, T + h)); }
    let d = "";
    for (let z = 5.5; z < z1 - T - 2; z += 5.5) d += open([P(b.x0 + 2, b.y1, T + z), P(b.x1 - 2, b.y1, T + z)]) + open([P(b.x1, b.y1 - 2, T + z), P(b.x1, b.y0 + 2, T + z)]);
    b.fl.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { let mv = false; for (const b of blocks) { if (stepS(b.sp, dt)) mv = true; draw(b, b.sp.x); } return mv; });
  bag.add(B.unregister);
  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], T) : [0, 0], on = !!p && x > -4 && y > -4 && x < W + 4 && y < D + 4;
    const ds = blocks.map((b) => Math.hypot(x - b.x, y - b.y)), k = on ? ds.indexOf(Math.min(...ds)) : 0;
    let up = 0;
    blocks.forEach((b, i) => {
      b.sp.t = on ? (i === k ? 1 : clamp(1.15 - ds[i] / reach, 0.06, 1)) : b.rest;
      if (b.sp.t > 0.4) up++;
      for (const e of [b.el, b.up]) if (e) e.sil.classList.toggle("hi", i === k);
    });
    read.textContent = on ? up + (up === 1 ? " block" : " blocks") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "campusmodel",
  means: "A masterplan model on its display table: the blocks near the pointer rise out of the table top, beside a river and a park.",
  rules: [1, 3, 5, 6],
  range: [30, 58, 90],
  tour: [[183, 95], [262, 176], [150, 170], null],
  mount,
});
