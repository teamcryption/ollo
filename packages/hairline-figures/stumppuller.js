/**
 * Stump puller: a tripod of three poles over a tree stump, a winding drum at
 * its apex, a long sweep lever on the drum and a chain down to the stump,
 * whose roots spread at its foot. The pointer walks the sweep round: the
 * lever turns to face it on a spring, and the further it is swept from rest
 * the higher the chain draws the stump out of its hole. At rest the stump
 * sits low, roots half out, the sweep bright. The slider is the lift per turn.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 62, LEGR = 44, L = 58, REST = 0.35, LIFT = 16;
const LEGS = [100, 220, 340].map((d) => (d * Math.PI) / 180);
const ROOTS = [20, 110, 165, 250, 300].map((d) => (d * Math.PI) / 180);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.55);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([L * Math.cos(a), L * Math.sin(a), H + 13], [LEGR * Math.cos(a), LEGR * Math.sin(a), 0]); }
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A tapered rod from a to b, radius r0 to r1: its silhouette path. */
  function tube(a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [-e[1], e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const ring = (o, r) => Array.from({ length: 16 }, (_, i) => {
      const t = (i / 16) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => o[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    return poly(hull(ring(a, r0).concat(ring(b, r1))));
  }

  mk("path", { class: "nf dash", d: poly(ringAt(P, circ(17, 40), 0)) }, g);
  const legPath = (a) => tube([LEGR * Math.cos(a), LEGR * Math.sin(a), 0], [5 * Math.cos(a), 5 * Math.sin(a), H], 2, 1.6);
  const near = (a) => Math.cos(a) + Math.sin(a) > 0;
  LEGS.filter((a) => !near(a)).forEach((a) => mk("path", { class: "sil", d: legPath(a) }, g));
  const farRoots = mk("g", {}, g), stump = solid(g), rings = mk("path", { class: "nf lo" }, stump.g), nearRoots = mk("g", {}, g);
  const rootEls = ROOTS.map((a) => ({ a, el: mk("path", { class: "sil" }, near(a) ? nearRoots : farRoots) }));
  const chain = mk("path", { class: "nf lo" }, g);
  LEGS.filter(near).forEach((a) => mk("path", { class: "sil", d: legPath(a) }, g));
  put(solid(g), prism(P, front, circ(8, 32), circ(6.8, 32), H, H + 9));
  const lever = mk("path", { class: "sil hi" }, g), hitch = mk("path", { class: "sil" }, g);

  const th = spring(REST), lift = spring(3);
  let lastKey = "";
  function draw() {
    const key = th.x.toFixed(3) + "," + lift.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const z = lift.x;
    const top = ringAt(P, circ(9, 32), z + 18), foot = ringAt(P, circ(13, 32), z);
    put(stump, { sil: poly(hull(top.concat(foot))), crease: open(ringAt(P, run(circ(7.8, 32), front), z + 18)) });
    rings.setAttribute("d", poly(ringAt(P, circ(4.5, 24), z + 18)) + poly(ringAt(P, circ(1.5, 12), z + 18)));
    for (const r of rootEls) r.el.setAttribute("d", tube([10 * Math.cos(r.a), 10 * Math.sin(r.a), z + 3], [24 * Math.cos(r.a), 24 * Math.sin(r.a), z - 4], 3.4, 1.2));
    chain.setAttribute("d", seg(P(0, 0, H), P(0, 0, z + 18)) + seg(P(-3, 0, z + 18), P(0, 0, z + 23)) + seg(P(3, 0, z + 18), P(0, 0, z + 23)));
    const c = Math.cos(th.x), s = Math.sin(th.x), ex = L * c, ey = L * s;
    lever.setAttribute("d", tube([-6 * c, -6 * s, H + 10.5], [ex, ey, H + 10.5], 2.2, 1.6));
    hitch.setAttribute("d", tube([ex, ey, H + 10.5], [ex, ey, H + 2], 1.4, 1.4));
  }

  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(lift, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    let over = null;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); if (Math.hypot(x, y) < 95) over = Math.atan2(y, x); }
    const d = over === null ? 0 : wrap(over - REST);
    th.t = th.t + wrap(REST + d - th.t);
    lift.t = over === null ? 3 : clamp(3 + LIFT * gain * Math.abs(d) / Math.PI, 3, 3 + LIFT);
    read.textContent = over === null ? "rest" : Math.round(lift.t * 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "stumppuller",
  means: "A tripod stump puller: the sweep lever turns toward the pointer and the chain draws the stump up out of its hole.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[236, 163], [150, 200], [92, 145], null],
  mount,
});
