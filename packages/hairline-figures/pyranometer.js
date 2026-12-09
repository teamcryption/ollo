/**
 * Pyranometer: a round base on three levelling feet with a bubble level, a
 * short pillar, and on it the sensor head: a white sun shield and a double
 * glass dome over the thermopile. The pointer is where the sun is: the head
 * tilts on a spring until its dome faces it, further the further out it is,
 * up to a clamp, and the read-out gives the irradiance. At rest the head leans
 * a little toward the far left, its dome bright. The slider is the tilt's reach.
 *
 * The pattern: a continuous aim (spring on two components), hit on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 30, PZ = 18, SH = 20, BODY = 7, DOME = 12, MAX = 0.6, REST = [-0.28, -0.12];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, PZ + BODY + DOME + 10], [-26, 0, PZ + 30], [26, 0, PZ + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5, x = (RB - 5) * Math.cos(a), y = (RB - 5) * Math.sin(a);
    put(solid(g), prism(P, front, disc(x, y, 3.2, 16), disc(x, y, 2.2, 16), 0, 4));
  }
  put(solid(g), prism(P, front, disc(0, 0, RB, 64), disc(0, 0, RB - 2, 64), 4, 8));
  mk("path", { d: poly(disc(14, 14, 3.5, 20).map((q) => P(q.u, q.v, 8))), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 7, 24), disc(0, 0, 5.5, 24), 8, PZ));
  const body = mk("path", { class: "sil" }, g), top = mk("path", { class: "nf lo" }, g);
  const dome = mk("path", { class: "sil hi" }, g), inner = mk("path", { class: "nf lo" }, g);

  const tx = spring(REST[0]), ty = spring(REST[1]);
  let last = "", over = null;
  function draw() {
    const key = tx.x.toFixed(4) + "," + ty.x.toFixed(4);
    if (key === last) return;
    last = key;
    const n = Math.hypot(tx.x, ty.x, 1), d = [tx.x / n, ty.x / n, 1 / n];
    let u = [d[2], 0, -d[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const ring = (off, r, m = 40) => Array.from({ length: m }, (_, i) => {
      const t = (i / m) * Math.PI * 2, q = (j) => [0, 0, PZ][j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    const half = (r) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) { const f = (i / 6) * (Math.PI / 2); pts.push(...ring(BODY + r * Math.sin(f), r * Math.cos(f), 32)); }
      return poly(hull(pts));
    };
    body.setAttribute("d", poly(hull(ring(0, SH).concat(ring(BODY, SH)))));
    top.setAttribute("d", poly(ring(BODY, SH - 2)));
    dome.setAttribute("d", half(DOME));
    inner.setAttribute("d", half(DOME - 4));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    const w = Math.round(1000 / Math.hypot(1, Math.hypot(x, y) * 1.4));
    read.textContent = over ? w + " W/m²" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 150) over = null;
      else { const k = (clamp(r / 90, 0, 1) * MAX * reach) / (r || 1); over = [x * k, y * k]; }
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pyranometer",
  means: "A pyranometer: its glass dome tilts on its head to face the pointer, as to the sun, and the read-out gives the irradiance.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[130, 190], [280, 200], [200, 290], null],
  mount,
});
