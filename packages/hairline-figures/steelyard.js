/**
 * Steelyard: a hand scale hung from a ring, a tapered beam with a graduated
 * long arm, a pan of goods on chains from the short arm and a pear-shaped
 * counterweight on a loop. The pointer slides the counterweight along the
 * beam on a spring, and the beam tips with the balance, clamped at 7 degrees.
 * At rest the weight sits short of balance, the beam tipped up, weight bright.
 *
 * The pattern: a continuous position (a spring on one number); the hit maps
 * the pointer's screen x onto the beam's rest line, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, ringAt, run, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const Z = 96, S0 = -16, S1 = 86, REST = 28, BAL = 46, LO = 10, HI = 82;
const E = [Math.SQRT1_2, -Math.SQRT1_2, 0], U = [Math.SQRT1_2, Math.SQRT1_2, 0];
const tilt = (p) => clamp((BAL - p) * 0.2, -7, 7);
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const WT = [[-8, 2.4], [-11, 5.5], [-15, 7], [-20, 6.6], [-23, 3.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ax = (a) => [Math.cos(rad(a)) * E[0], Math.cos(rad(a)) * E[1], Math.sin(rad(a))];
  const on = (a, s, up = 0) => { const b = ax(a); return [b[0] * s, b[1] * s, Z + b[2] * s + up]; };
  const ext = [[0, 0, Z + 22]];
  for (const a of [-7, 7]) for (const s of [S0, S1]) { const q = on(a, s); ext.push(q, [q[0], q[1], q[2] - 62]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const loop = Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(5 * Math.cos(t) * E[0], 5 * Math.cos(t) * E[1], Z + 15 + 5 * Math.sin(t)); });
  mk("path", { class: "nf sil", d: open(loop) + seg(P(0, 0, Z + 10), P(0, 0, Z)) }, g);
  const chains = mk("path", { class: "nf" }, g);
  const pan = solid(g), goods = solid(g);
  const beam = mk("path", { class: "sil" }, g);
  const ticks = Array.from({ length: 9 }, () => flatDot(g, C, 0.7, "dot off"));
  const hang = mk("path", { class: "nf" }, g);
  const wt = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const p = sp.x;
    if (Math.abs(p - drawn) < 0.01) return;
    drawn = p;
    const a = tilt(p), b = ax(a), v = [-b[2] * E[0], -b[2] * E[1], Math.cos(rad(a))];
    const rg = (s, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2, c = on(a, s); return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * U[j] + Math.sin(t) * v[j]))); });
    beam.setAttribute("d", poly(hull([...rg(S0, 2.4), ...rg(0, 3.2), ...rg(S1 - 3, 1.9), ...rg(S1, 2.8)])));
    ticks.forEach((t, i) => place(t, P(...on(a, 14 + i * 8, 2.4))));
    const h = on(a, S0 + 3), pz = Z - 58;
    let d = "";
    for (let k = 0; k < 3; k++) { const t = 0.5 + (k * Math.PI * 2) / 3; d += seg(P(...h), P(h[0] + 15 * Math.cos(t), h[1] + 15 * Math.sin(t), pz + 2)); }
    chains.setAttribute("d", d);
    put(pan, prism(P, front, disc(h[0], h[1], 16), disc(h[0], h[1], 14.8), pz, pz + 2));
    const gx = h[0] - 1, gy = h[1] + 1;
    goods.sil.setAttribute("d", poly(hull([[0, 7], [6, 8], [11, 6], [15, 2.5]].flatMap(([z, r]) => ringAt(P, disc(gx, gy, r, 24), pz + 2 + z)))));
    goods.cr.setAttribute("d", open(ringAt(P, run(disc(gx, gy, 7, 24), front), pz + 8)));
    const q = on(a, p);
    hang.setAttribute("d", seg(P(q[0], q[1], q[2] + 3.4), P(q[0], q[1], Z - 8)) + open(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return P(q[0] + 3.6 * Math.cos(t) * E[0], q[1] + 3.6 * Math.cos(t) * E[1], q[2] + 3.6 * Math.sin(t)); })));
    wt.sil.setAttribute("d", poly(hull(WT.flatMap(([z, r]) => ringAt(P, disc(q[0], q[1], r, 28), Z + z)))));
    wt.cr.setAttribute("d", open(ringAt(P, run(disc(q[0], q[1], 5.6, 28), front), Z - 14)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const [fx, fy] = P(0, 0, Z), ux = P(E[0], E[1], Z)[0] - fx;

  function retarget(p) {
    over = !!p && Math.abs(p[1] - fy) < 110;
    sp.t = over ? clamp((p[0] - fx) / ux, LO, HI) : REST;
    wt.sil.classList.add("hi");
    read.textContent = over ? ((sp.t - LO) / 3).toFixed(1) + " kg" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "steelyard",
  means: "A steelyard: the counterweight slides along the beam under the pointer, and the beam tips toward balance.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 130], [300, 130], [220, 125], null],
  mount,
});
