/**
 * Sweet potato roaster: a street barrel oven on three short legs, banded,
 * with a fire door low on its front, a carrying loop each side and a round
 * lid hinged at the back. Inside, on a grate, two sweet potatoes. The pointer
 * held over the oven lifts the lid: the higher it is, the wider the lid
 * swings open on a spring. At rest the lid sits ajar, bright.
 * The slider is how far the lid may open.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen height against the oven's fixed rest outline.
 */
const { Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, rad, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const R = 22, Z0 = 6, H = 46, MIN = 14, REST = 20;
const VW = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R - 2, 0, H + 2 * R], [R, -R, H], [-R, R, H]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (r, cx, cy, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  const onWall = (deg, z, r = R) => P(r * Math.cos(rad(deg)), r * Math.sin(rad(deg)), z);

  // three legs, then the barrel with its bands, fire door and loops
  [135, 255, 15].forEach((a) => put(solid(g), prism(P, front, at(2.4, 17 * Math.cos(rad(a)), 17 * Math.sin(rad(a))), at(1.5, 17 * Math.cos(rad(a)), 17 * Math.sin(rad(a))), 0, Z0 + 1)));
  const barrel = solid(g);
  put(barrel, prism(P, front, at(R, 0, 0, 56), at(R - 1.6, 0, 0, 56), Z0, H));
  const band = (z) => open(ringAt(P, run(at(R, 0, 0, 56), front), z));
  const door = fillet([[-7, Z0 + 4], [7, Z0 + 4], [7, Z0 + 15], [-7, Z0 + 15]], [2.5, 2.5, 2.5, 2.5], 4).map(([s, z]) => onWall(45 + (s / R) * (180 / Math.PI), z));
  const loop = (deg) => open([[R, -4], [R + 4, -3], [R + 4, 3], [R, 4]].map(([r, t]) => { const a = rad(deg); return P(r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a), H - 9); }));
  mk("path", { class: "nf lo", d: band(Z0 + 22) + band(H - 5) + poly(door) }, barrel.g);
  mk("path", { class: "nf", d: loop(-45) + loop(135) }, g);
  mk("circle", { class: "dot off", r: 1.3, cx: onWall(45, Z0 + 9.5, R)[0] + 9, cy: onWall(45, Z0 + 9.5, R)[1] }, barrel.g);

  // the grate just under the rim, and two sweet potatoes on it
  const gz = H - 1;
  mk("path", { class: "nf lo", d: [-12, -6, 0, 6, 12].map((v) => { const w = Math.sqrt(17.5 * 17.5 - v * v); return open([P(-w, v, gz), P(w, v, gz)]); }).join("") }, g);
  function potato(c, d, len) {
    const dn = Math.hypot(d[0], d[1]), u = [d[0] / dn, d[1] / dn], prof = [[-0.5, 0.8], [-0.36, 2.6], [-0.1, 3.4], [0.2, 3.1], [0.42, 2], [0.5, 0.7]];
    const pts = prof.flatMap(([s, r]) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(c[0] + u[0] * s * len - u[1] * r * Math.cos(t), c[1] + u[1] * s * len + u[0] * r * Math.cos(t), gz + 3 + r * Math.sin(t)); }));
    put(solid(g), { sil: poly(hull(pts)), crease: open([P(c[0] - u[0] * len * 0.3, c[1] - u[1] * len * 0.3, gz + 5.6), P(c[0] + u[0] * len * 0.25, c[1] + u[1] * len * 0.25, gz + 5.4)]) });
  }
  potato([-3, -7], [1, 0.25], 17);
  potato([5, 5], [0.7, -0.7], 15);

  // the lid, hinged on the far edge (x = -R), and its knob
  const lidG = mk("g", {}, g), lid = solid(lidG), knob = solid(lidG);
  lid.sil.classList.add("hi");
  function tube(s, a, d, r, len) {
    const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
    const ul = Math.hypot(...u); u = u.map((q) => q / ul);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, rr) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2, q = (j) => a[j] + d[j] * off + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(q(0), q(1), q(2)); });
    const top = d[0] * VW[0] + d[1] * VW[1] + d[2] * VW[2] > 0;
    put(s, { sil: poly(hull(ring(0, r).concat(ring(len, r)))), crease: poly(ring(top ? len : 0, r - 1.2)) });
    return top;
  }
  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const a = Math.round(ang.x * 20) / 20;
    if (a === last) return;
    last = a;
    const ar = rad(a), n = [-Math.sin(ar), 0, Math.cos(ar)], c = [-R + (R + 0.5) * Math.cos(ar), 0, H + (R + 0.5) * Math.sin(ar)];
    const top = tube(lid, c, n, R + 0.5, 2);
    tube(knob, c.map((q, j) => q + n[j] * 2), n, 2.6, 3.6);
    if (top) lidG.appendChild(knob.g); else lidG.insertBefore(knob.g, lid.g);
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = P(R, R, 0)[1], yt = P(0, 0, H + 34)[1], xl = P(-R, R, 0)[0] - 20, xr = P(R, -R, 0)[0] + 20;
  function aim(p) {
    let t = null;
    if (p && p[0] > xl && p[0] < xr && p[1] < yb + 10 && p[1] > yt - 40) t = lerp(MIN, maxA, clamp((yb - p[1]) / (yb - yt), 0, 1));
    ang.t = t ?? REST;
    read.textContent = t === null ? "rest" : Math.round(t) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "sweetpotatoroaster",
  means: "A barrel sweet potato roaster: the higher the pointer over it, the wider the lid swings open on the potatoes.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 85],
  tour: [[200, 235], [200, 160], [200, 85], null],
  mount,
});
