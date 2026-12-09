/**
 * Dhow: a wooden trading dhow, a long hull with a pointed bow and a raised
 * poop deck at its stern, a mast raked forward and a big triangular lateen
 * sail laced to a long sloping yard. The pointer is where the wind should take
 * it: the yard and the sail swing round the mast to face it. At rest the yard
 * is eased a little to port, the sail bright. The slider is how far the yard
 * may swing.
 *
 * The pattern: one part turning to follow the pointer (spring); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, proj, rings, prism, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = 10, REST = -0.32;
// a boat's plan: a pointed bow at +u, a full round stern at -u, as a ring with normals
function plan(us, ub, w, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(c >= 0 ? [ub * c, w * s * Math.pow(Math.abs(s), c)] : [us * Math.pow(-c, 0.4), w * Math.sign(s) * Math.pow(Math.abs(s), 0.5)]);
  }
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1;
    return { u: p[0], v: p[1], nu: dv / l, nv: -du / l };
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = (value * Math.PI) / 180;
  const C = Cam(45, 0.5, 2.05);
  const ext = [[-46, -15, 0], [62, 0, 0], [-46, 15, 0], [-40, 0, 30]];
  for (const a of [-1.3, 0, 1.3]) for (const [u, z] of [[38, 30], [-44, 84], [-28, 20]]) ext.push([MX + u * Math.cos(a), u * Math.sin(a), z]);
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // the hull: a narrow keel plan at the waterline, the wide deck plan at the sheer
  const foot = plan(-36, 46, 7), deck = plan(-44, 60, 14), inner = plan(-42, 57.5, 12.2);
  put(solid(g), {
    sil: poly(hull(foot.map((q) => P(q.u, q.v, 0)).concat(deck.map((q) => P(q.u, q.v, 12))))),
    crease: open(run(inner, front).map((q) => P(q.u, q.v, 12))),
  });
  // the poop deck at the stern, and a rail line along the waist
  const [pr, pi] = rings(-40, -10, -20, 10, 7, 1.2);
  put(solid(g), prism(P, front, pr, pi, 12, 17));
  mk("path", { class: "nf lo", d: seg(P(-18, 0, 12), P(MX - 3, 0, 12)) + seg(P(MX + 4, 0, 12), P(44, 0, 12)) }, g);
  const mast = mk("path", { class: "nf sil" }, g);
  mast.setAttribute("d", seg(P(MX, 0, 12), P(MX + 6, 0, 76)));
  const rig = mk("g", {}, g);
  const sail = mk("path", { class: "sil hi" }, rig), seam = mk("path", { class: "nf lo" }, rig), yard = mk("path", { class: "nf sil" }, rig);

  const th = spring(REST);
  let last = NaN, behind = null;
  function draw(a) {
    if (Math.abs(a - last) < 0.002) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a), W = (u, z) => P(MX + 3 + u * c, u * s, z);
    // the yard: low tip forward, high tip aft; the sail hangs from it to a clew over the poop
    const A = W(38, 30), B = W(-44, 84), K = W(-28, 20), mid = W(-6, 58);
    const belly = W(-8, 30);
    sail.setAttribute("d", poly(fillet([A, mid, B, K, belly], [2, 0, 2, 2, 8], 3)));
    seam.setAttribute("d", seg(W(-20, 68), W(-16, 26)) + seg(W(8, 46), W(2, 28)));
    yard.setAttribute("d", seg(W(42, 27.5), W(-48, 87)));
    // the sail sits aft of the mast: painted behind it while aft is the far side
    const b = c + s > 0;
    if (b !== behind) { behind = b; if (b) mast.after(rig); else rig.after(mast); }
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  let lastP = null;
  function aim(p) {
    const w = p && unproj(C, p[0], p[1], 0);
    if (!w || Math.abs(w[0]) > 110 || Math.abs(w[1]) > 80) { th.t = REST; read.textContent = "rest"; }
    else {
      th.t = clamp(Math.atan2(w[1], w[0] - MX + 50), -maxA, maxA);
      const d = Math.round((th.t * 180) / Math.PI);
      read.textContent = "hdg " + (d > 0 ? "+" : "") + d + "°";
    }
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => { lastP = p; aim(p); }, leave: () => { lastP = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = (v * Math.PI) / 180; if (lastP) aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "dhow",
  means: "A wooden trading dhow: its long yard and triangular lateen sail swing round the raked mast to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 75],
  tour: [[272, 300], [330, 210], [170, 250], null],
  mount,
});
