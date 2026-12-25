/**
 * House on a bridge: a long house spanning a stream between two raised
 * banks, a gabled wing on each bank with windows, a chimney and a door with
 * steps, joined across the water by a glass middle with a glass floor. The
 * pointer near the stream lifts the glass middle out from between the wings,
 * higher the closer it comes. At rest the house is whole, the glass middle
 * bright. The slider is the reach.
 *
 * The pattern: one part answering distance (terrain), a spring on its
 * height, measured on the ground plane, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 150, Y = 64, BZ = 10, Y0 = 14, Y1 = 46, WZ = 32, RZ = 46, M0 = 62, M1 = 88, LIFT = 30, MC = [75, 30];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, 0, -4], [X, Y, -4], [X, 0, -4], [0, Y, -4], [30, 30, RZ + 10], [M1, Y1, WZ + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const set = (s, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (...a) => set(solid(g), ...a);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const rect = (pts) => poly(pts.map((q) => P(...q)));

  // the stream bed and its ripples, then the two banks
  box(0, 0, X, Y, -4, 0, 4, 1.4);
  let rip = "";
  for (const [x, y] of [[54, 10], [70, 52], [84, 20], [62, 58], [90, 40]]) { const o = []; for (let i = 0; i <= 8; i++) o.push(P(x + i * 1.3, y + 0.8 * Math.sin(i * 1.3), 0)); rip += open(o); }
  line(rip);
  box(0, 0, 48, Y, 0, BZ, 2, 1);
  box(102, 0, X, Y, 0, BZ, 2, 1);

  // a gabled wing: walls, windows on the long face, a roof as the hull of eaves and ridge
  const wing = (x0, x1, door) => {
    box(x0, Y0, x1, Y1, BZ, WZ, 1, 0.8);
    let d = "";
    for (let x = x0 + 5; x + 9 <= x1 - 3; x += 13) d += rect([[x, Y1, 17], [x + 9, Y1, 17], [x + 9, Y1, 27], [x, Y1, 27]]) + seg(P(x + 4.5, Y1, 17), P(x + 4.5, Y1, 27));
    if (door) d += rect([[x1, 24, BZ], [x1, 34, BZ], [x1, 34, 26], [x1, 24, 26]]);
    line(d, "nf");
    const foot = rrect(x0 - 2, Y0 - 3, x1 + 2, Y1 + 3, 0.8, 4), top = rrect(x0 - 2, 29.5, x1 + 2, 30.5, 0.4, 4), inner = rrect(x0 - 1.2, 29.7, x1 + 1.2, 30.3, 0.2, 4);
    put(solid(g), { sil: poly(hull(ringAt(P, foot, WZ).concat(ringAt(P, top, RZ)))), crease: open(ringAt(P, run(inner, front), RZ)) });
    line(seg(P(x1 + 2, Y1 + 3, WZ), P(x1 + 2, 30, RZ)), "nf lo");
  };
  wing(20, M0, false);
  box(30, 18, 36, 24, 38, 54, 0.8, 0.6);

  // the glass middle: frame, floor, mullions, all following one height
  const mid = solid(g), glass = mk("path", { class: "nf lo" }, mid.g);
  const h = spring(0);
  let last = -1;
  function draw() {
    if (Math.abs(h.x - last) < 0.01) return; last = h.x;
    const z = h.x;
    set(mid, M0, Y0 + 1, M1, Y1 - 1, BZ + z, WZ - 2 + z, 1, 0.8);
    let d = "";
    for (let x = M0 + 6.5; x < M1; x += 6.5) d += seg(P(x, Y1 - 1, BZ + 2 + z), P(x, Y1 - 1, WZ - 3 + z)) + seg(P(x, Y0 + 1.8, WZ - 2 + z), P(x, Y1 - 1.8, WZ - 2 + z));
    d += seg(P(M0 + 0.8, Y1 - 1, BZ + 2 + z), P(M1 - 0.8, Y1 - 1, BZ + 2 + z));
    glass.setAttribute("d", d);
  }
  wing(M1, 128, true);
  box(132, 23, 138, 35, BZ, BZ + 2, 0.6, 0.4); box(128, 23, 134, 35, BZ + 2, BZ + 4, 0.6, 0.4);

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  let was = null;
  function aim(p) {
    let on = false, f = 0;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      if (wx > -4 && wx < X + 4 && wy > -4 && wy < Y + 4) { on = true; const dd = Math.hypot(wx - MC[0], wy - MC[1]) / (50 * (0.6 + reach)); f = Math.max(0.1, Math.exp(-dd * dd)); }
    }
    h.t = on ? LIFT * f : 0;
    const txt = on ? Math.round(h.t * 10) + "cm" : "rest";
    if (txt !== was) { was = txt; read.textContent = txt; }
    B.wake();
  }
  mid.sil.classList.add("hi");
  draw(); aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "streamhouse",
  means: "A long house bridging a stream on two banks: the glass middle lifts out from between its wings as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0, 0.6, 1.4],
  tour: [[202, 185], [170, 170], [235, 205], null],
  mount,
});
