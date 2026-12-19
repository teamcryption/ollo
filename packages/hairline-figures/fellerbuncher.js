/**
 * Feller buncher: a tracked forestry machine, a house with its cab and an
 * engine box, and a boom ending in a felling head round a cut tree, beside
 * its stump. The pointer's height over the frame raises the boom: the head
 * lifts the tree off the stump and tilts it back toward the machine. At rest
 * the tree has just come off the stump, the head bright. The slider is how
 * quickly the boom follows.
 *
 * The pattern: a continuous lift (one spring on the boom angle); the hit is
 * the pointer's screen height, which never moves with the drawing.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S0 = [10, 0, 22], L = 40, A0 = rad(-4), A1 = rad(34), TILT = 0.45, REST = 0.12;
const add = (p, d, k) => p.map((x, i) => x + d[i] * k);

/** A round body along one axis: the hull of rings at [centre, radius] stops. */
function tube(P, rs, n = 16) {
  const a = rs[0][0], b = rs[rs.length - 1][0], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e = d.map((x) => x / (Math.hypot(...d) || 1));
  let u = [e[1], -e[0], 0]; if (Math.hypot(...u) < 1e-3) u = [1, 0, 0];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
  for (const [c, r] of rs) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
    pts.push(P(c[0] + r * (co * u[0] + si * v[0]), c[1] + r * (co * u[1] + si * v[1]), c[2] + r * (co * u[2] + si * v[2])));
  }
  return poly(hull(pts));
}

function pose(v) {
  const a = lerp(A0, A1, v), t = v * TILT, d = [-Math.sin(t), 0, Math.cos(t)];
  const E = [S0[0] + L * Math.cos(a), 0, S0[2] + L * Math.sin(a)];
  return { a, d, E, B: add(E, d, -18) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const hi = pose(1), lo = pose(0);
  fit(C, [[-24, -18, 0], [24, 18, 0], [-24, 18, 0], [24, -18, 0], add(hi.B, hi.d, 64), add(lo.B, lo.d, 64), [lo.E[0] + 12, 0, 0], [lo.E[0] + 4, 14, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const y0 of [-17, 7]) put(solid(g), prism(P, front, ...rings(-24, y0, 24, y0 + 10, 5, 1.4), 0, 8));
  put(solid(g), prism(P, front, circ(10, 32), circ(8.8, 32), 8, 10));
  put(solid(g), prism(P, front, ...rings(-16, -13, 16, 13, 4, 1.4), 10, 20));
  put(solid(g), prism(P, front, ...rings(-15, -11, -3, 11, 3, 1.2), 20, 27));
  put(solid(g), prism(P, front, ...rings(2, -13, 16, -4, 2.6, 1.2), 20, 34));
  const X0 = lo.B[0];
  put(solid(g), prism(P, front, circ(3.4, 20).map((q) => ({ ...q, u: q.u + X0 })), circ(2.4, 20).map((q) => ({ ...q, u: q.u + X0 })), 0, 2.5));
  const el = {};
  for (const n of ["pin", "boom", "trunk", "head", "saw", "crown"]) el[n] = mk("path", { class: n === "head" || n === "saw" ? "sil hi" : "sil" }, g);
  const sv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = "";

  function draw() {
    const key = sv.x.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const { d, E, B } = pose(clamp(sv.x, -0.05, 1.05));
    el.pin.setAttribute("d", tube(P, [[[S0[0], -4, S0[2]], 3.4], [[S0[0], 4, S0[2]], 3.4]]));
    el.boom.setAttribute("d", tube(P, [[S0, 3], [E, 2.4]]));
    el.trunk.setAttribute("d", tube(P, [[B, 3], [add(B, d, 50), 1.6]]));
    el.head.setAttribute("d", tube(P, [[add(B, d, 3), 5.5], [add(B, d, 17), 5]]));
    el.saw.setAttribute("d", tube(P, [[add(B, d, 0.4), 7], [add(B, d, 2.4), 7]], 24));
    el.crown.setAttribute("d", tube(P, [[add(B, d, 24), 2], [add(B, d, 34), 11], [add(B, d, 64), 0.4]], 20));
  }

  const Bk = register(stage, (dt) => { const m = stepS(sv, dt); draw(); return m; });
  bag.add(Bk.unregister);

  function aim(v) {
    sv.t = v ?? REST;
    read.textContent = v == null ? "rest" : "boom " + Math.round((lerp(A0, A1, v) * 180) / Math.PI) + "°";
    Bk.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => aim(q[1] < 0 || q[1] > 320 ? null : clamp((270 - q[1]) / 200, 0, 1)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sv.k = 100 * v; sv.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fellerbuncher",
  means: "A tracked feller buncher: the pointer's height raises its boom, and the felling head lifts the cut tree off its stump and tilts it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [200, 90], [200, 160], null],
  mount,
});
