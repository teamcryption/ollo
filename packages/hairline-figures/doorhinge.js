/**
 * Door hinge: a doorway in a wall on a floor, its door hung on two hinges at
 * the left jamb. The pointer on the floor is where the door should swing to:
 * the leaf turns on its hinges toward it, on a spring, and over the wall it
 * swings shut into its frame. At rest the door stands open and the two
 * hinges are bright. The slider is the rest angle.
 *
 * The pattern: a continuous aim; the hit is on the floor's plane, which never
 * moves, or the wall's fixed outline.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const OW = 46, H = 94, TH = 16, WW = 24, LEAF = 3.5, FY = 54;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const xf = (ring, ox, oy, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: ox + q.u * c - q.v * s, v: oy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let restA = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-WW - 6, -12, -3], [OW + WW + 6, -12, -3], [OW + WW + 6, FY, -3], [-WW - 6, FY, -3], [-WW, -5, H + TH], [OW + WW, -5, H + TH]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-WW - 6, -12, OW + WW + 6, FY, 5, 2); put(solid(g), prism(P, front, r, i, -3, 0)); }
  for (const [x0, x1, z0, z1] of [[-WW, 0, 0, H], [OW, OW + WW, 0, H], [-WW, OW + WW, H, H + TH]]) {
    const [r, i] = rings(x0, -5, x1, 2, 1.4, 0.7);
    put(solid(g), prism(P, front, r, i, z0, z1));
  }
  // the swing, a dashed arc on the floor, behind the leaf it belongs to
  const arc = [];
  for (let t = 0; t <= 24; t++) { const a = (t / 24) * rad(88); arc.push(P(0.5 + (OW - 1) * Math.cos(a), 2 + (OW - 1) * Math.sin(a), 0)); }
  mk("path", { d: open(arc), class: "nf dash" }, g);
  const leaf = solid(g), LR = rings(0, -LEAF, OW - 1, 0, 0.9, 0.5);
  const knob = flatDot(g, C, 1.7, "dot off");
  const hinges = [[16, 28], [66, 78]].map(([z0, z1]) => {
    const s = solid(g);
    put(s, prism(P, front, disc(0.5, 2, 2), disc(0.5, 2, 1.3), z0, z1));
    return s;
  });

  const sp = spring(rad(restA));
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    put(leaf, prism(P, front, xf(LR[0], 0.5, 2, a), xf(LR[1], 0.5, 2, a), 1, H - 1));
    const c = Math.cos(a), s = Math.sin(a), u = OW - 7, v = 0.8;
    place(knob, P(0.5 + u * c - v * s, 2 + u * s + v * c, 46));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const wall = hull([[-WW, 2, 0], [OW + WW, 2, 0], [-WW, 2, H + TH], [OW + WW, 2, H + TH], [-WW, -5, H + TH], [OW + WW, -5, H + TH]].map((p) => P(...p)));
  function inside([x, y], poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], cr = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (cr !== 0) { if (s && Math.sign(cr) !== s) return false; s = Math.sign(cr); }
    }
    return true;
  }
  function hit(p) {
    const [wx, wy] = unproj(C, p[0], p[1], 0);
    if (wy > 2 && wy < FY && wx > -WW - 6 && wx < OW + WW + 6) return clamp(Math.atan2(wy - 2, wx - 0.5), 0, rad(86));
    return inside(p, wall) ? 0 : null;
  }
  let act;
  function setAim(t) {
    act = t;
    const on = t !== null;
    sp.t = on ? t : rad(restA);
    leaf.sil.classList.toggle("hi", on);
    hinges.forEach((h) => h.sil.classList.toggle("hi", !on));
    read.textContent = on ? Math.round((t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  setAim(null);
  bag.add(pointer(stage, { move: (p) => setAim(hit(p)), leave: () => setAim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { restA = v; if (act === null) setAim(null); }, destroy: bag.dispose };
}

hairline({
  name: "doorhinge",
  means: "A door hung on two hinges in its frame: the leaf swings toward the pointer on the floor, and shuts into the frame over the wall.",
  rules: [1, 3, 4, 5],
  range: [20, 62, 86],
  tour: [[202, 242], [150, 228], [200, 130], null],
  mount,
});
