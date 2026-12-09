/**
 * Senet: a long board box, its top ruled into three rows of ten squares, with
 * a drawer in its end that holds the playing pieces: spools and cones. The
 * pointer along the box is how far the drawer is out: it slides toward the
 * pointer on a spring, and the pieces come out with it, row by row. At rest
 * the drawer is a little open, its front bright. The slider is how quickly
 * the drawer follows.
 *
 * The pattern: a continuous reach (spotlights' spring, on one length); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 116, BY = 40, BZ = 16, DY0 = 7, DY1 = 33, DZ0 = 2.5, DZ1 = 12.5, OMIN = 6, OMAX = 46, REST = 24;
// pieces in the drawer: distance behind its front, y, kind (0 spool, 1 cone); painted far to near
const PIECES = [[8, 13, 0], [8, 20, 1], [8, 27, 0], [18, 13, 1], [18, 20, 0], [18, 27, 1], [28, 13, 0], [28, 20, 1], [28, 27, 0], [38, 13, 1], [38, 20, 0], [38, 27, 1]]
  .sort((a, b) => a[1] - a[0] - (b[1] - b[0]));
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, 0], [BX + OMAX + 2, DY1, 0], [BX + OMAX + 2, DY0, 0], [0, BY, 0], [0, 0, BZ], [BX, 0, BZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [o, i] = rings(0, 0, BX, BY, 3, 1.2); put(solid(g), prism(P, front, o, i, 0, BZ)); }
  {
    const x0 = 6, x1 = BX - 6, y0 = 5, y1 = BY - 5;
    let d = "";
    for (let c = 0; c <= 10; c++) { const x = x0 + ((x1 - x0) * c) / 10; d += seg(P(x, y0, BZ), P(x, y1, BZ)); }
    for (let r = 0; r <= 3; r++) { const y = y0 + ((y1 - y0) * r) / 3; d += seg(P(x0, y, BZ), P(x1, y, BZ)); }
    mk("path", { d, class: "nf lo" }, g);
  }
  const tray = solid(g), pg = mk("g", {}, g), side = solid(g), panel = solid(g), knob = solid(g);
  panel.sil.classList.add("hi");
  const pieces = PIECES.map(() => mk("path", { class: "" }, pg));
  const O = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    const o = Math.round(O.x * 100) / 100;
    if (o === last) return;
    last = o;
    const fx = BX + o;
    { const [r, i] = rings(BX, DY0, fx, DY1, 1.5, 1.6); put(tray, prism(P, front, r, i, DZ0, DZ1)); }
    { const [r, i] = rings(BX, DY1 - 1.6, fx, DY1, 0.6, 0.3); put(side, prism(P, front, r, i, DZ0, DZ1)); }
    { const [r, i] = rings(fx - 2.5, DY0 - 1, fx, DY1 + 1, 1, 0.6); put(panel, prism(P, front, r, i, DZ0 - 0.5, DZ1 + 0.5)); }
    put(knob, prism(P, front, disc(fx + 1.8, 20, 2), disc(fx + 1.8, 20, 1.3), 6, 9));
    PIECES.forEach(([d, y, kind], k) => {
      const x = fx - d, el = pieces[k];
      if (x < BX + 4) { el.setAttribute("d", ""); return; }
      const pts = kind ? ringAt(P, disc(x, y, 3.2), DZ0 + 0.5).concat(ringAt(P, disc(x, y, 0.9), DZ1 + 3))
        : ringAt(P, disc(x, y, 2.8), DZ0 + 0.5).concat(ringAt(P, disc(x, y, 2.8), DZ1 + 1.5));
      el.setAttribute("d", poly(hull(pts)));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(O, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    O.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(over / 3)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > 40 && x < BX + OMAX + 24 && y > -24 && y < BY + 24 ? clamp(x - BX + 4, OMIN, OMAX) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { O.k = 100 * v; O.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "senet",
  means: "A senet board box: its drawer slides out toward the pointer, bringing the spools and cones out row by row.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[268, 214], [306, 234], [324, 243], null],
  mount,
});
