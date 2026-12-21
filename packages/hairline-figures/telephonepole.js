/**
 * Telephone pole: a timber pole with a crossarm and four insulators on a
 * plot of ground, beside a gabled house with a door, a window and a service
 * mast on its roof. The pointer picks a band of the plot, from back to
 * front: that many drop lines run from the insulators to the mast, each
 * paying out in turn. At rest two lines are up, the last bright. The slider
 * is the stagger.
 */
const {
  Cam, fit, proj, facing, rings, prism, put, solid, mk, poly, hull, open, circ, ringAt, unproj, lerp,
  tween, tset, tval, tdone, register, pointer, disposer,
} = HL;

const N = 4, PX = 24, PY = 34, TOP = 96, IY = [22, 30, 38, 46], REST = 0;
const LX = 136, LY = 72, MX = 92, MY = 36, MZ = 58;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[0, 0, -5], [LX, LY, -5], [LX, 0, -5], [0, LY, -5], [PX, PY, TOP + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, LX, LY, 6, 2); put(solid(g), prism(P, front, r, i, -5, 0)); }
  put(solid(g), prism(P, front, disc(PX, PY, 2.8), disc(PX, PY, 1.8), 0, TOP));
  { const [r, i] = rings(PX - 2, IY[0] - 5, PX + 2, IY[3] + 5, 1, 0.5); put(solid(g), prism(P, front, r, i, TOP - 10, TOP - 6)); }
  for (const y of IY) put(solid(g), prism(P, front, disc(PX, y, 1.5, 12), disc(PX, y, 0.8, 12), TOP - 6, TOP - 2));

  // the house: walls, a gabled roof with its ridge along y, door and window on the front wall
  { const [r, i] = rings(72, 18, 116, 56, 1.5, 1); put(solid(g), prism(P, front, r, i, 0, 26)); }
  mk("path", { d: poly([P(116, 40, 0), P(116, 48, 0), P(116, 48, 15), P(116, 40, 15)]) + poly([P(116, 24, 11), P(116, 34, 11), P(116, 34, 19), P(116, 24, 19)]), class: "nf" }, g);
  { const [r, i] = rings(116, 38, 121, 50, 1, 0.5); put(solid(g), prism(P, front, r, i, 0, 2)); }
  const E = 26, RZ = 44, rx = 94;
  const roof = [[69, 15, E], [119, 15, E], [69, 59, E], [119, 59, E], [rx, 15, RZ], [rx, 59, RZ]].map((q) => P(...q));
  const rs = solid(g);
  rs.sil.setAttribute("d", poly(hull(roof)));
  rs.cr.setAttribute("d", open([P(69, 59, E), P(rx, 59, RZ), P(119, 59, E)]) + open([P(rx, 15, RZ), P(rx, 59, RZ)]));
  mk("path", { d: poly(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return P(rx + 3 * Math.cos(a), 59, 34 + 3 * Math.sin(a)); })), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(MX, MY, 1.3, 12), disc(MX, MY, 0.6, 12), 40, MZ));

  const lines = IY.map((y, k) => ({ k, y, el: mk("path", { class: "nf" }, g), c: tween(k <= REST ? 1 : 0), last: NaN }));
  function drawLine(l, c) {
    if (c === l.last) return;
    l.last = c;
    // an unconnected line hangs coiled down the pole; connecting swings its end up to the mast
    const a = [PX + 2, l.y, TOP - 2], m = [MX, MY - 3 + l.k * 2, MZ - 1], hang = [PX + 4 + l.k * 2, l.y + 6, 14], pts = [];
    const b = [lerp(hang[0], m[0], c), lerp(hang[1], m[1], c), lerp(hang[2], m[2], c)];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, bow = (1 - c) * 6 * Math.sin(Math.PI * t);
      pts.push(P(lerp(a[0], b[0], t) + bow, lerp(a[1], b[1], t), lerp(a[2], b[2], t) - 9 * c * Math.sin(Math.PI * t)));
    }
    l.el.setAttribute("d", open(pts));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of lines) { drawLine(l, tval(l.c, now)); if (!tdone(l.c, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The band of the plot under the pointer, on the ground plane: four bands from back (small y) to front. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > LX + 4 || y < -4 || y > LY + 4) return -1;
    return Math.min(N - 1, Math.max(0, Math.floor((y / LY) * N)));
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    lines.forEach((l, k) => {
      tset(l.c, k <= to ? 1 : 0, now, Math.abs(k - to) * stag);
      l.el.classList.toggle("hi", k === to);
    });
    read.textContent = a < 0 ? "rest" : (a + 1) + (a ? " lines" : " line");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "telephonepole",
  means: "A pole with a crossarm beside a house: drop lines run from the insulators to the roof mast, one more per band of the plot.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[150, 170], [176, 219], [215, 250], null],
  mount,
});
