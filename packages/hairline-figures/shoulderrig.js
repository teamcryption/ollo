/**
 * Shoulder rig: twin rods over a shoulder pad, a counterweight disc on the
 * back end, a baseplate on the front, and a cross bar with a rosette and a
 * grip hanging at each end. The pointer is where the hands reach: both grips
 * swing forward (or back) on their rosettes, on a spring, until their ends sit
 * nearest it. At rest the grips hang a little forward and the near rosette is
 * bright.
 * The slider is how quickly the grips follow (a stiffer or softer spring).
 *
 * The pattern: a continuous value (one spring on the swing angle); the hit
 * reads a fixed table of grip poses, never the pose on screen.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], RZ = 34, BX = 4, BY = 27, GL = 24, AMIN = -20, AMAX = 75, REST = 18;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function tube(P, a, b, r, n = 16) {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const ring = (c, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const ra = ring(a, r), rb = ring(b, r), dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ra.concat(rb))), crease: poly(dv > 0 ? ring(b, r * 0.75) : ring(a, r * 0.75)) };
}
const end = (deg, y) => [BX + GL * Math.sin(rad(deg)), y, RZ - 3 - GL * Math.cos(rad(deg))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-56, -8, RZ + 8], [40, 8, RZ + 4], [-40, 12, 20], end(AMIN, BY), end(AMAX, BY), end(AMIN, -BY), end(AMAX, -BY), end(0, BY), end(0, -BY)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  put(solid(g), tube(P, [-56, 0, RZ], [-49, 0, RZ], 8, 32));
  box(-42, -12, -18, 12, 7, 1.8, RZ - 12, RZ - 4);
  const gripFar = solid(g);
  put(solid(g), tube(P, [BX, -BY - 2, RZ], [BX, -BY + 2, RZ], 4, 24));
  put(solid(g), tube(P, [-48, -5, RZ], [40, -5, RZ], 1.5));
  put(solid(g), tube(P, [-48, 5, RZ], [40, 5, RZ], 1.5));
  box(-34, -8, -24, 8, 2, 0.8, RZ - 3, RZ + 3);
  put(solid(g), tube(P, [BX, -BY, RZ], [BX, BY, RZ], 1.7));
  box(BX - 4, -8, BX + 4, 8, 2, 0.8, RZ - 3, RZ + 3);
  box(18, -11, 38, 11, 3, 1.1, RZ + 1.5, RZ + 4.5);
  const ros = solid(g);
  put(ros, tube(P, [BX, BY - 2, RZ], [BX, BY + 2, RZ], 4, 24));
  const gripNear = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const a = sp.x;
    put(gripFar, tube(P, [BX, -BY, RZ - 3], end(a, -BY), 3));
    put(gripNear, tube(P, [BX, BY, RZ - 3], end(a, BY), 3));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    let best = null, bd = Infinity;
    if (p) for (let d = AMIN; d <= AMAX; d += 1) for (const y of [-BY, BY]) {
      const q = P(...end(d, y)), dd = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (dd < bd) { bd = dd; best = d; }
    }
    const on = best !== null && bd < 90;
    sp.t = on ? clamp(best, AMIN, AMAX) : REST;
    gripNear.sil.classList.toggle("hi", on);
    gripFar.sil.classList.toggle("hi", on);
    ros.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shoulderrig",
  means: "A camera shoulder rig: both grips swing forward on their rosettes until their ends sit nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[193, 247], [136, 244], [305, 182], null],
  mount,
});
