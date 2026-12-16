/**
 * Archery bow press: a long beam on two feet, a T crank under its middle, a
 * cradle post holding the bow's riser, and two fingers riding the beam under
 * the limbs. The pointer's distance from the middle is where the fingers
 * travel to, on a spring: the nearer the middle, the harder the limbs bend
 * and the further the crank has turned. At rest the press holds a light
 * bend, the crank bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on one number); the hit
 * is on the beam's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MID = 70, O0 = 30, O1 = 62, REST = 52, TIP = 64, BT = 28;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: MID + q.u * c - q.v * s, v: 5 + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, -10, 0], [140, 20, 0], [140, -10, 0], [0, 20, 0], [MID - TIP, 5, 66], [MID + TIP, 5, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8, s = solid(par)) => {
    const [ri, ii] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ri, ii, z0, z1));
    return s;
  };

  box(g, 8, -10, 26, 20, 0, 4, 3, 1.2); box(g, 14, 2, 20, 8, 4, 20, 1.5, 0.7);
  put(solid(g), prism(P, front, circ(1.6, 16).map((q) => ({ ...q, u: q.u + MID, v: q.v + 5 })), null, 6, 20));
  const crank = solid(g);
  const CR = rings(-13, -1.4, 13, 1.4, 1.3, 0.5);
  box(g, 114, -10, 132, 20, 0, 4, 3, 1.2); box(g, 120, 2, 126, 8, 4, 20, 1.5, 0.7);
  box(g, 0, 0, 140, 10, 20, BT, 3, 1.2);
  const fingL = { block: solid(g), up: solid(g) };
  box(g, 66, 1, 74, 9, BT, 42, 1.5, 0.7);
  const fingR = { block: solid(g), up: solid(g) };
  box(g, 61, 2.5, 79, 7.5, 42, 46.5, 1.5, 0.7);
  const string = mk("path", { class: "nf lo" }, g);
  const limbs = mk("path", { class: "nf sil" }, g);
  crank.sil.classList.add("hi");

  function draw(off) {
    const A = 4 + (O1 - off) * 0.4, zAt = (d) => 45 + A * (d / TIP) ** 2;
    for (const [f, x] of [[fingL, MID - off], [fingR, MID + off]]) {
      box(null, x - 3.5, -2, x + 3.5, 12, BT, BT + 4, 1.5, 0.7, f.block);
      box(null, x - 1.3, 3, x + 1.3, 7, BT + 4, zAt(off) - 0.5, 1, 0.5, f.up);
    }
    const arm = (sgn) => { const pts = []; for (let d = 9; d <= TIP + 0.01; d += 5) pts.push(P(MID + sgn * d, 5, zAt(d))); return open(pts); };
    limbs.setAttribute("d", arm(-1) + arm(1));
    string.setAttribute("d", open([P(MID - TIP, 5, zAt(TIP)), P(MID + TIP, 5, zAt(TIP))]));
    const a = (O1 - off) * 0.12;
    put(crank, prism(P, front, turn(CR[0], a), turn(CR[1], a), 6, 9));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (!(Math.abs(sp.x - drawn) < 1e-3)) { drawn = sp.x; draw(sp.x); }
    return m;
  });
  bag.add(B.unregister);

  function set(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], BT);
      on = x > -16 && x < 156 && y > -40 && y < 50;
      if (on) sp.t = clamp(Math.abs(x - MID), O0, O1);
    }
    if (!on) sp.t = REST;
    crank.sil.classList.toggle("hi", !on);
    limbs.classList.toggle("hi", on);
    read.textContent = on ? Math.round((O1 - sp.t) * 2.5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bowpress",
  means: "An archery bow press: the fingers ride the beam toward the pointer and the limbs bend harder as they near the middle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[99, 124], [208, 171], [301, 241], null],
  mount,
});
