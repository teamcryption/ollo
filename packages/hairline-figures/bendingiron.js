/**
 * Bending iron: a hot iron pipe held out from a post on a bench plate, with a
 * thin rib strip laid over its top. The pointer is where the rib should go:
 * the strip wraps round the iron toward it, on a spring, and the read-out
 * gives the wrap in degrees. At rest the rib is part bent. The slider is the
 * furthest the rib may wrap.
 *
 * The pattern: a continuous angle (spotlights' spring); the hit is the
 * pointer's screen angle round the iron's fixed axis, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 12, CZ = 46, Y0 = -28, Y1 = 30, SW = 15, LF = 34, LT = 92, REST = 64;
const V = [0.612, 0.612, 0.5];

/** A round rod from a to b, radius r0 at a and r1 at b: its hull and the cap that faces the viewer. */
function tube(P, a, b, r0, r1 = r0, n = 24) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const toward = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0;
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: poly(toward ? ring(b, r1 * 0.78) : ring(a, r0 * 0.78)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = false;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-44, -46, 0], [44, 40, 0], [-44, 40, 0], [44, -46, 0], [-LF, 0, CZ + R + 2], [0, Y0 - 12, CZ + 8], [LT - LF, 0, CZ + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the bench plate with its screw holes, the cord, the post, the iron
  const plate = block(-44, -46, 44, 40, 5, 1.6, 0, 5);
  for (const [hx, hy] of [[-34, -36], [34, -36], [-34, 30], [34, 30]]) mk("path", { class: "nf lo", d: poly(Array.from({ length: 16 }, (_, i) => P(hx + 2.4 * Math.cos(i * Math.PI / 8), hy + 2.4 * Math.sin(i * Math.PI / 8), 5))) }, plate.g);
  mk("path", { class: "nf", d: open([P(0, Y0 - 12, CZ - 4), P(-10, Y0 - 16, CZ - 20), P(-20, Y0 - 14, 20), P(-26, Y0 - 10, 5)]) }, g);
  block(-8, Y0 - 14, 8, Y0 - 4, 3, 1, 5, CZ + 8);
  put(solid(g), tube(P, [0, Y0 - 4, CZ], [0, Y1, CZ], R, R - 1.5));

  const strip = mk("path", { class: "sil hi" }, g), edge = mk("path", { class: "nf lo" }, g);
  const th = spring(REST);
  let drawn = NaN;

  /** The rib's middle line: flat over the top, round the iron by t degrees, then straight on. */
  function profile(t) {
    const Rs = R + 0.9, a = (t * Math.PI) / 180, pts = [[-LF, CZ + Rs], [0, CZ + Rs]];
    for (let k = 1; k <= 14; k++) { const f = (a * k) / 14; pts.push([Rs * Math.sin(f), CZ + Rs * Math.cos(f)]); }
    const [ex, ez] = pts[pts.length - 1], lt = LT - LF - Rs * a;
    pts.push([ex + lt * Math.cos(a), ez - lt * Math.sin(a)]);
    return pts;
  }
  function draw() {
    const t = clamp(th.x, 0, MAX);
    if (t === drawn) return;
    drawn = t;
    const pr = profile(t), near = pr.map(([x, z]) => P(x, SW, z)), far = pr.map(([x, z]) => P(x, -SW, z));
    strip.setAttribute("d", poly(near.concat(far.reverse())));
    edge.setAttribute("d", open(pr.map(([x, z]) => P(x, SW - 2, z))));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  // the wrap whose radius points where the pointer is, round the iron's axis on screen
  const c0 = P(0, 0, CZ), ang = (dx, dy) => (Math.atan2(dx, -dy) * 180) / Math.PI;
  const table = Array.from({ length: 181 }, (_, f) => { const q = P(Math.sin((f * Math.PI) / 180), 0, CZ + Math.cos((f * Math.PI) / 180)); return ang(q[0] - c0[0], q[1] - c0[1]); });
  function wrapAt([sx, sy]) {
    const a = ang(sx - c0[0], sy - c0[1]);
    if (a < table[0]) return 0;
    let best = 0, bd = Infinity;
    table.forEach((s, f) => { const d = Math.abs(s - a); if (d < bd) { bd = d; best = f; } });
    return best;
  }
  function retarget(t) {
    th.t = over ? clamp(t, 0, MAX) : REST;
    read.textContent = over ? Math.round(th.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.hypot(p[0] - c0[0], p[1] - c0[1]) < 170; retarget(wrapAt(p)); },
    leave: () => { over = false; retarget(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(REST);
  return { set: (v) => { MAX = v; drawn = NaN; th.t = over ? clamp(th.t, 0, MAX) : REST; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bendingiron",
  means: "A rib strip over a hot bending iron: it wraps round the iron toward the pointer, and the read-out gives the bend in degrees.",
  rules: [1, 3, 5, 8],
  range: [70, 100, 125],
  tour: [[236, 108], [216, 141], [210, 173], null],
  mount,
});
