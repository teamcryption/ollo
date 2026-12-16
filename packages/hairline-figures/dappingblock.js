/**
 * Dapping block: a steel cube with round cups sunk in its top, a flat metal
 * disc lying in the largest cup and a ball-ended punch standing over it. The
 * pointer is how low the hand is: lower, and the punch drops into the cup;
 * lower still, it domes the disc, which sinks and narrows into a bowl. At
 * rest the punch hangs a little over the disc, bright. The slider is how
 * quickly the punch follows (a stiffer or softer spring).
 *
 * The pattern: a continuous press (terrain's spring, on a height); the hit is
 * on the plane of the block's top, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, TOP = 30, CUP = [36, 36, 9.5], HIGH = 30, SHANK = 40, REST = 0.3;
const CUPS = [[13, 13, 5], [13, 33, 4], [33, 13, 4.5], [13, 48, 3], [48, 13, 3.4]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [W, W, 0], [W, 0, 0], [0, W, 0], [CUP[0], CUP[1], TOP + HIGH + SHANK + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, W, 5, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, TOP));
  // the cups: a rim at the top, and the bottom of the bowl a little lower and smaller
  let d = "";
  for (const [x, y, r] of CUPS.concat([CUP])) d += poly(ringAt(P, disc(x, y, r), TOP)) + poly(ringAt(P, disc(x + r * 0.12, y + r * 0.12, r * 0.45), TOP));
  mk("path", { class: "nf lo", d }, body.g);
  const dsk = mk("path", {}, g), dent = mk("path", { class: "nf lo" }, g);
  const punch = mk("path", { class: "sil hi" }, g), cap = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    const q = Math.round(t * 400) / 400;
    if (q === last) return;
    last = q;
    const [x, y] = CUP, dm = clamp((q - 0.7) / 0.3, 0, 1);
    const dz = TOP + 0.6 - 2.4 * dm, dr = lerp(8, 6.4, dm);
    dsk.setAttribute("d", poly(hull(ringAt(P, disc(x, y, dr), dz).concat(ringAt(P, disc(x, y, dr), dz + 0.9)))));
    dent.setAttribute("d", dm > 0.02 ? poly(ringAt(P, disc(x + 0.6, y + 0.6, dr * 0.55 * dm), dz + 0.9)) : "");
    const zb = q < 0.7 ? lerp(TOP + HIGH, TOP + 1.5, q / 0.7) : dz + 0.9;
    const pts = [];
    for (const [r, z] of [[1.6, 0], [3.4, 0.9], [4.4, 2.6], [4.6, 4.4], [3.4, 8], [3.4, SHANK]]) pts.push(...ringAt(P, disc(x, y, r, 24), zb + z));
    punch.setAttribute("d", poly(hull(pts)));
    cap.setAttribute("d", poly(ringAt(P, disc(x, y, 2.4, 24), zb + SHANK)));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // lower on screen is further toward the near corner of the block's top
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -20 || y < -20 || x > W + 30 || y > W + 30 || Math.abs(x - y) > 50) return null;
    return clamp((x + y - 20) / (2 * W - 20), 0, 1);
  }
  function aim(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : t < 0.7 ? "gap " + Math.round((1 - t / 0.7) * HIGH) + " mm" : "dome " + (((t - 0.7) / 0.3) * 2.4).toFixed(1) + " mm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dappingblock",
  means: "A dapping block: the punch drops into a cup and domes the disc as the pointer lowers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 150], [200, 192], [200, 222], null],
  mount,
});
