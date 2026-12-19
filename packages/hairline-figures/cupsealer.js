/**
 * Cup sealer: a bench sealing press, a block base with a column at the back,
 * a lever beam hinged on the column, a heated press head hanging from the
 * beam, and a cup standing in its holder under the head. The pointer, moving
 * down the machine, pulls the lever down and the head comes down onto the
 * cup's rim. At rest the lever is up and the cup is bright. The slider is
 * the reach of the pull.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen y over the machine's fixed rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PX = 8, PZ = 48, CX = 29, CY = 17, A_UP = 15, A_DOWN = -26, LEN = 46, HD = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 3.1);
  const PTS = [[0, 0, 0], [50, 34, 0], [50, 0, 0], [0, 34, 0], [0, 11, 56], [10, 23, 56], [53, 17, 64], [50, 17, 26]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (s, x, y, r, z0, z1, b = 1) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  box(0, 0, 50, 34, 6, 1.5, 0, 8);
  box(0, 11, 10, 23, 3, 1, 8, 56);
  cyl(solid(g), CX, CY, 11, 8, 11, 2);
  // the cup: narrow at the foot, wide at the rim
  const cup = solid(g);
  put(cup, { sil: poly(hull(ringAt(P, disc(CX, CY, 6), 11).concat(ringAt(P, disc(CX, CY, 8), 30)))), crease: poly(ringAt(P, disc(CX, CY, 7.2), 30)) });
  const rod = solid(g), head = solid(g);
  const beam = mk("path", { class: "sil" }, g), knob = solid(g);

  function draw(t) {
    const a = rad(lerp(A_UP, A_DOWN, t)), ca = Math.cos(a), sa = Math.sin(a);
    const at = (d, n) => [PX + d * ca - n * sa, PZ + d * sa + n * ca];
    const hx = at(HD, 0)[0], hz = at(HD, -1.5)[1];
    cyl(rod, hx, CY, 1.6, hz - 2, hz + 1, 0.5);
    cyl(head, hx, CY, 9, hz - 8, hz - 2, 1.2);
    const pts = [];
    for (const d of [-2, LEN]) for (const n of [-1.5, 1.5]) { const [x, z] = at(d, n); pts.push(P(x, 14, z), P(x, 20, z)); }
    beam.setAttribute("d", poly(hull(pts)));
    const [ex, ez] = at(LEN, 0);
    cyl(knob, ex, CY, 3, ez - 2.5, ez + 2.5, 0.8);
  }
  const sp = spring(0);
  let last = 0;
  draw(0);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen y down the machine's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const SX0 = Math.min(...xs), SX1 = Math.max(...xs), SY0 = Math.min(...ys), SY1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < SX0 - 10 || sx > SX1 + 10 || sy < SY0 - 10 || sy > SY1 + 10) return -1;
    return clamp((sy - SY0) / (SY1 - SY0) * 1.3, 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? 0 : t * reach;
    cup.sil.classList.toggle("hi", t < 0);
    beam.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(lerp(A_UP, A_DOWN, sp.t)) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "cupsealer",
  means: "A cup sealing press: the pointer pulls the lever down and the heated head comes down onto the cup's rim.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[205, 110], [209, 159], [210, 230], null],
  mount,
});
