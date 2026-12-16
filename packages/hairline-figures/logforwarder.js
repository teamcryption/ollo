/**
 * Log forwarder: an articulated wheeled forest machine, a front unit with
 * its engine and cab, a rear unit with a log bunk between four stakes, and a
 * loader crane on a post between them, a log in its grapple. The crane
 * swings toward the pointer's spot on the ground and lifts the log higher as
 * it comes round over the bunk. At rest it holds the log out to the side,
 * the grapple bright. The slider is how quickly the crane follows.
 *
 * The pattern: a continuous aim (one spring on the slew); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = [8, 0, 44], BL = 36, Y0 = rad(75), Y1 = rad(180), REST = rad(112);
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

function grip(y) {
  const E = add(T, [Math.cos(y), Math.sin(y), 0.16], BL), h = lerp(22, 13, clamp((y - Y0) / (Y1 - Y0), 0, 1));
  return { E, G: add(E, [0, 0, 1], -h) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [[-52, -18, 0], [52, 18, 0], [-52, 18, 0], [52, -18, 0], [0, 0, 52]];
  for (let k = 0; k <= 6; k++) { const { G } = grip(lerp(Y0, Y1, k / 6)); ext.push(add(G, [1, 0, 0], 17), add(G, [1, 0, 0], -17), [G[0], G[1] + 4, 0]); }
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (x, y) => put(solid(g), { sil: tube(P, [[[x, y - 3.5, 9], 9], [[x, y + 3.5, 9], 9]], 24), crease: tube(P, [[[x, y + 3.6, 9], 4], [[x, y + 3.7, 9], 4]], 16) });
  for (const x of [-40, -22, 36]) wheel(x, -14);
  put(solid(g), prism(P, front, ...rings(-52, -10, 6, 10, 3, 1.2), 9, 14));
  const stake = (x, y) => mk("path", { class: "sil", d: tube(P, [[[x, y, 14], 1.4], [[x, y, 32], 1.4]], 10) }, g);
  stake(-46, -10); stake(-12, -10);
  for (const [y, z] of [[-6, 17], [0, 17], [6, 17], [-3, 22.2], [3, 22.2]]) mk("path", { class: "sil", d: tube(P, [[[-50, y, z], 3], [[2, y, z], 3]], 18) }, g);
  stake(-46, 10); stake(-12, 10);
  put(solid(g), prism(P, front, ...rings(12, -11, 52, 11, 4, 1.4), 9, 17));
  put(solid(g), prism(P, front, ...rings(30, -9, 51, 9, 4, 1.4), 17, 27));
  put(solid(g), prism(P, front, ...rings(13, -10, 29, 10, 3, 1.2), 17, 40));
  put(solid(g), prism(P, front, ...rings(4, -4, 12, 4, 2, 1), 9, 16));
  for (const x of [-40, -22, 36]) wheel(x, 14);
  const el = {};
  for (const n of ["post", "boom", "link", "log", "claw"]) el[n] = mk("path", { class: n === "claw" ? "sil hi" : "sil" }, g);
  el.post.setAttribute("d", tube(P, [[[8, 0, 16], 3.4], [T, 2.8]]));
  const sv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = "";

  function draw() {
    const key = sv.x.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const { E, G } = grip(sv.x), X = [1, 0, 0];
    el.boom.setAttribute("d", tube(P, [[T, 2.6], [E, 2]]));
    el.link.setAttribute("d", tube(P, [[E, 1.1], [G, 1.1]], 10));
    el.log.setAttribute("d", tube(P, [[add(G, X, -16), 2.9], [add(G, X, 16), 2.9]], 18));
    el.claw.setAttribute("d", tube(P, [[add(add(G, X, -3), [0, 0, 1], 1), 4.6], [add(add(G, X, 3), [0, 0, 1], 1), 4.6]], 18));
  }

  const B = register(stage, (dt) => { const m = stepS(sv, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(y) {
    sv.t = y ?? REST;
    read.textContent = y == null ? "rest" : "slew " + Math.round((y * 180) / Math.PI) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), dx = x - T[0], r = Math.hypot(dx, y);
      let a = Math.atan2(y, dx);
      if (a < 0) a = a < -Math.PI / 2 ? Y1 : Y0;
      aim(r > 95 ? null : clamp(a, Y0, Y1));
    },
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
  name: "logforwarder",
  means: "An articulated log forwarder: its loader crane swings toward the pointer and lifts the log in its grapple over the bunk.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 240], [110, 150], [200, 250], null],
  mount,
});
