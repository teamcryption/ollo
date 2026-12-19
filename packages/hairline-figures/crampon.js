/**
 * Crampon: a steel crampon standing on its points on a slab of ice, a heel
 * plate and a toe plate joined by a flat bar, four points under each plate
 * and two front points reaching out from the toe. The pointer is the slope
 * coming up to meet the boot: the nearer it comes, the further the front
 * points hinge down, until their tips bite the ice. At rest they reach out
 * nearly level, bright. The slider is the reach: how far off it is felt.
 *
 * The pattern: a continuous answer on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 11, FL = 24, A0 = 6, A1 = 26, AREST = 12, TOE = [44, 0];
const PTS = [[-56, -11], [-56, 11], [-34, -12], [-34, 12], [6, -14], [6, 14], [34, -14], [34, 14]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(P, c, d, r, n = 16) {
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = [1, 0, 0]; u = nrm(u); const v = cross(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r; return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]); });
}
const spike = (P, a, b, r) => poly(hull(ring3(P, a, nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), r).concat([P(...b)])));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 100 * value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-70, -26, -6], [74, 26, -6], [74, -26, 0], [-70, 26, 0], [-60, 0, Z + 3], [TOE[0] + FL, 0, Z]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ir, ii] = rings(-70, -26, 74, 26, 12, 2);
  put(solid(g), prism(P, front, ir, ii, -6, 0));
  // the points under the plates, far to near, then the plates over them
  [...PTS].sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y]) => mk("path", { class: "sil", d: spike(P, [x, y, Z], [x + 1, y * 1.15, 0.3], 2.2) }, g));
  const plate = (x0, y0, x1, y1, r) => { const [a, b] = rings(x0, y0, x1, y1, r, 1.2); put(solid(g), prism(P, front, a, b, Z, Z + 2.4)); };
  plate(-36, -4, 10, 4, 3);
  plate(-64, -15, -28, 15, 10);
  plate(-2, -17, TOE[0], 17, 10);
  const bites = mk("path", { class: "dash nf" }, g);
  const fronts = [-6, 6].map((y) => ({ y, el: mk("path", { class: "sil hi" }, g) }));
  const a = spring(AREST);
  let last = NaN, tgt = null;

  function draw() {
    if (a.x === last) return;
    last = a.x;
    const t = rad(a.x), d = [Math.cos(t), 0, -Math.sin(t)];
    let bd = "";
    for (const f of fronts) {
      const s = [TOE[0] - 4, f.y, Z + 1.2], e = [s[0] + d[0] * FL, f.y, s[2] + d[2] * FL];
      f.el.setAttribute("d", spike(P, s, e, 2.4));
      bd += poly(ring3(P, [e[0], f.y, 0.2], [0, 0, 1], 2.4 * clamp((a.x - A0) / (A1 - A0), 0.25, 1), 14));
    }
    bites.setAttribute("d", bd);
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let t = 0;
    if (tgt) t = clamp(1 - (Math.hypot(tgt[0] - TOE[0] - 14, tgt[1]) - 12) / reach, 0, 1);
    a.t = tgt ? lerp(A0, A1, t) : AREST;
    read.textContent = tgt ? Math.round(a.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { tgt = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { reach = 100 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "crampon",
  means: "A crampon on its points on the ice: as the pointer nears, the two front points hinge down until they bite.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[250, 196], [288, 208], [300, 236], null],
  mount,
});
