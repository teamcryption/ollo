/**
 * Vacuum seeder: a plug tray of five rows of eight cells, and over it the
 * seed bar, a hollow rod with a needle per cell and a grip on top. The
 * pointer picks a row of the tray: the bar swings over it, and the rows up
 * to it take their seeds, spreading out from the row chosen. At rest the bar
 * hangs over the second row, bright, two rows sown. The slider is the stagger.
 *
 * The pattern: pick by world coordinates on the tray's plane, which never
 * moves (terrain); the bar follows on the discrete clock.
 */
const {
  Cam, clamp, fit, facing, flatDot, place, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 5, K = 8, PI = 9, TZ = 7, H = 24, REST = 1, X1 = K * PI, Y1 = R * PI;
const cx = (i) => PI / 2 + i * PI, cy = (j) => PI / 2 + j * PI;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-4, -4, 0], [X1 + 10, Y1 + 4, 0], [X1 + 10, -4, 0], [-4, Y1 + 4, 0], [X1 / 2, 0, H + 20], [X1 / 2, Y1, H + 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [tr, ti] = rings(-4, -4, X1 + 4, Y1 + 4, 4, 1.6);
  put(solid(g), prism(P, front, tr, ti, 0, TZ));
  let cells = "";
  const rows = [];
  for (let j = 0; j < R; j++) {
    const dots = [];
    for (let i = 0; i < K; i++) {
      const [r0] = rings(cx(i) - 3.4, cy(j) - 3.4, cx(i) + 3.4, cy(j) + 3.4, 1.6, 0.5);
      cells += poly(r0.map((q) => P(q.u, q.v, TZ)));
      dots.push(null);
    }
    rows.push({ j, dots, f: tween(j <= REST ? 1 : 0), on: null });
  }
  mk("path", { class: "nf lo", d: cells }, g);
  rows.forEach((row) => { row.dots = row.dots.map((_, i) => { const d = flatDot(g, C, 1.7, "dot off"); place(d, P(cx(i), cy(row.j), TZ)); return d; }); });

  // the bar: needles, the hollow rod, and its grip
  const needles = mk("path", { class: "nf lo" }, g), bar = solid(g), grip = solid(g), posts = mk("path", { class: "nf lo" }, g);
  const by = tween(cy(REST));
  let last = NaN;
  function drawBar(y) {
    if (y === last) return;
    last = y;
    let d = "";
    for (let i = 0; i < K; i++) d += seg(P(cx(i), y, H - 7), P(cx(i), y, H));
    needles.setAttribute("d", d);
    const [br, bi] = rings(-4, y - 2.6, X1 + 9, y + 2.6, 2.6, 0.8);
    put(bar, prism(P, front, br, bi, H, H + 5));
    posts.setAttribute("d", seg(P(X1 / 2 - 6, y, H + 5), P(X1 / 2 - 6, y, H + 13)) + seg(P(X1 / 2 + 6, y, H + 5), P(X1 / 2 + 6, y, H + 13)));
    const [gr, gi] = rings(X1 / 2 - 9, y - 1.8, X1 / 2 + 9, y + 1.8, 1.8, 0.6);
    put(grip, prism(P, front, gr, gi, H + 13, H + 16.5));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(by, now);
    drawBar(tval(by, now));
    for (const row of rows) {
      const on = tval(row.f, now) > 0.5;
      if (on !== row.on) { row.on = on; row.dots.forEach((d) => d.setAttribute("class", on ? "dot m" : "dot off")); }
      if (!tdone(row.f, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -6 || x > X1 + 10 || y < -6 || y > Y1 + 6) return -1;
    return clamp(Math.floor(y / PI), 0, R - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), j0 = a < 0 ? REST : a;
    act = a;
    rows.forEach((row, j) => tset(row.f, j <= j0 ? 1 : 0, now, Math.abs(j - j0) * stag));
    tset(by, cy(j0), now, 0);
    bar.sil.classList.add("hi");
    read.textContent = a < 0 ? "rest" : (j0 + 1) * K + " seeds";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "vacuumseeder",
  means: "A vacuum seeder: the seed bar swings over the tray to the row under the pointer, and the rows up to it take their seeds.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[225, 161], [195, 176], [165, 191], null],
  mount,
});
