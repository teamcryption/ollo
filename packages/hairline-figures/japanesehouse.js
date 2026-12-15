/**
 * Japanese house: a low timber house on a raised veranda, paper screens
 * along its front, and a wide tiled roof that is hipped below and gabled
 * above, its eaves lifting at the corners. The pointer along the front
 * slides the screens apart, the side it is on going further, and the roof
 * rises to show the matted room and its low table. At rest the screens stand
 * a little open, one bright. The slider is how high the roof goes.
 *
 * The pattern: one continuous value along a fixed line, on springs; the hit
 * is the pointer's screen x across the resting house.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 44, F = 7, T = 37, PW = 14, REST = [9, 4], LIFT = 30;
const E = [-13, -11, 97, 59], U = [10, 9, 74, 39], ZE = 35, ZU = 47, RIDGE = 61, RY = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-18, -14, 0], [102, -14, 0], [102, 72, -4], [-18, 72, -4], [8, RY, RIDGE + 5 + LIFT], [76, RY, RIDGE + 5 + LIFT]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const lines = (list, parent = g) => mk("path", { class: "nf lo", d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, parent);

  // the garden slab, the step stone and the raised veranda
  box(-18, -14, 102, 72, -4, 0, 7, 1.5);
  box(-6, -4, 90, 55, 0, F, 1.5, 1);
  lines([47.5, 51].map((y) => [[-4, y, F], [88, y, F]]));
  box(32, 57, 52, 66, 0, 3, 3, 1);
  // the room: mats, the two far walls, a low table and two cushions
  box(0, 0, W, 2, F, T); box(0, 0, 2, D, F, T);
  lines([[[2, 23, F], [80, 23, F]], [[28, 2, F], [28, D, F]], [[55, 2, F], [55, D, F]], [[14, 2, F + 8], [14, 2, T - 4]], [[14, 2, T - 4], [34, 2, T - 4]], [[34, 2, T - 4], [34, 2, F + 8]], [[14, 2, F + 8], [34, 2, F + 8]]]);
  box(37, 6, 47, 13, F, F + 2, 2, 0.8);
  box(30, 15, 54, 28, F + 4, F + 6.5, 1.5, 0.9);
  box(37, 31, 47, 38, F, F + 2, 2, 0.8);
  // the side wall, boarded below and papered above
  const side = box(W - 2, 0, W, D, F, T);
  lines([14, 29].map((y) => [[W, y, F + 1], [W, y, T - 1]]).concat([14, 21, 28].map((z) => [[W, 1, z + 1], [W, D - 1, z + 1]])), side.g);

  // six screens on three tracks, the outer ones behind; each slides toward its own end
  const panels = [0, 5, 1, 4, 2, 3].map((k) => {
    const grp = mk("g", {}, g);
    return { k, x: k * PW, y: D - 3 + (k < 3 ? k : 5 - k) * 1.5, left: k < 3, n: k < 3 ? k : 5 - k, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), last: NaN };
  });
  const L = spring(REST[0]), R = spring(REST[1]), lift = spring(0);
  function drawPanel(p) {
    const s = p.left ? L.x : R.x;
    if (s === p.last) return;
    p.last = s;
    const x = p.x + (p.left ? -1 : 1) * s * (p.n / 2), q = (u, z) => P(x + u, p.y, z);
    p.sil.setAttribute("d", poly([q(0.3, F + 0.5), q(PW - 0.3, F + 0.5), q(PW - 0.3, T), q(0.3, T)]));
    let d = poly([q(2, F + 9), q(PW - 2, F + 9), q(PW - 2, T - 2), q(2, T - 2)]);
    d += seg(q(PW / 2, F + 9), q(PW / 2, T - 2));
    for (const z of [F + 14.5, F + 20]) d += seg(q(2, z), q(PW - 2, z));
    p.cr.setAttribute("d", d);
  }
  for (const x of [-3, 87]) box(x - 1.3, 50, x + 1.3, 52.6, F, T - 1, 0.8, 0.5);

  // the roof, every path a function of its lift
  const roof = mk("g", {}, g), items = [];
  const add = (cls, f) => items.push([mk("path", { class: cls }, roof), f]);
  const up = (t) => 4 * Math.abs(t * 2 - 1) ** 3;
  const eave = (side, z) => { const q = []; for (let i = 0; i <= 12; i++) { const t = i / 12; q.push(side === "y" ? P(lerp(E[0], E[2], t), E[3], z + ZE + up(t)) : P(E[2], lerp(E[3], E[1], t), z + ZE + up(t))); } return q; };
  const rim = (z) => [...eave("y", z), ...eave("x", z)];
  const crown = (z) => [P(U[0], U[1], z + ZU), P(U[2], U[1], z + ZU), P(U[2], U[3], z + ZU), P(U[0], U[3], z + ZU)];
  add("sil", (z) => poly(hull([...rim(z), ...rim(z + 2.4), P(E[0], E[1], z + ZE + 6.4), ...crown(z)])));
  add("nf lo", (z) => open(rim(z + 2.4)) + seg(P(E[2], E[3], z + ZE + 6.4), P(U[2], U[3], z + ZU)) + seg(P(E[0], E[3], z + ZE + 6.4), P(U[0], U[3], z + ZU)));
  // the tile rows, running down the front and the end slope
  add("nf lo", (z) => {
    let d = "";
    for (let i = 1; i < 13; i++) { const t = i / 13; d += seg(P(lerp(U[0], U[2], t), U[3], z + ZU), P(lerp(E[0], E[2], t), E[3], z + ZE + 2.4 + up(t))); }
    for (let i = 1; i < 8; i++) { const t = i / 8; d += seg(P(U[2], lerp(U[3], U[1], t), z + ZU), P(E[2], lerp(E[3], E[1], t), z + ZE + 2.4 + up(t))); }
    return d;
  });
  const X0 = U[0] - 3, X1 = U[2] + 3, g0 = (x, z) => [P(x, U[3] + 1.5, z + ZU), P(x, RY, z + RIDGE), P(x, U[1] - 1.5, z + ZU)];
  add("sil", (z) => poly(hull([...g0(X0, z), ...g0(X1, z)])));
  add("nf lo", (z) => {
    const e = (y, h) => P(X1, y, z + h);
    let d = open([e(U[3] - 2.5, ZU + 0.6), e(RY, RIDGE - 3), e(U[1] + 2.5, ZU + 0.6)]) + seg(e(RY, RIDGE - 3), e(RY, ZU + 1)) + open([P(X1, U[3] + 1.5, z + ZU), P(X1, RY, z + RIDGE)]);
    for (let i = 1; i < 11; i++) { const x = lerp(X0, X1, i / 11); d += seg(P(x, RY, z + RIDGE), P(x, U[3] + 1.5, z + ZU)); }
    return d;
  });
  const [cr, ci] = rings(X0 - 1, RY - 1.8, X1 + 1, RY + 1.8, 1, 0.6);
  add("sil", (z) => prism(P, front, cr, ci, z + RIDGE - 1, z + RIDGE + 2.6).sil);
  add("nf lo", (z) => prism(P, front, cr, ci, z + RIDGE - 1, z + RIDGE + 2.6).crease);
  for (const x of [X0, X1]) { const [a, b] = rings(x - 1.6, RY - 2.4, x + 1.6, RY + 2.4, 1.2, 0.6); add("sil", (z) => prism(P, front, a, b, z + RIDGE - 2, z + RIDGE + 3.6).sil); }

  let roofLast = NaN;
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [L, R, lift]) if (stepS(s, dt)) m = true;
    panels.forEach(drawPanel);
    if (lift.x !== roofLast) { roofLast = lift.x; for (const [el, f] of items) el.setAttribute("d", f(lift.x)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen x along the resting front
  const a = P(0, D, 20)[0], b = P(W, D, 20)[0];
  function aim(p) {
    const on = p && p[0] > a - 50 && p[0] < b + 70 && p[1] > 20 && p[1] < 300;
    const u = on ? clamp((p[0] - a) / (b - a), 0, 1) : 0;
    L.t = on ? lerp(26, 12, u) : REST[0];
    R.t = on ? lerp(12, 26, u) : REST[1];
    lift.t = on ? LIFT * reach * (1 - 0.35 * Math.abs(u - 0.5) * 2) : 0;
    const pick = on && u > 0.5 ? 3 : 2;
    panels.forEach((q) => q.sil.classList.toggle("hi", q.k === pick));
    read.textContent = on ? Math.round((pick === 2 ? L.t : R.t) * 5) + " cm" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "japanesehouse",
  means: "A low Japanese house: the pointer slides its paper screens apart, and the tiled roof rises off the matted room.",
  rules: [1, 3, 5, 6],
  range: [0.4, 0.85, 1],
  tour: [[128, 168], [180, 195], [222, 216], null],
  mount,
});
