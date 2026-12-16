/**
 * Rushlight holder: a turned wooden foot, an iron upright, and on top a
 * spring nip, a fixed jaw and a moving jaw with a counterweight knob, holding
 * a rush whose tip burns. The pointer opens the nip toward it and the flame
 * grows; leaving lets the nip close and the flame settle low. At rest the
 * flame is the bright mark. The slider is how far the nip can open.
 *
 * The pattern: one part turning on a pivot (open), one value read out.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rrect, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const PZ = 80, JL = 26, TIP = [46, 0, PZ + 16];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value / 100;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-22, -22, 0], [22, 22, 0], [22, -22, 0], [-22, 22, 0], [TIP[0], 0, TIP[2] + 26], [-16, 0, PZ + 22], [JL, 0, PZ + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const hullP = (pts) => poly(hull(pts.map((p) => P(...p))));
  const cyl = (x, y, r, z0, z1, n = 24) => { const pts = []; for (const z of [z0, z1]) for (const q of disc(x, y, r, n)) pts.push([q.u, q.v, z]); return pts; };
  const bar = (x0, x1, h) => { const pts = []; for (const z of [-h, h]) for (const q of rrect(x0, -1.8, x1, 1.8, 1.4, 3)) pts.push([q.u, q.v, z]); return pts; };

  // the foot: a turned block, then a collar
  put(solid(g), prism(P, front, disc(0, 0, 22, 40), disc(0, 0, 20, 40), 0, 7));
  put(solid(g), prism(P, front, disc(0, 0, 11, 32), disc(0, 0, 9.5, 32), 7, 13));
  // the upright
  mk("path", { class: "sil", d: hullP(cyl(0, 0, 1.8, 13, PZ)) }, g);
  // the fixed jaw, level, with its pivot lug
  mk("path", { class: "sil", d: hullP(bar(-4, JL, 1.4).map(([x, y, z]) => [x, y, z + PZ])) }, g);
  // the rush, laid in the nip and slanting up to its burning tip
  const r0 = [10, 0, PZ + 0.5], dir = [TIP[0] - r0[0], 0, TIP[2] - r0[2]];
  const rush = [];
  for (const t of [-0.25, 1]) for (const q of circ(0.9, 10)) rush.push([r0[0] + dir[0] * t, q.v, r0[2] + dir[2] * t + q.u]);
  mk("path", { class: "sil", d: hullP(rush) }, g);
  // the moving jaw and its counterweight knob, turning about the pivot
  const jaw = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g), pin = mk("path", { class: "nf lo" }, g);
  const flame = mk("path", { class: "sil hi" }, g), wick = mk("path", { class: "nf lo" }, g);
  const sp = spring(0);
  let last = NaN;

  function draw(o) {
    if (o === last) return;
    last = o;
    const a = rad(5 + o * amp * 34), c = Math.cos(a), s = Math.sin(a);
    const T = ([x, y, z]) => [x * c - z * s, y, PZ + 2.9 + x * s + z * c];
    jaw.setAttribute("d", hullP(bar(-6, JL - 2, 1.4).map(T)));
    knob.setAttribute("d", hullP(cyl(-10, 0, 3.6, -2, 6).map(T)));
    pin.setAttribute("d", poly(disc(0, 0, 1.2, 12).map((q) => P(...T([q.u, -1.8, q.v])))));
    const h = 8 + o * amp * 18, pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, r = 3.6 * Math.sin(Math.PI * (0.12 + t * 0.88)) * (1 - t * 0.35); for (const q of disc(TIP[0], 0, Math.max(r, 0.3), 16)) pts.push([q.u, q.v, TIP[2] + 1 + t * h]); }
    flame.setAttribute("d", hullP(pts));
    wick.setAttribute("d", poly(disc(TIP[0], 0, 1.4, 10).map((q) => P(q.u, q.v, TIP[2] + 1 + h * 0.32))));
  }
  draw(0);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let lastP = null;
  function aim(p) {
    lastP = p;
    sp.t = p ? clamp(0.55 + (p[0] - 200) / 260, 0.3, 1) : 0;
    read.textContent = p ? Math.round(8 + sp.t * amp * 18) + " mm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v / 100; last = NaN; draw(sp.x); aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "rushlight",
  means: "A rushlight holder: the pointer opens the spring nip toward it and the rush flame grows taller; leaving lets it settle.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 100],
  tour: [[288, 80], [240, 110], [180, 140], null],
  mount,
});
