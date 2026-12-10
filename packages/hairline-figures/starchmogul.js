/**
 * Starch mogul: a depositing table, a gantry across it carrying three
 * nozzles, and a starch tray of moulds riding under them. The pointer, read
 * along the table, slides the tray; every mould that has passed under the
 * nozzles is filled. At rest the tray sits part-way, two columns filled, and
 * the gantry beam is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous slide (terrain's spring on one offset); the hit is
 * on the tray's top plane, which never moves.
 */
const {
  Cam, fit, facing, prism, proj, rings, unproj, spring, stepS, clamp,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TL = 30, TW = 15, ZT = 8, ZTOP = 12, OMAX = 16, REST = -4, COLS = [-25, -16, -7, 2, 11, 20], ROWS = [-9, 0, 9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-48, -26, 0], [48, 26, 0], [48, -26, 0], [-48, 26, 0], [0, -26, 36], [0, 26, 36]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, ...rings(-3, -27, 3, -21, 1.5, 0.6), 0, 30));
  put(solid(g), prism(P, front, ...rings(-46, -20, 46, 20, 6, 1.4), 0, ZT));
  const tray = solid(g);
  const pits = [];
  for (const x of COLS) for (const y of ROWS) pits.push({ x, y, d: flatDot(g, C, 1.7, "dot off"), cls: "dot off" });
  for (const y of ROWS) {
    const [r, i] = rings(-1.8, y - 1.8, 1.8, y + 1.8, 1.8, 0.6);
    put(solid(g), prism(P, front, r, i, 18, 30));
  }
  put(solid(g), prism(P, front, ...rings(-3, 21, 3, 27, 1.5, 0.6), 0, 30));
  const beam = solid(g);
  put(beam, prism(P, front, ...rings(-4.5, -28, 4.5, 28, 2.5, 1), 30, 36));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const o = sp.x;
    if (Math.abs(o - drawn) < 1e-3) return;
    drawn = o;
    put(tray, prism(P, front, ...rings(-TL + o, -TW, TL + o, TW, 4, 1.2), ZT, ZTOP));
    for (const p of pits) {
      place(p.d, P(p.x + o, p.y, ZTOP));
      const cls = p.x + o >= 0 ? "dot m" : "dot off";
      if (cls !== p.cls) { p.cls = cls; p.d.setAttribute("class", cls); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    sp.t = x === null ? REST : clamp(x, -OMAX, OMAX);
    tray.sil.classList.toggle("hi", x !== null);
    beam.sil.classList.toggle("hi", x === null);
    const n = COLS.filter((c) => c + sp.t >= 0).length * ROWS.length;
    read.textContent = x === null ? "rest" : n + " pcs";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZTOP); set(Math.abs(y) > 30 || Math.abs(x) > 54 ? null : x); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "starchmogul",
  means: "A starch mogul: the pointer slides the tray of moulds under the nozzles, and every mould past them is filled.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 167], [262, 190], [168, 148], null],
  mount,
});
