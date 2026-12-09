/**
 * Potato harvester: a trailed harvester on two wheels, a drawbar out front,
 * an inclined elevator web rising from the ground into the body, and a side
 * discharge elevator on a ram, a drop chute at its end. The pointer's height
 * over the frame raises the side elevator, from loading low into a trailer
 * to high over a tall one. At rest it stands a little raised, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous lift (one spring on the elevator's angle); the
 * hit is the pointer's screen height, which never moves with the drawing.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [-16, 18, 30], LEN = 46, A0 = rad(4), A1 = rad(46), REST = 0.3;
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

const tip = (a) => add(PV, [0, Math.cos(a), Math.sin(a)], LEN);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const ext = [[-42, -26, 0], [70, -12, 0], [-42, 26, 0], [44, 14, 0], [-42, -20, 34], add(tip(A1), [0, 0, 1], 6), add(tip(A0), [0, 4, -12], 1), [-8, PV[1] + LEN, 0]];
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y) => put(solid(g), { sil: tube(P, [[[-24, y - 4, 11], 11], [[-24, y + 4, 11], 11]], 24), crease: tube(P, [[[-24, y + Math.sign(y) * 4.1, 11], 4.5], [[-24, y + Math.sign(y) * 4.2, 11], 4.5]], 16) });
  wheel(-22);
  put(solid(g), prism(P, front, ...rings(-42, -18, 8, 18, 5, 1.6), 10, 34));
  mk("path", { class: "sil", d: tube(P, [[[6, -15, 14], 2], [[68, -8, 9], 1.6]], 12) }, g);
  mk("path", { class: "sil", d: tube(P, [[[68, -8, 7], 2.6], [[68, -8, 11], 2.6]], 14) }, g);
  // the inclined elevator web: a slab from the ground up into the body, slats across it
  const web = [];
  for (const y of [-13, 13]) for (const [x, z] of [[8, 27], [8, 31], [44, 2], [44, 6]]) web.push(P(x, y, z));
  mk("path", { class: "sil", d: poly(hull(web)) }, g);
  let sl = "";
  for (let k = 1; k < 7; k++) { const t = k / 7, x = lerp(44, 8, t), z = lerp(6, 31, t); sl += seg(P(x, -11, z), P(x, 11, z)); }
  mk("path", { class: "lo nf", d: sl }, g);
  wheel(22);
  const el = {};
  for (const n of ["ram", "boom", "slats", "chute"]) el[n] = mk("path", { class: n === "slats" ? "lo nf" : n === "ram" ? "sil" : "sil hi" }, g);
  const sv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = "";

  function draw() {
    const key = sv.x.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const a = lerp(A0, A1, clamp(sv.x, -0.05, 1.05)), d = [0, Math.cos(a), Math.sin(a)], n = [0, -Math.sin(a), Math.cos(a)], X = [1, 0, 0];
    el.ram.setAttribute("d", tube(P, [[[-16, 17, 14], 1.6], [add(PV, d, LEN * 0.42), 1.2]], 10));
    const pts = [];
    for (const s of [-6, 6]) for (const t of [0, 4]) for (const l of [0, LEN]) pts.push(P(...add(add(add(PV, X, s), n, t), d, l)));
    el.boom.setAttribute("d", poly(hull(pts)));
    let s = "";
    for (let k = 1; k < 8; k++) { const c = add(add(PV, n, 4), d, (k / 8) * LEN); s += seg(P(...add(c, X, -4.5)), P(...add(c, X, 4.5))); }
    el.slats.setAttribute("d", s);
    const E = add(PV, d, LEN);
    el.chute.setAttribute("d", tube(P, [[add(E, n, 2), 4.2], [add(add(E, d, 3), [0, 0, 1], -9), 3]], 18));
  }

  const B = register(stage, (dt) => { const m = stepS(sv, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    sv.t = v ?? REST;
    read.textContent = v == null ? "rest" : "spout " + Math.round(v * 100) + "%";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => aim(q[1] < 0 || q[1] > 320 ? null : clamp((260 - q[1]) / 180, 0, 1)),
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
  name: "potatoharvester",
  means: "A trailed potato harvester: the pointer's height raises its side discharge elevator and drop chute, low to high.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 240], [200, 90], [200, 170], null],
  mount,
});
