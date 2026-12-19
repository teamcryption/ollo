/**
 * Kitchen island: a run of six drawers under a thick worktop that turns down
 * to the floor at both ends, with a sink and tap, a bowl of fruit, and a
 * stool at the overhang. The drawer under the pointer pulls out, and those
 * around it ease out less, staggered from it. At rest one drawer stands half
 * open, bright. The slider is the stagger.
 *
 * The pattern: one of many on a face (depositboxes). A tween per drawer; the
 * hit is read on the cabinet's face plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 138, D = 46, H = 46, TT = 5, CX0 = 6, CX1 = 94, F = 41, OUT = 30, FAV = 4;
const ZS = [[4, 16], [17, 29], [30, 40]], CW = (CX1 - CX0) / 2, REST = [1, 1.6, 4, 2, 17, 1.4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-5, -5, -3], [W + 5, D + 34, -3], [W + 5, -5, 0], [-5, D + 34, -3], [0, 0, H], [34, 12, H + 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const line = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const disc = (x, y, R) => circ(R, 40).map((q) => ({ ...q, u: x + q.u, v: y + q.v }));
  const ball = (p, R) => line(poly(circ(R, 28).map((q) => [p[0] + q.u, p[1] + q.v])), "");
  const cone = (x, y, R0, z0, R1, z1) => put(solid(g), {
    sil: poly(hull(ringAt(P, disc(x, y, R0), z0).concat(ringAt(P, disc(x, y, R1), z1)))), crease: poly(ringAt(P, disc(x, y, R1 - 1), z1)),
  });

  box(-5, -5, W + 5, D + 34, -3, 0, 4, 1.6);
  // the far waterfall, the plinth, the cabinet
  box(0, 0, 5, D, 0, H - TT);
  box(CX0, 3, CX1, F - 3, 0, 4);
  box(CX0, 2, CX1, F, 3, H - TT);

  const drawers = [];
  for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
    const dg = mk("g", {}, g);
    drawers.push({
      r, x0: CX0 + c * CW + 0.8, x1: CX0 + (c + 1) * CW - 0.8, z0: ZS[r][0], z1: ZS[r][1],
      body: solid(dg), well: line("", "lo", dg), ribs: line("", "nf lo", dg), panel: solid(dg), pull: line("", "nf", dg),
      s: tween(REST[c * 3 + r]), last: NaN,
    });
  }
  function draw(d, s) {
    const y = F + s, zt = d.z1 - 2, [b, bi] = rings(d.x0 + 1.4, F, d.x1 - 1.4, y, 0.6, Math.min(0.4, s * 0.3)), wide = s > 4;
    put(d.body, { sil: prism(P, front, b, bi, d.z0 + 1, zt).sil, crease: "" });
    // the open top, with its two dividers
    d.well.setAttribute("d", wide ? poly(ringAt(P, rrect(d.x0 + 3, F, d.x1 - 3, y - 1.4, 0.6, 2), zt)) : "");
    d.ribs.setAttribute("d", wide ? [14, 28].map((u) => seg(P(d.x0 + u, F, zt), P(d.x0 + u, y - 1.4, zt))).join("") : "");
    const [r, i] = rings(d.x0, y, d.x1, y + 2, 0.7, 0.5), m = (d.x0 + d.x1) / 2;
    put(d.panel, prism(P, front, r, i, d.z0, d.z1));
    d.pull.setAttribute("d", poly(rrect(m - 9, d.z1 - 4.2, m + 9, d.z1 - 2.6, 0.7, 2).map((q) => P(q.u, y + 2, q.v))));
  }

  box(W - 5, 0, W, D, 0, H - TT);
  // the worktop, over both waterfall ends, with its sink, tap and bowl
  box(0, 0, W, D, H - TT, H, 1.6, 1.2);
  const ring = (x0, y0, x1, y1, r) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), H));
  line(ring(16, 13, 52, 37, 4), "");
  line(ring(18, 15, 50, 35, 3) + ring(31, 22, 37, 28, 3), "nf lo");
  cone(34, 7.5, 2.6, H, 2, H + 2.5);
  const spine = [[7.5, H + 2.5]];
  for (let k = 0; k <= 12; k++) { const a = (Math.PI * k) / 12; spine.push([13.5 - 6 * Math.cos(a), H + 17 + 6 * Math.sin(a)]); }
  spine.push([19.5, H + 12]);
  const off = (w) => spine.map(([y, z], k) => {
    const a = spine[Math.max(0, k - 1)], b = spine[Math.min(spine.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return P(34, y - ((b[1] - a[1]) / l) * w, z + ((b[0] - a[0]) / l) * w);
  });
  line(poly(off(1.1).concat(off(-1.1).reverse())), "sil");
  // the fruit, then the near half of the bowl it stands in
  for (const [dx, dy, R] of [[-5, -3, 10], [5, -4, 9.4], [0, 4, 10.6]]) ball(P(96 + dx, 22 + dy, H + 9), R);
  const c0 = P(96, 22, H), c1 = P(96, 22, H + 8), near = (R, c, y0, flip) => {
    const out = [];
    for (let k = 0; k <= 16; k++) { const a = (Math.PI * (flip ? 16 - k : k)) / 16; out.push([c[0] + R * C.S * Math.cos(a), c[1] + R * C.S * C.k * Math.sin(a)]); }
    return out;
  };
  line(poly(near(13, c1, 0, false).concat(near(6, c0, 0, true))), "sil");
  // the stool, drawn up to the overhang
  const SX = 112, SY = D + 14;
  for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]])
    line(poly([P(SX + dx - 1, SY + dy, 0), P(SX + dx + 1, SY + dy, 0), P(SX + dx * 0.6 + 1.2, SY + dy * 0.6, 28), P(SX + dx * 0.6 - 1.2, SY + dy * 0.6, 28)]), "");
  line(poly(ringAt(P, disc(SX, SY, 7.6), 10)), "nf lo");
  cone(SX, SY, 10, 27, 10.5, 31);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) {
      const s = tval(d.s, now);
      if (s !== d.last) { draw(d, s); d.last = s; }
      if (!tdone(d.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k), x = (sx - C.ox) / C.S / c + F;
    const z = ((x + F) * c * C.k - (sy - C.oy) / C.S) / zf;
    if (x < CX0 || x > CX1 || z < 0 || z > H - TT) return -1;
    return (x < CX0 + CW ? 0 : 3) + (z < 16.5 ? 0 : z < 29.5 ? 1 : 2);
  }
  const far = (i, j) => Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) + Math.abs((i % 3) - (j % 3));
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drawers.forEach((d, i) => {
      const n = a < 0 ? 0 : far(i, a);
      tset(d.s, a < 0 ? REST[i] : n === 0 ? OUT : n === 1 ? 10 : n === 2 ? 4 : 1, now, from < 0 ? 0 : far(i, from) * stag);
      d.panel.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${OUT + 15} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "kitchenisland",
  means: "A kitchen island with a waterfall worktop: the drawer under the pointer pulls out, and those around it ease out a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[140, 119], [211, 201], [112, 151], null],
  mount,
});
