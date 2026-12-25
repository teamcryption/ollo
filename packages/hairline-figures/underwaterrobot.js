/**
 * Underwater robot: a patch of seabed with a pipeline lying on two concrete
 * sleepers, a few rocks, and a small inspection drone hovering beside the
 * pipe on its tether, a buoyancy block on top, a thruster each side and two
 * lamps on its nose, their beams falling on the seabed. The pointer is where
 * the pipe should be inspected: the drone flies along it, on a spring. At rest
 * it hangs near the middle, its lamps bright. The slider is how quickly it
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim along one axis; the hit is on the seabed's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -78, X1 = 78, PY = -12, PR = 8, PZ = PR + 3, RY = 14, H = 22, XMIN = -52, XMAX = 50, REST = -6;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[X0, -46, -5], [X1, 46, -5], [X0, 46, -5], [X1, -46, -5], [X0 + 18, RY - 4, H + 52], [XMAX + 14, RY, H + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (par, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, o, i, z0, z1)); };
  // the seabed: a rounded patch with a slab's thickness
  put(solid(g), prism(P, front, rrect(X0, -46, X1, 46, 26, 10), rrect(X0 + 2, -44, X1 - 2, 44, 24, 10), -5, 0));
  const rock = (x, y, r, h) => put(solid(g), prism(P, front, disc(x, y, r, 20), disc(x, y, r - 1, 20), 0, h));
  rock(-40, -36, 6, 5); rock(30, -34, 8, 6); rock(42, -28, 4, 3);
  // sleepers, then the pipe: the hull of its two end rings, its near end face, two weld rings
  block(g, -44, PY - 13, -34, PY + 13, 2, 0.8, 0, 6);
  block(g, 34, PY - 13, 44, PY + 13, 2, 0.8, 0, 6);
  const ringX = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, PY + r * Math.cos(a), PZ + r * Math.sin(a)); });
  mk("path", { class: "sil", d: poly(hull(ringX(X0, PR).concat(ringX(X1 - 2, PR)))) }, g);
  const half = (x) => Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI - 0.3; return P(x, PY + PR * Math.cos(a), PZ + PR * Math.sin(a)); });
  mk("path", { class: "nf lo", d: open(half(-12)) + open(half(16)) + poly(ringX(X1 - 2, PR - 2.5)) }, g);
  mk("path", { class: "nf", d: poly(ringX(X1 - 2, PR)) }, g);

  // the drone: tether, beams and spot behind; far thruster, body, buoyancy block, near thruster; lamps
  const tether = mk("path", { class: "nf lo" }, g), beams = mk("path", { class: "nf dash" }, g);
  const thrF = solid(g), body = solid(g), foam = solid(g), thrN = solid(g);
  const lamps = mk("path", { class: "nf hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(x) {
    if (x === last) return;
    last = x;
    put(thrF, prism(P, front, disc(x - 2, RY - 11, 3.4, 18), disc(x - 2, RY - 11, 2.4, 18), H + 3, H + 10));
    let [o, i] = rings(x - 12, RY - 8, x + 12, RY + 8, 4, 1.2); put(body, prism(P, front, o, i, H, H + 12));
    [o, i] = rings(x - 11, RY - 7, x + 9, RY + 7, 3.5, 1); put(foam, prism(P, front, o, i, H + 12, H + 18));
    put(thrN, prism(P, front, disc(x - 2, RY + 11, 3.4, 18), disc(x - 2, RY + 11, 2.4, 18), H + 3, H + 10));
    const lens = (y) => poly(Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return P(x + 12.1, y + 2.6 * Math.cos(a), H + 6 + 2.6 * Math.sin(a)); }));
    lamps.setAttribute("d", lens(RY - 4.5) + lens(RY + 4.5));
    const sx = clamp(x + 30, X0 + 10, X1 - 10), spot = disc(sx, RY, 9, 28).map((q) => P(q.u, q.v, 0.3));
    beams.setAttribute("d", poly(spot) + seg(P(x + 12, RY - 4.5, H + 6), P(sx - 3, RY - 9, 0.3)) + seg(P(x + 12, RY + 4.5, H + 6), P(sx + 3, RY + 9, 0.3)));
    const tp = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16; tp.push(P(x - 4 + (X0 + 18 - x) * t * t, RY - 4 * t, H + 18 + 34 * Math.sqrt(t))); }
    tether.setAttribute("d", open(tp));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(x) {
    sp.t = x == null ? REST : clamp(x, XMIN, XMAX);
    read.textContent = x == null ? "rest" : Math.round((sp.t - X0) * 2) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.abs(y) < 50 && x > X0 && x < X1 ? x : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "underwaterrobot",
  means: "A small underwater drone beside a seabed pipeline: it flies along the pipe to where the pointer is, lamps lighting the seabed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 190], [223, 232], [270, 255], null],
  mount,
});
