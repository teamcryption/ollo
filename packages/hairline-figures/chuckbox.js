/**
 * Chuck box: a camp kitchen box on four legs, its front panel hinged at the
 * bottom edge, shelves and a divider inside, two chains holding the panel
 * level when it is down. The pointer is how far to open it: the panel folds
 * down toward a low pointer until it is a flat counter. At rest it stands
 * part open, its edge bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle on a spring; the hit is the pointer's
 * screen height against the fixed box, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const X = 22, Y = 13, Z0 = 22, Z1 = 58, PH = 36, REST = 28, V = [0.612, 0.612, 0.5];

function slab(P, o, u, v, n, s0, t0, s1, t1, r, th, b) {
  const at = (q, w) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j] + w * n[j]));
  const ring = rrect(s0, t0, s1, t1, r), inn = rrect(s0 + b, t0 + b, s1 - b, t1 - b, Math.max(r - b, 0.2));
  const face = n[0] * V[0] + n[1] * V[1] + n[2] * V[2] > 0 ? th : 0;
  return { sil: poly(hull(ring.map((q) => at(q, 0)).concat(ring.map((q) => at(q, th))))), crease: poly(inn.map((q) => at(q, face))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [-X, -Y, Z1], [X, -Y, Z1], [X, Y + PH + 3, Z0], [-X, Y + PH + 3, Z0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  for (const [x, y] of [[-X + 3, -Y + 3], [X - 3, -Y + 3], [-X + 3, Y - 3], [X - 3, Y - 3]]) box(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0.8, 0.4, 0, Z0 + 1);
  box(-X, -Y, X, Y, 3, 1.2, Z0, Z1);
  // the open front: its rim, a shelf, a divider, a few tins
  const f = (x, z) => P(x, Y + 0.05, z);
  mk("path", { class: "nf lo", d: poly(rrect(-X + 3, Z0 + 3, X - 3, Z1 - 3, 1.5).map((q) => f(q.u, q.v))) }, g);
  mk("path", { class: "nf lo", d: seg(f(-X + 3, 41), f(X - 3, 41)) + seg(f(4, Z0 + 3), f(4, 41)) }, g);
  for (const [x, z] of [[-14, 45], [-8, 45], [12, 30], [-10, 30]]) place(mk("ellipse", { class: "dot off", rx: 1.5, ry: 1.5 }, g), f(x, z));
  const panel = solid(g), chains = mk("path", { class: "nf lo" }, g);
  panel.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(sp.x - last) < 0.01) return;
    last = sp.x;
    const a = rad(sp.x), v = [0, Math.sin(a), Math.cos(a)], n = [0, Math.cos(a), -Math.sin(a)];
    put(panel, slab(P, [0, Y, Z0], [1, 0, 0], v, n, -X, 0, X, PH, 2.5, 2, 1));
    const far = (x) => P(x, Y + 30 * v[1], Z0 + 30 * v[2]);
    chains.setAttribute("d", sp.x > 25 ? seg(P(-X + 1, Y, Z1 - 8), far(-X + 1)) + seg(P(X - 1, Y, Z1 - 8), far(X - 1)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(0, Y, Z1)[1], low = P(0, Y + PH, Z0)[1];
  bag.add(pointer(stage, {
    move: (p) => {
      const over = Math.abs(p[0] - 200) < 180 && p[1] > 10 && p[1] < 310;
      sp.t = over ? clamp((p[1] - top) / (low - top), 0, 1) * 90 : REST;
      read.textContent = over ? Math.round(sp.t) + "°" : "rest";
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chuckbox",
  means: "A camp chuck box on its legs: the front panel folds down toward a low pointer until it is a flat counter on its chains.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 90], [190, 200], [230, 260], null],
  mount,
});
