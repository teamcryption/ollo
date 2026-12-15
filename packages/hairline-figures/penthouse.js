/**
 * Penthouse: the top of an apartment block, windows in its two faces, and on
 * its parapeted terrace a glazed penthouse under a thin oversailing roof,
 * with planters along the edge. The pointer's height is the floor: the whole
 * penthouse rides up its lift core, like a lift. At rest it stands a little
 * up with its roof bright. The slider is how high the lift goes.
 *
 * The pattern: a continuous height (terrain's spring); the hit is the
 * pointer's screen height against a fixed scale, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 40, CZ = 42, TZ = 45, PZ = 49, H = 17, X0 = -31, X1 = 16, REST = 6;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[A, A, 0], [-A, A, 0], [A, -A, 0], [X0, X0, TZ + 46 + H + 5]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 1.2) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  const FACES = [(a, z) => P(A - 2, a, z), (a, z) => P(a, A - 2, z)];
  const quad = (F, a, b, z0, z1) => poly([F(a, z0), F(b, z0), F(b, z1), F(a, z1)]);

  // the block: two storeys of windows with sills, a cornice and the parapet
  put(solid(g), box(-A + 2, -A + 2, A - 2, A - 2, 0, CZ, 1.6));
  let win = "", sill = "";
  for (const F of FACES) for (const z of [5, 24]) for (const a of [-31, -13, 5, 23]) {
    win += quad(F, a, a + 9, z, z + 13);
    sill += seg(F(a + 4.5, z), F(a + 4.5, z + 13)) + seg(F(a - 1.5, z - 1.5), F(a + 10.5, z - 1.5));
  }
  mk("path", { class: "nf", d: win }, g);
  mk("path", { class: "nf lo", d: sill }, g);
  put(solid(g), prism(P, front, rings(-A, -A, A, A, 2, 1)[0], null, CZ, PZ));
  mk("path", { d: poly(ringAt(P, rings(-A + 2.5, -A + 2.5, A - 2.5, A - 2.5, 1.5, 1)[0], PZ)) }, g);
  mk("path", { class: "nf lo", d: open([P(-A + 2.5, A - 13, TZ), P(-A + 2.5, -A + 2.5, TZ), P(A - 13, -A + 2.5, TZ)]) }, g);
  const tz = TZ;

  // the lift core, then the penthouse that rides on it
  const core = solid(g), rungs = mk("path", { class: "nf lo" }, g);
  const ph = mk("g", {}, g);
  const deck = solid(ph), body = solid(ph), mull = mk("path", { class: "nf lo" }, ph), door = mk("path", { class: "nf" }, ph), roof = solid(ph), vent = solid(ph);

  // planters with clipped shrubs, in front of everything on the terrace
  const shrub = (x, y) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; pts.push(...ringAt(P, disc(x, y, 4 * Math.sin(t) + 0.01), tz + 8.5 - 4.5 * Math.cos(t))); }
    mk("path", { d: poly(hull(pts)) }, g);
  };
  for (const y of [-24, -15, -6]) shrub(30, y);
  put(solid(g), box(26, -30, 34, 0, tz, tz + 6, 1.2, 1));
  for (const x of [-24, -15, -6]) shrub(x, 30);
  put(solid(g), box(-30, 26, 0, 34, tz, tz + 6, 1.2, 1));

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const L = sp.x;
    if (L === last) return;
    last = L;
    const z = tz + L;
    put(core, box(-20, -20, 5, 5, tz, z, 1.2, 1));
    let d = "";
    for (let k = 6; k < L - 1; k += 7) d += open([P(-20, 5, tz + k), P(5, 5, tz + k), P(5, -20, tz + k)]);
    rungs.setAttribute("d", d);
    put(deck, prism(P, front, rings(X0 - 2, X0 - 2, X1 + 2, X1 + 2, 1.5, 1)[0], null, z, z + 2));
    put(body, prism(P, front, rings(X0, X0, X1, X1, 1, 1)[0], null, z + 2, z + 2 + H));
    let m = "";
    for (const F of [(a, q) => P(X1, a, q), (a, q) => P(a, X1, q)]) for (let k = 0; k <= 4; k++) {
      const a = X0 + 1.2 + (k / 4) * (X1 - X0 - 2.4);
      m += seg(F(a, z + 2), F(a, z + 2 + H));
    }
    mull.setAttribute("d", m);
    door.setAttribute("d", quad((a, q) => P(a, X1, q), -7, 2, z + 2, z + 14) + quad((a, q) => P(X1, a, q), -7, 2, z + 2, z + 14));
    put(roof, box(X0 - 4, X0 - 4, X1 + 5, X1 + 5, z + 2 + H, z + 4.5 + H, 1.6, 1.8));
    put(vent, box(-24, -24, -10, -14, z + 4.5 + H, z + 9 + H, 1.2, 1));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yLo = P(0, 0, TZ + 8)[1], yHi = P(0, 0, TZ + 54)[1];
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over * most;
    roof.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : "floor " + (12 + Math.round(sp.t / 4));
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - 200) < 125 ? clamp((p[1] - yLo) / (yHi - yLo), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { most = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "penthouse",
  means: "A glazed penthouse on a block's planted terrace: raise the pointer and the whole level rides up its lift core.",
  rules: [1, 3, 5, 8],
  range: [24, 40, 46],
  tour: [[200, 70], [200, 120], [200, 95], null],
  mount,
});
