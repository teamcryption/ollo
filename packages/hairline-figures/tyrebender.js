/**
 * Tyre bender: a wheelwright's bench machine, one cast frame standing on a
 * plinth with three rollers cantilevered from it, two below and one above in
 * a pyramid, and a crank on the near end of the drive roller. A flat iron bar
 * runs in over the left roller, under the top one, and curls up round it into
 * a hoop. The pointer is how far the bar has been fed: it runs through on a
 * spring, the hoop closes with it and the crank turns. At rest the hoop is
 * half made, its leading end bright. The slider is how far the curl may go.
 *
 * The pattern: a continuous feed read from the pointer's screen x.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, prism, proj, rings, run, circ, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZS = 36, R = 20, RR = 5, Y0 = 2, Y1 = 10, RY = 13, SL = 132, FMIN = 22;
const FMAX = R * (330 / 180) * Math.PI, REST = R * (135 / 180) * Math.PI;
const A0 = 0.55, ROLLS = [[-13, ZS - RR], [0, ZS + RR], [(R + RR) * Math.sin(A0), ZS + R - (R + RR) * Math.cos(A0)]];
const depth = (x, z) => 0.61 * x + 0.5 * z;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-SL + FMIN, Y0, ZS], [-36, -12, 0], [36, 22, 0], [36, -12, 0], [-36, 22, 0], [-R, Y0, ZS + 2 * R], [R, Y1, ZS + R], [-13, 24, ZS - 15]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // a body along y: the hull of its two end outlines (x, z), the near end's hidden half as the crease
  const xz = (ring, cx, cz) => ring.map((s) => ({ ...s, u: s.u + cx, v: s.v + cz }));
  function bar(el, ring, y0, y1) {
    el.sil.setAttribute("d", poly(hull(ring.map((s) => P(s.u, y0, s.v)).concat(ring.map((s) => P(s.u, y1, s.v))))));
    el.cr.setAttribute("d", open(run(ring, (s) => s.nu + 0.4 * s.nv > 0.15).map((s) => P(s.u, y1, s.v))));
    return el;
  }
  // the plinth, then the cast frame: a tapered upright, its corners rounded
  const [pr, pi] = rings(-36, -12, 36, 22, 4, 1.4);
  put(solid(g), prism(P, () => true, pr, pi, 0, 4));
  const fp = fillet([[-30, 4], [30, 4], [21, ZS + 12], [-21, ZS + 12]], [3, 3, 9, 9], 6);
  const frame = fp.map(([u, v], i) => {
    const a = fp[(i + fp.length - 1) % fp.length], b = fp[(i + 1) % fp.length];
    const nu = b[1] - a[1], nv = -(b[0] - a[0]), n = Math.hypot(nu, nv) || 1;
    return { u, v, nu: nu / n, nv: nv / n };
  });
  bar(solid(g), frame, -6, 0);
  const work = mk("g", {}, g);
  const rollEl = ROLLS.map(([x, z]) => {
    const el = bar(solid(g), xz(circ(RR, 24), x, z), 0, RY);
    return { el, d: depth(x, z) };
  });
  const crank = mk("g", {}, g);
  bar(solid(crank), xz(circ(2.4, 16), ROLLS[0][0], ROLLS[0][1]), RY, RY + 3);
  const arm = mk("path", { class: "nf sil" }, crank), knob = solid(crank);

  const f = spring(REST);
  let last = NaN, over = null;
  function profile(fe) {
    const pts = [], s0 = fe - SL;
    for (let k = 0; k <= 48; k++) {
      const s = s0 + (k / 48) * SL;
      if (s <= 0) pts.push([s, ZS]);
      else { const a = s / R; pts.push([R * Math.sin(a), ZS + R * (1 - Math.cos(a))]); }
    }
    return pts;
  }
  function draw() {
    const fe = f.x;
    if (fe === last) return;
    last = fe;
    const pr2 = profile(fe), items = rollEl.map((r) => ({ d: r.d, g: r.el.g }));
    for (let k = 0; k < pr2.length - 1; k++) {
      const [a, b] = [pr2[k], pr2[k + 1]];
      items.push({ k, a, b, d: depth((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.01 });
    }
    items.sort((p, q) => p.d - q.d);
    work.replaceChildren();
    const n = pr2.length - 2;
    for (const s of items) {
      if (s.g) { work.appendChild(s.g); continue; }
      const A = P(s.a[0], Y0, s.a[1]), Bn = P(s.b[0], Y0, s.b[1]), A2 = P(s.a[0], Y1, s.a[1]), B2 = P(s.b[0], Y1, s.b[1]);
      mk("path", { class: "fo", d: poly([A, Bn, B2, A2]) }, work);
      let d = open([A, Bn]) + open([A2, B2]);
      if (s.k === 0) d += open([A, A2]);
      mk("path", { class: "nf sil", d }, work);
      if (s.k === n) mk("path", { class: "nf hi", d: open([Bn, B2]) }, work);
    }
    const t = -fe / RR, [hx, hz] = ROLLS[0], cx = hx + Math.cos(t) * 10, cz = hz + Math.sin(t) * 10;
    arm.setAttribute("d", open([P(hx, RY + 3, hz), P(cx, RY + 3, cz)]));
    const kr = xz(circ(1.8, 12), cx, cz);
    knob.sil.setAttribute("d", poly(hull(kr.map((s) => P(s.u, RY + 3, s.v)).concat(kr.map((s) => P(s.u, RY + 10, s.v))))));
  }
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-SL + FMIN, Y1, ZS)[0], Rt = P(R + 8, Y0, ZS)[0];
  function retarget() {
    const want = over == null ? REST : FMIN + clamp((over - L) / (Rt - L), 0, 1) * (FMAX - FMIN);
    f.t = clamp(REST + (want - REST) * reach, FMIN, FMAX);
    read.textContent = over == null ? "rest" : `${Math.round((f.t / R) * 180 / Math.PI)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] > L - 10 && p[0] < Rt + 10 && p[1] > 30 && p[1] < 300 ? p[0] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = clamp(v, 0.2, 1); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "tyrebender",
  means: "A wheelwright's tyre bender: the pointer feeds a flat iron bar through three rollers and it curls into a hoop as the crank turns.",
  rules: [1, 3, 5, 8],
  range: [0.2, 1, 1],
  tour: [[120, 110], [215, 140], [268, 150], null],
  mount,
});
