/**
 * Vaccination centre: three booths in a row, each with a chair, a side table
 * and a curtain on a rail, and the cold box of vials standing open in front.
 * The curtain of the booth under the pointer slides right back, and its
 * neighbours' draw a little. At rest the middle booth is open and bright, the
 * first shut and the last half drawn. The slider is how far the curtains open.
 *
 * The pattern: pick by screen x along the row, at rest; one spring a curtain;
 * a falloff to the neighbours.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, turned boxes, drums, wall panels, lines and rods, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const set = (s, T, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, T(a), T(b), z0, z1));
    return s;
  };
  const box = (to, ...q) => set(solid(to), (r) => r, ...q);
  // a box in a frame of its own, turned by a and standing at cx, cy
  const turn = (cx, cy, a) => (ring) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const tube = (s, x, y, R, z0, z1) => { put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1)); return s; };
  const drum = (to, ...q) => tube(solid(to), ...q);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rodD = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const rod = (to, pts, r, cls = "sil") => path(to, rodD(pts, r), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, set, box, turn, at, tube, drum, onX, onY, line, rodD, rod, shell };
}
const N = 3, BW = 42, DP = 34, H = 50, RESTS = [0.08, 0.94, 0.44], FALL = [1, 0.22, 0.04];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const W = N * BW + 3, { P, g, path, box, drum, onY, line, rod } = kit(svg, 2.06, W, 76, H);
  let reach = value;
  box(g, -4, -4, W, 76, -4, 0, 2);
  box(g, -1, -4, W, 0, 0, H, 0.8);
  const booths = [];
  for (let k = 0; k < N; k++) {
    const x = k * BW, b = mk("g", {}, g);
    box(b, x - 1, 0, x + 2, DP, 0, H, 0.8);
    // a notice on the back wall, the side table with its tray, and the chair
    onY(b, 0, x + 10, 28, x + 22, 43, 1); for (const z of [39, 36, 33]) line(b, [[x + 12.5, 0, z], [x + (z === 33 ? 17 : 19.5), 0, z]]);
    for (const [i, j] of [[28, 4], [37, 4], [28, 13], [37, 13]]) rod(b, [[x + i, j, 0.6], [x + i, j, 16]], 0.8);
    box(b, x + 26, 2, x + 39, 15, 16, 18, 1.2); drum(b, x + 30, 7, 2, 18, 23); drum(b, x + 35.4, 9.5, 2, 18, 22);
    for (const [i, j] of [[8, 13], [22, 13], [8, 26], [22, 26]]) rod(b, [[x + i, j, 0.6], [x + i, j, 12]], 0.9);
    box(b, x + 6.6, 10, x + 23.4, 13, 15, 33, 1.2);
    box(b, x + 6.6, 11.6, x + 23.4, 28, 12, 15.4, 2);
    rod(b, [[x + 25.5, 25.5, 12], [x + 25.5, 25.5, 21]], 0.8);
    box(b, x + 24, 14, x + 27, 27, 21, 23, 1);
    const cur = path(b, "", "sil"), folds = path(b, ""), rail = rod(b, [[x + 2, DP, H - 1], [x + BW, DP, H - 1]], 0.9);
    booths.push({ k, x, cur, folds, rail, sp: spring(RESTS[k]), last: NaN });
  }
  box(g, N * BW - 1, 0, N * BW + 2, DP, 0, H, 0.8);
  // the cold box: the open lid leaning on its hinge, the body, the vials in the tray, the handle
  const cx = 93, cy = 49, w = 30, d = 19, z = 17;
  path(g, poly(hull([[cy, z], [cy - 3.5, z + 1], [cy - 8, z + 17], [cy - 4.6, z + 18]].flatMap(([y, q]) => [P(cx, y, q), P(cx + w, y, q)]))), "sil");
  path(g, poly([[cx + 2.6, cy - 0.6, z + 3], [cx + w - 2.6, cy - 0.6, z + 3], [cx + w - 2.6, cy - 4.2, z + 15.6], [cx + 2.6, cy - 4.2, z + 15.6]].map((p) => P(...p))));
  box(g, cx, cy, cx + w, cy + d, 0, z, 2.4);
  for (const y of [cy + 6.4, cy + 12.4]) for (let i = 0; i < 4; i++) { drum(g, cx + 6 + i * 6, y, 1.9, z, z + 4); drum(g, cx + 6 + i * 6, y, 1.3, z + 4, z + 5.6); }
  onY(g, cy + d, cx + 9, 7, cx + 21, 11, 1.8, "sil");
  // the queue: two posts and the rope between them
  for (const x of [16, 46]) { drum(g, x, 62, 4.4, 0, 1.6); rod(g, [[x, 62, 2], [x, 62, 20]], 1); drum(g, x, 62, 1.9, 19, 22); }
  line(g, Array.from({ length: 17 }, (_, i) => [16 + (i / 16) * 30, 62, 18 - 6 * Math.sin((i / 16) * Math.PI)]), "nf sil");

  function draw(b) {
    if (b.sp.x === b.last) return;
    b.last = b.sp.x;
    const a = b.x + 3, len = lerp(BW - 4, 10, b.last), n = 8, amp = lerp(1, 1.4, b.last);
    const edge = (q) => Array.from({ length: n * 8 + 1 }, (_, i) => P(a + (i / (n * 8)) * len, DP + amp * Math.sin((i / 8) * Math.PI * 2), q));
    b.cur.setAttribute("d", poly([...edge(H - 2.4), ...edge(3).reverse()]));
    b.folds.setAttribute("d", Array.from({ length: n }, (_, i) => { const x = a + ((i + 0.25) / n) * len; return seg(P(x, DP + amp, 4), P(x, DP + amp, H - 3.4)); }).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const b of booths) { if (stepS(b.sp, dt)) m = true; draw(b); } return m; });
  bag.add(B.unregister);
  function aim(p) {
    let on = 1;
    if (p) { let bd = Infinity; for (const b of booths) { const q = Math.abs(P(b.x + BW / 2, DP, 0)[0] - p[0]); if (q < bd) { bd = q; on = b.k; } } }
    for (const b of booths) {
      b.sp.t = p ? 0.96 * FALL[Math.abs(b.k - on)] * reach : RESTS[b.k];
      b.cur.classList.toggle("hi", b.k === on); b.rail.classList.toggle("hi", b.k === on);
    }
    read.textContent = p ? Math.round(booths[on].sp.t * 180) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  booths.forEach(draw);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "vaccinationcentre",
  means: "A vaccination centre: the curtain of the booth under the pointer slides back, and the booths beside it open a little.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[142, 138], [214, 175], [287, 210], null],
  mount,
});
