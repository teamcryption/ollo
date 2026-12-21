/**
 * Rooftop pool: the top floors of a tower, its roof a deck with a long pool, a
 * row of loungers, a stair hut in the far corner and a glass rail round the
 * edge. A slatted cover lies over the pool on a roll. The pointer moves along
 * the pool: the roll runs to it, winding the cover up thicker as it goes and
 * leaving the water open behind it. At rest the pool is barely open, the roll
 * bright. The slider is how quickly the roll follows.
 *
 * The pattern: one spring for where; the hit is on the deck's plane, which
 * never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 84, F = 17, N = 3, Z = F * N, PX = [12, 100], PY = [40, 72], REST = 0.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[0, D, 0], [W, 0, 0], [W, D, 0], [0, 0, Z + 22], [0, D, Z + 9], [W, 0, Z + 9]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1.5) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));

  // the tower under the deck: bands of windows on its two faces, then a parapet slab
  box(3, 3, W - 3, D - 3, 0, Z - 3, 3, 1.2);
  let win = "";
  for (let f = 0; f < N; f++) {
    const z0 = f * F + 3.5, z1 = z0 + 10 - (f === N - 1 ? 1.5 : 0);
    win += fy(D - 3, 8, z0, W - 8, z1) + fx(W - 3, 8, z0, D - 8, z1);
    for (let k = 1; k < 4; k++) win += seg(P(8 + k * (W - 16) / 4, D - 3, z0), P(8 + k * (W - 16) / 4, D - 3, z1)) + seg(P(W - 3, 8 + k * (D - 16) / 4, z0), P(W - 3, 8 + k * (D - 16) / 4, z1));
  }
  line(win);
  box(0, 0, W, D, Z - 3, Z, 3, 1.4);

  // the glass rail: posts, panes and a top bar; the far two sides go in first
  const rail = (a, b, n) => {
    const at = (k, z) => P(lerp(a[0], b[0], k), lerp(a[1], b[1], k), Z + z);
    let d = "";
    for (let k = 0; k <= n; k++) d += seg(at(k / n, 0), at(k / n, 8));
    line(d + seg(at(0, 1.4), at(1, 1.4)));
    line(seg(at(0, 8.4), at(1, 8.4)), "nf");
  };
  rail([2.5, 2.5], [W - 2.5, 2.5], 6);
  rail([2.5, 2.5], [2.5, D - 2.5], 4);
  // the stair hut with its door
  box(5, 5, 29, 24, Z, Z + 19, 1.6, 1);
  box(3.5, 3.5, 30.5, 25.5, Z + 19, Z + 21, 1.6, 1);
  line(fy(24, 11, Z, 21, Z + 15) + seg(P(19, 24, Z + 6), P(19, 24, Z + 8.5)));
  // four loungers facing the water: a low bed and a raised back
  for (let k = 0; k < 4; k++) {
    const x = 38 + k * 18, s = solid(g);
    line(seg(P(x + 1, 25, Z), P(x + 1, 25, Z + 3)) + seg(P(x + 9, 25, Z), P(x + 9, 25, Z + 3)) + seg(P(x + 9, 14, Z), P(x + 9, 14, Z + 3)), "nf", s.g);
    s.g.append(s.sil);
    // the bed, then the back behind it
    s.sil.setAttribute("d", poly([P(x, 8, Z + 11), P(x + 10, 8, Z + 11), P(x + 10, 15, Z + 4), P(x + 10, 27, Z + 4), P(x + 10, 27, Z + 2), P(x, 27, Z + 2), P(x, 27, Z + 4), P(x, 15, Z + 4)]));
    s.g.append(s.cr);
    s.cr.setAttribute("d", seg(P(x + 0.6, 15, Z + 4), P(x + 9.6, 15, Z + 4)) + seg(P(x + 0.6, 26.6, Z + 4), P(x + 9.6, 26.6, Z + 4)));
  }

  // the pool: a coping, the far walls down to the water, the ripples and a ladder
  line(top(Z, PX[0] - 4, PY[0] - 4, PX[1] + 4, PY[1] + 4, 4), "");
  line(top(Z, PX[0], PY[0], PX[1], PY[1], 2), "");
  const w = Z - 3.4;
  line(open([P(PX[0] + 3.4 * 1.2, PY[1], Z), P(PX[0], PY[1], w), P(PX[0], PY[0], w), P(PX[1], PY[0], w)].slice(1).map((p, k) => (k === 0 ? P(PX[0], PY[1] - 4.1, w) : k === 2 ? P(PX[1] - 4.1, PY[0], w) : p))) + seg(P(PX[0], PY[0], w), P(PX[0], PY[0], Z)));
  const wave = (x, y, len) => { const a = []; for (let k = 0; k <= 20; k++) a.push(P(x + (k / 20) * len, y + 1.1 * Math.sin((k / 20) * Math.PI * 4), w)); return open(a); };
  line([[18, 47, 18], [44, 46, 18], [72, 47, 18], [26, 55, 18], [56, 55, 18], [82, 56, 11], [16, 63, 16], [42, 64, 18], [70, 63, 18]].map((q) => wave(...q)).join(""));

  // the cover: a slatted sheet from the roll to the far end, and the roll itself
  const sheet = mk("path", { class: "" }, g), slats = mk("path", { class: "nf lo" }, g), roll = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const r = lerp(2.6, 7, Math.sqrt(clamp(t, 0, 1))), x = lerp(PX[0] + 2, PX[1] - 5, t), zc = Z + r + 0.6;
    const a = PY[0] - 2, b = PY[1] + 2, e = PX[1] + 2;
    sheet.setAttribute("d", poly([P(x, a, Z + 0.8), P(e, a, Z + 0.8), P(e, b, Z + 0.8), P(x, b, Z + 0.8)]));
    let d = "";
    for (let k = PX[1] - 3; k > x + 2; k -= 3.6) d += seg(P(k, a + 0.8, Z + 0.8), P(k, b - 0.8, Z + 0.8));
    slats.setAttribute("d", d);
    const ring = (y, q) => circ(q, 28).map((c) => P(x + c.u, y, zc + c.v));
    roll.sil.setAttribute("d", poly(hull(ring(a - 1, r).concat(ring(b + 1, r)))));
    const coil = [];
    for (let k = 0; k <= 60; k++) { const u = k / 60, th = u * Math.PI * 5, q = lerp(r * 0.22, r * 0.78, u); coil.push(P(x + q * Math.cos(th), b + 1, zc + q * Math.sin(th))); }
    roll.cr.setAttribute("d", poly(ring(b + 1, r - 0.1)) + open(coil));
  }
  // the near rail stands in front of everything
  rail([W - 2.5, 2.5], [W - 2.5, D - 2.5], 4);
  rail([2.5, D - 2.5], [W - 2.5, D - 2.5], 6);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const q = p && unproj(C, p[0], p[1], Z);
    sp.t = q ? clamp((q[0] - PX[0] - 2) / (PX[1] - PX[0] - 7), 0, 1) : REST;
    roll.sil.classList.add("hi");
    read.textContent = q ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rooftoppool",
  means: "A pool on top of a tower with loungers and a glass rail: the slatted cover rolls back along the water to the pointer.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[157, 137], [194, 155], [231, 174], null],
  mount,
});
