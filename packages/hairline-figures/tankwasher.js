/**
 * Tank washing head: a round head on a pipe hung through a roof flange, over
 * the tank floor, with two jet nozzles opposite each other. The pointer is
 * where the jet should strike: the head turns on a spring until one nozzle
 * aims at it, its jet a dashed line to the floor. At rest the head is
 * turned part way, aiming back left. The slider is how quickly it turns.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the floor plane.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 50, H = [0, 0, 56], TOP = 96, REST = [-28, 18], RH = 11;

function tube(P, a, b, r, n = 22) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), end: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RF, -RF, -5], [RF, RF, -5], [RF, -RF, -5], [-RF, RF, -5], [0, 0, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RF, 72), circ(RF - 2, 72), -5, 0));
  const spot = mk("path", { class: "nf lo" }, g);
  const jets = mk("path", { class: "nf dash" }, g);
  const ga = mk("g", {}, g), gb = mk("g", {}, g);
  const nA = mk("path", { class: "sil" }, ga), eA = mk("path", { class: "nf lo" }, ga);
  const nB = mk("path", { class: "sil" }, gb), eB = mk("path", { class: "nf lo" }, gb);
  const core = mk("g", {}, g);
  mk("path", { d: tube(P, [0, 0, H[2]], [0, 0, TOP], 4).sil, class: "sil" }, core);
  put(solid(core), prism(P, front, circ(13, 40), circ(11, 40), TOP, TOP + 3));
  const pts = [];
  for (let i = -6; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...circ(RH * Math.cos(t), 28).map((q) => P(q.u, q.v, H[2] + RH * Math.sin(t)))); }
  mk("path", { d: poly(hull(pts)), class: "sil" }, core);
  mk("path", { d: poly(circ(RH, 40).map((q) => P(q.u, q.v, H[2]))), class: "nf lo" }, core);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const T = [tx.x, ty.x, 0], d0 = [0, 1, 2].map((j) => T[j] - H[j]), n = Math.hypot(...d0), d = d0.map((x) => x / n);
    const e = [-d[0], -d[1], d[2]];
    const at = (v, s) => [0, 1, 2].map((j) => H[j] + v[j] * s);
    const a = tube(P, at(d, RH - 2), at(d, RH + 12), 3.6, 18), b = tube(P, at(e, RH - 2), at(e, RH + 12), 3.6, 18);
    nA.setAttribute("d", a.sil); eA.setAttribute("d", a.end);
    nB.setAttribute("d", b.sil); eB.setAttribute("d", b.end);
    const T2 = at(e, n);
    jets.setAttribute("d", seg(P(...at(d, RH + 13)), P(...T)) + " " + seg(P(...at(e, RH + 13)), P(T2[0], T2[1], Math.max(0, T2[2]))));
    spot.setAttribute("d", poly(circ(6, 24).map((q) => P(T[0] + q.u, T[1] + q.v, 0.2))));
    // the nozzle facing the viewer goes in front of the head, the other behind
    const [back, near] = d[0] + d[1] > 0 ? [gb, ga] : [ga, gb];
    g.insertBefore(back, core); core.after(near);
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    nA.classList.toggle("hi", true);
    read.textContent = over ? `${(Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), k = Math.min(1, (RF - 8) / r), m = Math.max(1, 16 / (r || 1));
      over = r > RF + 30 ? null : [x * k * m, y * k * m];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tankwasher",
  means: "A tank washing head on a pipe: the head turns until a nozzle aims where the pointer is, and its jet strikes the floor there.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 200], [214, 259], [270, 210], null],
  mount,
});
