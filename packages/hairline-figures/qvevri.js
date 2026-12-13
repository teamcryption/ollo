/**
 * Qvevri: a tall egg-shaped clay jar sitting in a low ring cradle, a rope
 * band round its shoulder, a short neck with a thick rim and a flat stone lid
 * with a knob. The pointer over the jar lifts the lid off the mouth, higher
 * the nearer the pointer is to the neck, on a spring. At rest the lid sits a
 * little ajar, and the lid is the one bright mark.
 * The slider is how far the lid can lift.
 *
 * The pattern: a continuous lift on a spring; the hit is the jar's rest box.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[6, 3], [16, 10], [25, 22], [30, 36], [31, 46], [28, 58], [21, 68], [12, 76], [10, 80]];
const ZM = 84, LIFT = 30, REST = 3;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 2.45);
  const box = PROF.map(([r, z]) => [[-r, 0, z], [r, 0, z], [0, -r, z], [0, r, z]]).flat();
  fit(C, box.concat([[0, 0, ZM + LIFT * 1.3 + 8], [-16, 0, 0], [16, 0, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the cradle, then the jar: one hull of its profile rings, the rim's crease, the rope band
  put(solid(g), prism(P, front, disc(15), disc(13), 0, 5));
  const jar = solid(g), pts = [];
  for (const [r, z] of PROF) pts.push(...ringAt(P, disc(r), z));
  pts.push(...ringAt(P, disc(13), ZM - 1), ...ringAt(P, disc(13), ZM));
  jar.sil.setAttribute("d", poly(hull(pts)));
  jar.cr.setAttribute("d", open(ringAt(P, run(disc(11.5), front), ZM)));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(29.2), front), 58 - 4)) + open(ringAt(P, run(disc(29.6), front), 56)) }, g);
  const mouth = mk("path", { class: "nf", d: poly(ringAt(P, disc(9), ZM)) }, g);
  const lid = solid(g), knob = mk("path", { class: "nf" }, lid.g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const z = clamp(sp.x, 0, LIFT * 1.3);
    if (Math.abs(z - last) < 1e-3) return;
    last = z;
    const zl = ZM + z, dx = z * 0.12;
    const L = disc(14).map((q) => ({ ...q, u: q.u + dx })), Li = disc(12.5).map((q) => ({ ...q, u: q.u + dx }));
    put(lid, prism(P, front, L, Li, zl, zl + 3));
    const K = disc(3, 16).map((q) => ({ ...q, u: q.u + dx }));
    knob.setAttribute("d", poly(hull(ringAt(P, K, zl + 3).concat(ringAt(P, K, zl + 7)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, ZM + 4)[1], bot = P(0, 0, 0)[1], cx = P(0, 0, 40)[0];
  function retarget() {
    const t = over === null ? -1 : clamp((bot - over) / (bot - top), 0, 1);
    sp.t = t < 0 ? REST : LIFT * reach * (0.25 + 0.75 * t);

    lid.sil.classList.add("hi");
    read.textContent = t < 0 ? "rest" : Math.round(sp.t) + "cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - cx) < 50 && p[1] > top - 20 && p[1] < bot + 6 ? p[1] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "qvevri",
  means: "An egg-shaped clay qvevri in its cradle: the stone lid lifts off the mouth, higher the nearer the pointer is to the neck.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[200, 120], [200, 190], [200, 250], null],
  mount,
});
