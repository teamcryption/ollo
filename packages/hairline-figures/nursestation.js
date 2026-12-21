/**
 * Nurse station: a long counter with fully rounded ends under an overhanging
 * top, two monitors on stands, a chart rack of binders at one end and a row
 * of chart drawers along the front. The pointer picks a drawer by where it
 * is along the counter: it slides right out, the others ease out a little,
 * staggered from it. At rest one drawer stands open, bright. The slider is
 * the stagger.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CW = 128, CD = 28, CZ = 40, N = 4, DX0 = 8, DW = 26, GAP = 2, REST = [2, 1.5, 12, 2], FAV = 2, OUT = 24, CHARTS = [12, 8, 15, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, -4, 0], [CW + 4, CD + OUT + 2, 0], [CW + 4, -4, 0], [-4, CD + OUT + 2, 0], [30, 9, 72], [124, 12, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, 0, 0, CW, CD, 0, CZ, 14, 1.6);
  // the drawers, painted before the top that overhangs them
  const drawers = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), x0 = DX0 + k * (DW + GAP);
    drawers.push({ k, x0, s: solid(grp), h: mk("path", { class: "nf" }, grp), e: tween(REST[k]), last: NaN });
  }
  function draw(d, ext) {
    if (ext === d.last) return;
    d.last = ext;
    const y1 = CD + ext, [o, i] = rings(d.x0, CD - 3, d.x0 + DW, y1, 1.8, 0.8);
    put(d.s, prism(P, front, o, i, 8, 32));
    d.h.setAttribute("d", seg(P(d.x0 + DW / 2 - 5, y1, 26), P(d.x0 + DW / 2 + 5, y1, 26)));
  }
  box(g, -4, -4, CW + 4, CD + 4, CZ, CZ + 4, 16, 1.6);

  // two monitors facing the front, each on a stand
  for (const x of [22, 60]) {
    box(g, x + 8, 6, x + 18, 14, CZ + 4, CZ + 5.5, 2, 0.8);
    box(g, x + 11.5, 8, x + 14.5, 11, CZ + 5.5, CZ + 12, 1, 0.5);
    const m = box(g, x, 11, x + 26, 13.5, CZ + 11, CZ + 30, 1.6, 0.6);
    mk("path", { class: "nf lo", d: poly([P(x + 2, 13.5, CZ + 13), P(x + 24, 13.5, CZ + 13), P(x + 24, 13.5, CZ + 28), P(x + 2, 13.5, CZ + 28)]) }, m.g);
  }
  // the chart rack: a tray of binders standing at uneven heights
  box(g, 96, 4, 124, 22, CZ + 4, CZ + 7, 2, 0.8);
  [18, 22, 15, 20, 17].forEach((h, k) => box(g, 98 + k * 5, 6, 101.5 + k * 5, 20, CZ + 7, CZ + 7 + h, 1, 0.5));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) { draw(d, tval(d.e, now)); if (!tdone(d.e, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 20);
    if (x < DX0 - 4 || x > DX0 + N * (DW + GAP) + 2 || y < 0 || y > CD + OUT + 4) return -1;
    return clamp(Math.floor((x - DX0) / (DW + GAP)), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drawers.forEach((d, k) => {
      const dd = Math.abs(k - a), e = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 7 : 2.5;
      tset(d.e, e, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : CHARTS[a] + " charts";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "nursestation",
  means: "A nurse station counter with monitors and a chart rack: the chart drawer under the pointer slides out, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[146, 163], [183, 182], [221, 201], null],
  mount,
});
