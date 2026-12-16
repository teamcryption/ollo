/**
 * Dry ice blaster: a wheeled unit with a pellet hopper on top, and a hose to
 * a blast gun held out in front. The pointer is where the blast should land:
 * the gun turns on a spring to aim at it and a stream of pellets runs out
 * along its line. At rest the gun points front right, bright. The slider is
 * how quickly the gun follows.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G = [52, 18, 14], REST = [104, 30];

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
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-24, -24, 0], [120, 50, 0], [120, -10, 0], [-24, 24, 0], [0, 0, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y0, y1) => { const w = tube(P, [-10, y0, 8], [-10, y1, 8], 8); mk("path", { d: w.sil, class: "sil" }, g); mk("path", { d: w.end, class: "nf lo" }, g); };
  wheel(-23, -19);
  const [br, bi] = rings(-22, -18, 22, 18, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 6, 40));
  const foot = rrect(-10, -10, 10, 10, 3, 4), top = rrect(-16, -15, 16, 15, 4, 4), inner = rrect(-14.5, -13.5, 14.5, 13.5, 3, 4);
  const hop = solid(g);
  hop.sil.setAttribute("d", poly(hull(ringAt(P, foot, 40).concat(ringAt(P, top, 60)))));
  hop.cr.setAttribute("d", poly(ringAt(P, inner, 60)));
  hop.cr.setAttribute("class", "nf lo");
  wheel(19, 23);
  mk("path", { d: open([P(22, 6, 14), P(34, 12, 3), P(44, 18, 3), P(G[0] - 6, G[1], G[2] - 9)]), class: "nf sil" }, g);
  const pellets = Array.from({ length: 5 }, () => mk("circle", { class: "dot m", r: 1.6 }, g));
  const gun = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g), tip = mk("path", { class: "nf lo" }, g);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const T = [tx.x, ty.x, 6], d0 = T.map((x, j) => x - G[j]), n = Math.hypot(...d0), d = d0.map((x) => x / n);
    const at = (s) => G.map((x, j) => x + d[j] * s);
    const b = tube(P, at(-8), at(22), 3.4, 18);
    gun.setAttribute("d", b.sil); tip.setAttribute("d", b.end);
    grip.setAttribute("d", tube(P, at(-2), [...at(-4).slice(0, 2), G[2] - 10], 2.6, 12).sil);
    pellets.forEach((c, i) => { const p = P(...at(28 + ((n - 30) * (i + 1)) / 5)); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); });
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    gun.classList.toggle("hi", true);
    read.textContent = over ? `${Math.round(12 - Math.hypot(x - G[0], y - G[1]) / 10)} bar` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - G[0], dy = y - G[1], r = Math.hypot(dx, dy);
      const a = clamp(Math.atan2(dy, dx), -1.1, 1.3), rr = clamp(r, 40, 68);
      over = r > 110 || x < G[0] - 10 ? null : [G[0] + rr * Math.cos(a), G[1] + rr * Math.sin(a)];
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
  name: "dryiceblaster",
  means: "A wheeled dry ice blaster with a hopper: the gun on its hose turns to aim where the pointer is, and a stream of pellets runs out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 230], [184, 266], [250, 285], null],
  mount,
});
