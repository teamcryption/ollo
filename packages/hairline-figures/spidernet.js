/**
 * Spider net: a playground rope climbing net, a cone of ropes strung from a
 * ring of anchors on a round mat up to the top of a central mast, with rings
 * of rope knotted across them. The pointer is where the mast leans: the
 * mast tips toward it on a spring and the ropes stretch with it. At rest the
 * mast leans a little and its top knob is bright; when the pointer plays,
 * the whole mast is.
 * The slider is how far the mast may lean.
 *
 * The pattern: a continuous aim (terrain's spring, on two numbers); the hit
 * is on the mat's plane, which never moves.
 */
const { Cam, circ, fit, facing, hull, poly, prism, proj, clamp, rad, unproj, spring, stepS, seg, disposer, mk, pointer, put, register, solid } = HL;

const RM = 74, RA = 64, N = 10, H = 116, RINGS = [0.28, 0.52, 0.74], REST = [-12, 10];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = 22 * value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-RM, -RM, -5], [RM, RM, -5], [RM, -RM, -5], [-RM, RM, -5], [0, 0, H + 6], [-40, -40, H], [40, 40, H]], 200, 166);
  const P = proj(C), front = facing(C);

  function cyl(a, b, r, n = 20) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...d), e = d.map((x) => x / m);
    const z = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [e[1] * z[2] - e[2] * z[1], e[2] * z[0] - e[0] * z[2], e[0] * z[1] - e[1] * z[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (p) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => p[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  }

  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RM, 64), circ(RM - 2.5, 64), -5, 0));
  const anchors = Array.from({ length: N }, (_, i) => { const a = ((i + 0.5) / N) * Math.PI * 2; return [RA * Math.cos(a), RA * Math.sin(a), 0, Math.cos(a) + Math.sin(a)]; });
  for (const q of anchors) mk("path", { class: "nf lo", d: poly(circ(3, 12).map((s) => P(q[0] + s.u, q[1] + s.v, 0))) }, g);
  const backNet = mk("path", { class: "nf" }, g);
  const mast = mk("path", { class: "sil" }, g), collar = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const frontNet = mk("path", { class: "nf" }, g);

  const lx = spring(REST[0]), ly = spring(REST[1]);
  let last = "", over = false;
  function draw() {
    const key = lx.x.toFixed(2) + "," + ly.x.toFixed(2);
    if (key === last) return;
    last = key;
    const T = [lx.x, ly.x, Math.sqrt(H * H - lx.x * lx.x - ly.x * ly.x)];
    const at = (q, f) => P(q[0] + (T[0] - q[0]) * f, q[1] + (T[1] - q[1]) * f, q[2] + (T[2] - 4 - q[2]) * f);
    let fr = "", bk = "";
    anchors.forEach((q, i) => {
      const s = seg(P(q[0], q[1], 0), at(q, 1));
      if (q[3] > -0.2) fr += s; else bk += s;
      const q2 = anchors[(i + 1) % N], mid = q[3] + q2[3];
      for (const f of RINGS) { const s2 = seg(at(q, f), at(q2, f)); if (mid > 0) fr += s2; else bk += s2; }
    });
    frontNet.setAttribute("d", fr);
    backNet.setAttribute("d", bk);
    const d = T.map((x) => x / H);
    mast.setAttribute("d", cyl([0, 0, 0], T, 3.4));
    collar.setAttribute("d", cyl([0, 0, 0], d.map((x) => x * 12), 5.2));
    knob.setAttribute("d", cyl(T.map((x, j) => x - d[j] * 3), T.map((x, j) => x + d[j] * 6), 6.2));
  }
  const B = register(stage, (dt) => { const a = stepS(lx, dt), b = stepS(ly, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function set(on, x, y) {
    over = on;
    lx.t = x; ly.t = y;
    [mast, collar].forEach((el) => el.classList.toggle("hi", on));
    knob.classList.toggle("hi", true);
    read.textContent = on ? `${Math.round((Math.asin(Math.hypot(x, y) / H) * 180) / Math.PI)}°` : "rest";
    B.wake();
  }
  set(false, ...REST);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > RM + 40) { if (over) set(false, ...REST); return; }
      const k = (H * Math.sin(rad(maxA)) * clamp(r / RA, 0, 1)) / (r || 1);
      set(true, x * k, y * k);
    },
    leave: () => set(false, ...REST),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = 22 * v; }, destroy: bag.dispose };
}

hairline({
  name: "spidernet",
  means: "A rope climbing net, ropes strung from a ring of anchors to a central mast: the mast leans toward the pointer and the net stretches.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[200, 269], [279, 263], [121, 263], null],
  mount,
});
