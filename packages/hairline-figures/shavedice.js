/**
 * Ice shaver: a hand-crank shaver on a block base, a column holding the ice
 * drum over a bowl, and a crank on the drum's lid. The pointer, moving across
 * the machine, turns the crank, and shaved ice heaps up in the bowl. At rest
 * a small heap sits in the bowl, bright. The slider is the crank's reach.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen x over the machine's fixed rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const DX = 28, DY = 17, ARM = 14, A0 = 0.35, TURNS = 1.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 3.1);
  const PTS = [[0, 0, 0], [44, 34, 0], [44, 0, 0], [0, 34, 0], [DX - 16, DY - 16, 74], [DX + 16, DY + 16, 74], [0, 11, 60]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (par, x, y, r, z0, z1, b = 1) => put(par, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  box(0, 0, 44, 34, 6, 1.5, 0, 6);
  box(0, 11, 9, 23, 3, 1, 6, 60);
  box(4, 13, 22, 21, 3, 1, 50, 56);
  // the bowl: wider at the rim than at the foot
  const bowl = solid(g);
  put(bowl, { sil: poly(hull(ringAt(P, disc(DX, DY, 6), 6).concat(ringAt(P, disc(DX, DY, 10), 16)))), crease: poly(ringAt(P, disc(DX, DY, 9), 16)) });
  const heap = mk("path", { class: "sil" }, g);
  const drum = solid(g);
  cyl(drum, DX, DY, 11, 44, 60, 1.4);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(DX, DY, 11), front), 52)) }, drum.g);
  cyl(solid(g), DX, DY, 1.6, 60, 64, 0.5);
  const arm = mk("path", { class: "sil" }, g), knob = solid(g);

  function draw(t) {
    const h = 4 + 10 * t, pts = [];
    for (const [r, f] of [[9, 0], [7.5, 0.5], [5, 0.85], [2, 1]]) pts.push(...ringAt(P, disc(DX, DY, r, 20), 16 + h * f));
    heap.setAttribute("d", poly(hull(pts)));
    const a = A0 + t * TURNS * Math.PI * 2, ex = DX + ARM * Math.cos(a), ey = DY + ARM * Math.sin(a);
    arm.setAttribute("d", poly(hull([64, 66.5].flatMap((z) => ringAt(P, disc(DX, DY, 1.8, 12), z).concat(ringAt(P, disc(ex, ey, 1.8, 12), z))))));
    cyl(knob, ex, ey, 2.4, 66.5, 75, 0.7);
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

  // the hit: the pointer's screen x across the machine's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0) / (X1 - X0), 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? 0 : t * reach;
    heap.classList.toggle("hi", t < 0);
    knob.sil.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(sp.t * 120) + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "shavedice",
  means: "A hand-crank ice shaver: the pointer turns the crank and shaved ice heaps up in the bowl.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[150, 180], [213, 184], [270, 190], null],
  mount,
});
