/**
 * Faceting machine: a gem cutter's bench, a squat body with a round lap on
 * top and a mast standing at its side, the quill hinged on a collar on the
 * mast and holding the dop down to the lap. The pointer over the lap is where
 * the dop should touch: the quill tilts on the mast to that angle and the
 * collar rides up or down to keep the stone on the lap. The quill is bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on one spring (an angle), hit on the lap's plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 14, LZ = BZ + 3, MX = 48, QY = 7, L = 44, A0 = 20, A1 = 70, REST = 42, MTOP = 68;
const at = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));
const R = (d) => (d * Math.PI) / 180;

function cyl(P, a, b, r) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), n = Math.hypot(...d) || 1, e = d.map((x) => x / n);
  const w = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], pts = [];
  for (const c of [a, b]) for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-40, -40, 0], [58, 40, 0], [58, -40, 0], [-40, 40, 0], [MX, 0, MTOP + 2], [-36, 0, LZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -38, 58, 38, 9, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  put(solid(g), prism(P, front, circ(34, 56), circ(32, 56), BZ, LZ));
  put(solid(g), prism(P, front, at(circ(6, 24), 0, 0), null, LZ, LZ + 2));
  put(solid(g), prism(P, front, at(circ(3.2, 20), MX, 0), at(circ(2.2, 20), MX, 0), BZ, MTOP));
  const collar = solid(g), quill = mk("path", { class: "hi" }, g), dop = mk("path", {}, g);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = R(ang.x), hz = LZ + 5 + L * Math.sin(a);
    const [cr, ci] = rings(MX - 5, -5, MX + 5, QY + 3, 3, 1);
    put(collar, prism(P, front, cr, ci, hz - 4, hz + 4));
    const h = [MX - 2, QY, hz], m = [MX - 2 - (L - 9) * Math.cos(a), QY, hz - (L - 9) * Math.sin(a)];
    const tip = [MX - 2 - L * Math.cos(a), QY, hz - L * Math.sin(a)];
    quill.setAttribute("d", cyl(P, h, m, 3.4));
    dop.setAttribute("d", cyl(P, m, tip, 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], LZ);
      if (x > -50 && x < 66 && Math.abs(y) < 50) {
        on = true;
        ang.t = clamp((Math.acos(clamp((MX - 2 - x) / L, -1, 1)) * 180) / Math.PI, A0, A1);
      }
    }
    if (!on) ang.t = REST;
    read.textContent = on ? `${Math.round(ang.t)}°` : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "facetingmachine",
  means: "A gem faceting machine: the quill tilts on its mast to the pointer's angle, the collar riding to keep the dop on the lap.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 140], [216, 162], [240, 175], null],
  mount,
});
