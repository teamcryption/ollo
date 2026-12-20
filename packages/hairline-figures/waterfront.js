/**
 * Waterfront promenade: a paved quay that swells into a round lookout with a
 * kiosk on it, three long steps going down to the water, a row of trees with
 * benches between them, and two boats, a sailing boat and a low river
 * cruiser. The pointer's place along the quay draws them past each other:
 * the sail goes one way, the cruiser the other. At rest they are parted, the
 * sail bright. The slider is how far they run.
 *
 * The pattern: one continuous value from the pointer (spring).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 168, D = 112, H = 17, CX = 38;
// the promenade's edge: straight, with the lookout swelling out of it
const shore = (x, d) => 27 + d + 17 * (Math.abs(x - CX) < 38 ? Math.cos(((x - CX) / 38) * (Math.PI / 2)) ** 2 : 0);
const edge = (d) => Array.from({ length: 57 }, (_, i) => { const x = L - 2 - (i / 56) * (L - 4); return [x, shore(x, d)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.56);
  fit(C, [[0, 0, H + 34], [0, D, -5], [L, 0, -5], [L, D, -5]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const slide = (el, x) => { const q = P(x, 0, 0); el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); };

  // the water, then the quay from its lowest step up
  box(0, 0, L, D, -5, 0, 4, 1.6);
  for (const [d, z0, z1] of [[16.5, 0, 4], [11, 4, 8.3], [5.5, 8.3, 12.6], [0, 12.6, H]]) {
    const E = [[L, 2], [L, shore(L, d) - 2], ...edge(d), [0, shore(0, d) - 2]];
    line(poly(at(E, z1).concat(at(E, z0).reverse())), "sil");
    line(poly(at([[2, 0], [L - 2, 0], ...E, [0, 2]], z1)), "sil");
    if (!d) line(open(at(edge(-1.8), z1)));
  }
  let flags = ""; for (let x = 12; x < L; x += 12) flags += seg(P(x, 1, H), P(x, shore(x, -2), H));
  line(flags);

  const ball = (x, y, z, r) => { const p = P(x, y, z); return circ(r, 30).map((c) => [p[0] + c.u, p[1] + c.v]); };
  const tree = (x, y) => {
    box(x - 4, y - 4, x + 4, y + 4, H, H + 1.6, 1.4, 1);
    box(x - 1.2, y - 1.2, x + 1.2, y + 1.2, H + 1.6, H + 16, 1.2, 0.5);
    line(poly(hull([[12, 16], [12.6, 22], [9, 32], [3, 39]].flatMap(([r, z]) => circ(r, 24).map((c) => P(x + c.u * 0.82, y + c.v * 0.82, H + z))))), "sil");
    line(open(ball(x, y, H + 24, 8).slice(1, 9)) + open(ball(x, y, H + 30, 5).slice(13, 20)));
  };
  const bench = (x, y) => {
    for (const a of [1.5, 13]) box(x + a, y, x + a + 2, y + 6, H, H + 4, 0.8, 0.5);
    box(x, y - 0.6, x + 16.5, y + 0.8, H + 5.4, H + 11, 0.6, 0.5);
    box(x, y, x + 16.5, y + 6.4, H + 4, H + 5.4, 1, 0.9);
  };
  // the kiosk on the lookout: a round drum with a counter window and a pointed roof
  const ring = (r, z, n = 32) => circ(r, n).map((c) => P(CX + c.u, 22 + c.v, z));
  const drum = (r0, z0, r1, z1) => line(poly(hull(ring(r0, z0).concat(ring(r1, z1)))), "sil");
  tree(10, 10);
  drum(10.5, H, 10.5, H + 20);
  let bars = ""; for (let i = 0; i <= 8; i++) { const a = (-35 + i * 20) * (Math.PI / 180), c = Math.cos(a) * 10.5, s = Math.sin(a) * 10.5; bars += seg(P(CX + c, 22 + s, H + 9), P(CX + c, 22 + s, H + 18.5)); }
  const belt = (r, z) => open(Array.from({ length: 24 }, (_, i) => { const a = ((-40 + (i / 23) * 170) * Math.PI) / 180; return P(CX + r * Math.cos(a), 22 + r * Math.sin(a), z); }));
  line(bars + belt(10.5, H + 9) + belt(10.5, H + 6.5), "nf");
  drum(15, H + 19, 15, H + 21); drum(15, H + 21, 1, H + 34);
  let ribs = ""; for (let i = 0; i < 5; i++) { const a = ((-25 + i * 35) * Math.PI) / 180; ribs += seg(P(CX + 14.4 * Math.cos(a), 22 + 14.4 * Math.sin(a), H + 21), P(CX + Math.cos(a), 22 + Math.sin(a), H + 33)); }
  line(ribs); line(poly(ball(CX, 22, H + 35.5, 2.2)), "sil");
  tree(82, 12); bench(94, 13); tree(120, 12); bench(132, 13); tree(156, 12);

  // a hull along x, its bow toward +x: foot, gunwale and the deck inside it
  const hullOf = (p, y, n, w, h, sheer) => {
    const prof = Array.from({ length: 17 }, (_, i) => { const u = -1 + i / 8; return [u * n, w * (u < 0 ? 1 - 0.3 * u * u : Math.sqrt(Math.max(0, 1 - u ** 3)))]; });
    const plan = prof.concat(prof.slice(0, -1).reverse().map(([a, b]) => [a, -b])), up = (a) => h + sheer * Math.max(0, a / n) ** 2;
    const s = line(poly(hull(plan.map(([a, b]) => P(a * 0.9, y + b * 0.8, 0)).concat(plan.map(([a, b]) => P(a, y + b, up(a)))))), "sil", p);
    line(poly(plan.map(([a, b]) => P(a * 0.93, y + b * 0.82, up(a)))), "nf", p);
    line(open(prof.map(([a, b]) => P(a * 0.98, y + b * 0.97, up(a) - 2))), "nf lo", p);
    return s;
  };
  const wake = (p, y, n, w) => line(open([P(-n - 12, y - w - 1, 0), P(-n + 2, y - w * 0.4, 0)]) + open([P(-n - 12, y + w + 1, 0), P(-n + 2, y + w * 0.7, 0)]) + seg(P(-n - 9, y, 0), P(-n - 1, y, 0)), "nf", p);

  // the sailing boat: cabin, mast, and its two sails in the plane of the keel
  const sail = mk("g", {}, g), SY = 73, lit = [];
  wake(sail, SY, 21, 7);
  lit.push(hullOf(sail, SY, 21, 7.4, 5, 3));
  box(-9, SY - 3.6, 5, SY + 3.6, 5, 9, 2, 0.8, sail);
  const cloth = (a, b, c, bow) => { const q = (u, v, k) => { const o = []; for (let i = 0; i <= 10; i++) { const t = i / 10, e = Math.sin(t * Math.PI) * k; o.push(P(u[0] + (v[0] - u[0]) * t + e, SY, u[1] + (v[1] - u[1]) * t)); } return o; }; return poly([...q(a, b, 0), ...q(b, c, bow), ...q(c, a, 0)]); };
  lit.push(line(cloth([3, 12], [3, 60], [-21, 13], -4), "sil", sail));
  lit.push(line(cloth([6, 54], [6, 11], [23, 9], 0), "sil", sail));
  line([22, 32, 42].map((z) => seg(P(3, SY, z), P(3 - (60 - z) * 0.5 - 3 * Math.sin(((60 - z) / 47) * Math.PI), SY, z))).join(""), "nf lo", sail);
  line(seg(P(4.5, SY, 8), P(4.5, SY, 63)) + seg(P(4.5, SY, 11), P(-22, SY, 12)), "nf sil", sail);

  // the river cruiser: a long glazed saloon under a flat roof, a wheelhouse forward
  const ship = mk("g", {}, g), RY = 98, N = 33;
  wake(ship, RY, N, 8);
  hullOf(ship, RY, N, 8.6, 5, 2.5);
  box(-26, RY - 5.6, 13, RY + 5.6, 5, 14, 2, 1, ship);
  let win = ""; for (let i = 0; i < 5; i++) win += poly([P(-24 + i * 7.3, RY + 5.6, 7), P(-18.2 + i * 7.3, RY + 5.6, 7), P(-18.2 + i * 7.3, RY + 5.6, 12.6), P(-24 + i * 7.3, RY + 5.6, 12.6)]);
  line(win + poly([P(13, RY - 3.6, 8), P(13, RY + 3.6, 8), P(13, RY + 3.6, 12.6), P(13, RY - 3.6, 12.6)]), "nf", ship);
  box(-28, RY - 6.8, 15, RY + 6.8, 14, 15.6, 2.4, 1, ship);

  const REST = [112, 62], sp = REST.map((x) => spring(x));
  const last = [NaN, NaN], els = [sail, ship];
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, k) => { m = stepS(s, dt) || m; if (s.x !== last[k]) { last[k] = s.x; slide(els[k], s.x); } });
    return m;
  });
  bag.add(B.unregister);
  for (const e of lit) e.classList.add("hi");
  function move([sx, sy]) {
    // along the water, which never moves: the sail comes to the pointer, the cruiser goes the other way
    const u = clamp((unproj(C, sx, sy, 0)[0] - L / 2) / 52, -1, 1);
    sp[0].t = 84 + u * reach; sp[1].t = 86 - u * reach * 0.9;
    read.textContent = Math.round(sp[0].t / 2) + " m";
    B.wake();
  }
  const leave = () => { sp.forEach((s, k) => { s.t = REST[k]; }); read.textContent = "rest"; B.wake(); };
  bag.add(pointer(stage, { move, leave }));
  leave();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "waterfront",
  means: "A stepped promenade with trees, benches and a round kiosk: the pointer draws the sailing boat along it, and the cruiser goes the other way.",
  rules: [3, 1, 6, 8],
  range: [24, 36, 44],
  tour: [[130, 180], [255, 235], [180, 200], null],
  mount,
});
