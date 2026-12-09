/**
 * Wimshurst: an influence machine on a base. Two glass discs on one axle, a
 * crank at the front, a Leyden jar and post at each side, and two discharge
 * rods meeting over the top. The pointer's place across the machine is how far
 * the crank has turned: the discs follow on a spring, their foil sectors
 * sweeping round, and past a speed the spark gap lights. At rest the crank is
 * bright. The slider is how many turns the full sweep gives.
 *
 * The pattern: a continuous input (spring) read from a fixed screen band.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 34, ZC = 48, BX = 58, BY = 16, H = 6, PX = 47, TOP = 92;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, 0, ZC + R], [-PX, 0, TOP + 5], [PX, 0, TOP + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ball = (c, r) => {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
      pts.push(P(c[0] + a, c[1] + b, c[2]), P(c[0] + a, c[1], c[2] + b), P(c[0], c[1] + a, c[2] + b));
    }
    return poly(hull(pts));
  };
  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, H));

  function column(x) {
    put(solid(g), prism(P, front, disc(x, 0, 8), disc(x, 0, 6.5), H, H + 22));
    put(solid(g), prism(P, front, disc(x, 0, 2.2, 16), disc(x, 0, 1.4, 16), H + 22, 70));
    mk("path", { d: ball([x, 0, 72], 4) }, g);
  }
  column(-PX);
  // the back post that holds the axle
  const [pr, pi] = rings(-4, -15, 4, -9, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, H, ZC + 3));

  const face = (y, r, n = 48) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(r * Math.cos(t), y, ZC + r * Math.sin(t));
  });
  for (const y of [-5, 4]) {
    mk("path", { d: poly(hull(face(y - 1, R).concat(face(y + 1, R)))), class: "sil" }, g);
    mk("path", { d: poly(face(y + 1, R - 2.5)), class: "nf lo" }, g);
  }
  const sectors = mk("path", { class: "nf lo" }, g);
  mk("path", { d: ball([0, 6, ZC], 3) }, g);
  const crank = mk("path", { class: "nf sil" }, g);
  column(PX);
  for (const s of [-1, 1]) {
    mk("path", { d: open([P(s * PX, 0, 72), P(s * PX, 0, TOP), P(s * 7, 0, TOP)]), class: "nf sil" }, g);
    mk("path", { d: ball([s * 7, 0, TOP], 3.2) }, g);
  }
  const spark = mk("path", { class: "nf hi" }, g);

  const th = spring(0.6);
  let last = NaN, s = -1;
  function draw() {
    const a = th.x;
    if (a === last) return;
    last = a;
    let d = "";
    for (let k = 0; k < 12; k++) {
      const t = a + (k * Math.PI) / 6;
      d += seg(P(19 * Math.cos(t), 5, ZC + 19 * Math.sin(t)), P(29 * Math.cos(t), 5, ZC + 29 * Math.sin(t)));
    }
    sectors.setAttribute("d", d);
    const e = [14 * Math.cos(a * 0.5), 12, ZC + 14 * Math.sin(a * 0.5)];
    crank.setAttribute("d", seg(P(0, 6, ZC), P(...e)) + seg(P(...e), P(e[0], e[1] + 8, e[2])));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-BX, BY, 0)[0], Rr = P(BX, -BY, 0)[0], T = P(0, 0, TOP + 5)[1], Bt = P(BX, BY, 0)[1];
  function set(v) {
    s = v;
    th.t = v < 0 ? 0.6 : 0.6 + v * Math.PI * 4 * turns;
    const lit = v > 0.6;
    spark.setAttribute("d", lit ? open([P(-4, 0, TOP), P(-1.5, 0, TOP + 3), P(1.5, 0, TOP - 2), P(4, 0, TOP)]) : "");
    crank.classList.toggle("hi", !lit);
    read.textContent = v < 0 ? "rest" : Math.round(v * 240) + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([x, y]) => set(x < L - 10 || x > Rr + 10 || y < T - 10 || y > Bt + 10 ? -1 : clamp((x - L) / (Rr - L), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; if (s >= 0) set(s); }, destroy: bag.dispose };
}

hairline({
  name: "wimshurst",
  means: "A Wimshurst machine: move across it and the crank turns the twin glass discs; turn far enough and the spark gap crackles.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[150, 220], [225, 234], [292, 257], null],
  mount,
});
