/**
 * EV battery pack: an electric car's skateboard chassis on four wheels, its
 * body lifted off above it, and five battery modules laid in the floor. The
 * pointer picks a module by where it is along the chassis: that module
 * slides out sideways, its neighbours ease out a little after it, and the
 * body rises a touch more. At rest the body hovers and the middle module
 * stands half out, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * modules' resting top plane, nearest module along x.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, X0 = 25, STEP = 10.2, MW = 9.4, MY = 36, MZ = [10, 16], OUT = 26, FAV = 2, LIFT = [30, 38];

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-2, -6, 0], [102, MY + 4 + OUT, 0], [102, -6, 0], [-2, MY + 4 + OUT, 0], [28, 6, MZ[0] + LIFT[1] + 26], [76, 34, MZ[0] + LIFT[1] + 26]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const wheel = (x, y) => mk("path", { class: "sil", d: poly(hull([y - 3, y + 3].flatMap((yy) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * Math.PI * 2; return P(x + 8 * Math.cos(t), yy, 8 + 8 * Math.sin(t)); })))) }, g);
  // far wheels, the chassis with its tray, the near left wheel, modules, the near right wheel
  wheel(14, -1); wheel(86, -1);
  box(solid(g), 0, 2, 100, 38, 6, 10, 6, 2);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(23, 3, 77, 37, 2, 4), 10)) }, g);
  wheel(14, 41);
  const mods = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), x = X0 + k * STEP, cells = mk("path", { class: "nf lo" }, s.g);
    mods.push({ k, x, s, cells, y: tween(k === FAV ? OUT / 2 : 0), last: NaN });
  }
  wheel(86, 41);
  // the lifted body: lift guides behind it, lower shell, cabin
  const guides = mk("path", { class: "dash nf" }, g), shell = solid(g), cabin = solid(g);
  const lift = tween(LIFT[0]);
  let liftLast = NaN;

  function drawMod(m, y) {
    if (y === m.last) return;
    m.last = y;
    box(m.s, m.x, 4 + y, m.x + MW, MY + y, MZ[0], MZ[1], 1.2, 0.6);
    m.cells.setAttribute("d", [12, 20, 28].map((v) => seg(P(m.x + 1.5, v + y, MZ[1]), P(m.x + MW - 1.5, v + y, MZ[1]))).join(""));
  }
  function drawBody(L) {
    if (L === liftLast) return;
    liftLast = L;
    const z = MZ[0] + L;
    guides.setAttribute("d", [[3, 37], [97, 37], [97, 3]].map(([x, y]) => seg(P(x, y, 10), P(x, y, z))).join(""));
    box(shell, 0, 2, 100, 38, z, z + 12, 9, 2);
    const foot = rrect(26, 5, 78, 35, 8, 6), top = rrect(36, 9, 66, 31, 6, 6), ti = rrect(37.5, 10.5, 64.5, 29.5, 4.5, 6);
    put(cabin, { sil: poly(hull(ringAt(P, foot, z + 12).concat(ringAt(P, top, z + 24)))), crease: open(ringAt(P, run(ti, front), z + 24)) });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const m of mods) { drawMod(m, tval(m.y, now)); if (!tdone(m.y, now)) moving = true; }
    drawBody(tval(lift, now));
    return moving || !tdone(lift, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, MZ[1]);
    if (x < 14 || x > 88 || y < -4 || y > MY + OUT + 6) return -1;
    return clamp(Math.round((x - X0 - MW / 2) / STEP), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    mods.forEach((m, k) => {
      const y = a < 0 ? (k === FAV ? OUT / 2 : 0) : k === a ? OUT : Math.max(0, 6 - 3 * Math.abs(k - a));
      tset(m.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      m.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    tset(lift, a < 0 ? LIFT[0] : LIFT[1], now, 0);
    read.textContent = a < 0 ? "rest" : (a + 1) * 15 + " kWh";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "evbattery",
  means: "An EV chassis with its body lifted off: the battery module under the pointer slides out, its neighbours ease out after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[171, 171], [200, 185], [233, 202], null],
  mount,
});
