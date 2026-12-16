/**
 * Kraut cutter: a long board with a rail down each side and three slanted
 * blades across its middle, and an open box with a cabbage in it riding
 * between the rails. The pointer's place along the board is where the box
 * rides: it slides down over the blades and back. At rest it waits short of
 * the blades, bright. The slider is how far the box may travel.
 */
const { Cam, circ, clamp, fit, hull, poly, proj, rrect, seg, unproj, spring, stepS, disposer, mk, pointer, register } = HL;
const R3 = (ring, z) => ring.map((q) => [q.u, q.v, z]);
const box = (x0, y0, x1, y1, r, z0, z1, b = 2) => { const a = rrect(x0, y0, x1, y1, r, 4); return { pts: R3(a, z0).concat(R3(a, z1)), cr: R3(rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.5), 4), z1) }; };
const part = (parent) => { const g = mk("g", {}, parent); return { g, s: mk("path", { class: "sil" }, g), c: mk("path", { class: "nf lo" }, g) }; };
const L = 140, D = 42, BZ = 5, W = 30, X0 = 5, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [L, D, 0], [L, 0, 30], [0, D, 30], [0, 0, 30], [L, D, 5]], 200, 166);
  const P = proj(C), pp = (p) => P(...p);
  const draw = (el, s) => { el.s.setAttribute("d", poly(hull(s.pts.map(pp)))); el.c.setAttribute("d", s.cr ? poly(s.cr.map(pp)) : ""); };
  const g = mk("g", {}, svg);

  // the board, its hanging hole, the far rail and the blades
  const board = part(g);
  draw(board, box(0, 0, L, D, 6, 0, BZ, 1.6));
  mk("path", { class: "nf lo", d: poly(R3(circ(3, 20).map((q) => ({ u: q.u + 9, v: q.v + D / 2 })), BZ).map(pp)) }, board.g);
  draw(part(g), box(2, 1, L - 2, 5, 1.5, BZ, BZ + 4, 0.8));
  let bl = "";
  for (let k = 0; k < 3; k++) { const x = 72 + k * 12; bl += seg(P(x, 7, BZ), P(x + 9, D - 7, BZ)) + seg(P(x + 2.5, 7, BZ), P(x + 11.5, D - 7, BZ)); }
  mk("path", { class: "nf lo", d: bl }, g);

  // the riding box with its cabbage, then the near rail in front of it
  const rider = part(g), cab = mk("path", { class: "nf" }, rider.g), leafl = mk("path", { class: "nf lo" }, rider.g);
  const nearRail = part(g);
  draw(nearRail, box(2, D - 5, L - 2, D - 1, 1.5, BZ, BZ + 4, 0.8));
  rider.s.classList.add("hi");

  const sp = spring(REST);
  let last = NaN;
  function render(v) {
    if (v === last) return;
    last = v;
    const x = X0 + clamp(v * reach, 0, 1) * (L - W - 2 * X0), cx = x + W / 2, cy = D / 2;
    draw(rider, box(x, 6, x + W, D - 6, 5, BZ + 0.5, BZ + 17, 2));
    const dome = [];
    for (let i = 0; i <= 5; i++) { const t = (i / 5) * (Math.PI / 2); dome.push(...R3(circ(11 * Math.cos(t), 24).map((q) => ({ u: q.u + cx, v: q.v + cy })), BZ + 17 + 8 * Math.sin(t))); }
    cab.setAttribute("d", poly(hull(dome.map(pp))));
    leafl.setAttribute("d", seg(P(cx - 7, cy + 4, BZ + 21), P(cx + 2, cy - 3, BZ + 25)) + seg(P(cx + 1, cy + 7, BZ + 20), P(cx + 6, cy - 2, BZ + 23)));
  }
  render(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); render(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function aim(v) {
    on = v;
    sp.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round(v * reach * (L - W - 2 * X0) / 2) + "cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [wx, wy] = unproj(C, sx, sy, BZ);
      aim(wx > -15 && wx < L + 15 && wy > -25 && wy < D + 15 ? clamp((wx - W / 2) / (L - W), 0, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; render(sp.x); if (on !== null) aim(on); }, destroy: bag.dispose };
}

hairline({
  name: "krautboard",
  means: "A kraut cutter: the open box with its cabbage rides along the board's rails to where the pointer is, over the blades.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[145, 156], [200, 183], [270, 218], null],
  mount,
});
