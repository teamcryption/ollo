/**
 * Stockexchange: a classical exchange on three steps, a hall with a door,
 * six columns, a deep beam carrying a ticker band, and a gable pediment.
 * The pointer picks a column: it takes the bright, the ticker scrolls to it
 * and the ticker dots near it brighten. At rest the second column is bright.
 * The slider is how far the ticker scrolls per column.
 *
 * The pattern: one of many in a single row; the pick is the column whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = [10, 30, 50, 70, 90, 110], CY = 54, FAV = 1, ND = 15;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, -4, 0], [126, 70, 0], [126, -4, 0], [-6, 70, 0], [60, 31, 100]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  block(-6, -4, 126, 70, 0, 4); block(-3, -2, 123, 67, 4, 8); block(0, 0, 120, 64, 8, 12);
  block(8, 4, 112, 40, 12, 62);
  mk("path", { class: "nf lo", d: poly([P(52, 40, 12), P(52, 40, 38), P(60, 40, 42), P(68, 40, 38), P(68, 40, 12)]) }, g);
  const cols = CX.map((x, k) => {
    const s = solid(g);
    put(s, prism(P, front, disc(x, CY, 4.5), disc(x, CY, 3.6), 12, 58));
    block(x - 6, CY - 6, x + 6, CY + 6, 58, 62, 1, 0.6);
    return s;
  });
  block(-2, 0, 122, 62, 62, 80, 1.5, 0.8);
  // the ticker band on the beam's face, and its dots
  mk("path", { class: "nf lo", d: seg(P(0, 62, 64), P(120, 62, 64)) }, g);
  const dots = Array.from({ length: ND }, () => mk("path", { class: "nf lo" }, g));
  // the pediment: a gable over the front
  const tri = (y, i) => [P(-2 + i * 2.4, y, 80 + i), P(122 - i * 2.4, y, 80 + i), P(60, y, 100 - i * 1.4)];
  mk("path", { class: "sil", d: poly(hull(tri(0, 0).concat(tri(62, 0)))) }, g);
  mk("path", { class: "nf lo", d: open(tri(62, 2.2).concat([tri(62, 2.2)[0]])) }, g);

  const off = tween(0);
  let last = "", act = -2;
  const draw = (now) => {
    const o = tval(off, now), key = o.toFixed(2) + act;
    if (key === last) return;
    last = key;
    const focus = CX[act >= 0 ? act : FAV];
    dots.forEach((d, i) => {
      const x = 4 + ((((i * 7.4 + o) % 112) + 112) % 112);
      const h = 2 + 11 * Math.max(0.08, Math.exp(-((x - focus) ** 2) / 300));
      d.setAttribute("d", poly([P(x - 1.6, 62.2, 65), P(x + 1.6, 62.2, 65), P(x + 1.6, 62.2, 65 + h), P(x - 1.6, 62.2, 65 + h)]));
    });
  };
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(off, now); });
  bag.add(B.unregister);

  const mids = CX.map((x) => P(x, CY, 36));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    tset(off, a < 0 ? 0 : (a + 1) * step, now, 0);
    cols.forEach((s, k) => s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : 180 + a * 37 + " pts";
    last = ""; B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { step = v; }, destroy: bag.dispose };
}

hairline({
  name: "stockexchange",
  means: "A columned exchange: the column under the pointer lights and the ticker bars on its beam scroll and peak at it.",
  rules: [1, 4, 5, 8],
  range: [6, 14, 24],
  tour: [[110, 120], [180, 150], [250, 180], null],
  mount,
});
