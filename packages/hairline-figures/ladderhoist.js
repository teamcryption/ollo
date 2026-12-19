/**
 * Ladder hoist: a roofer's inclined hoist, a long ladder leaning back with a
 * winch at its foot, a pulley at its head and a cable between them, and a
 * level carriage riding the rails on rollers. The pointer slides along the
 * ladder: the carriage climbs or drops to the rung nearest it, on a spring.
 * At rest the carriage waits a third of the way up, bright. The slider is
 * how quickly the winch follows.
 *
 * The pattern: a continuous value (terrain's spring); the hit is the
 * pointer's place along the ladder's rest line, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = [38, 0, 0], T0 = [-36, 0, 104], W = 14, REST = 0.3, LEN_M = 8;
const at = (s) => B0.map((b, j) => b + (T0[j] - b) * s);
const faceX = (z) => B0[0] + ((T0[0] - B0[0]) * z) / T0[2];

function tube(P, a, b, r, n = 16) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), b: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const hi = at(0.92);
  fit(C, [[B0[0] + 4, W + 4, 0], [24, -40, 0], [T0[0] - 4, -W, T0[2] + 6], [T0[0], W, T0[2] + 6], [faceX(hi[2]) + 28, 16, hi[2] + 14], [faceX(10) + 28, 16, 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const pipe = (a, b, r, cls = "sil") => { const t = tube(P, a, b, r); mk("path", { d: t.sil, class: cls }, g); return t; };
  const off = (p, y) => [p[0], y, p[2]];

  // the winch on the far side of the foot: a frame and its cable drum
  box(g, 24, -40, 44, -22, 0, 10, 3, 1.2);
  const drum = pipe([34, -37, 17], [34, -25, 17], 6);
  mk("path", { d: drum.b, class: "nf lo" }, g);
  pipe([34, -31, 10], [34, -31, 12], 3);
  // far rail, rungs from the top down, the head pulley, cable, near rail
  pipe(off(B0, -W), off(T0, -W), 2.4);
  for (let s = 0.95; s > 0.03; s -= 0.1) pipe(off(at(s), -W), off(at(s), W), 1.3);
  const pul = pipe([T0[0] + 2, -4, T0[2] + 3], [T0[0] + 2, 4, T0[2] + 3], 5);
  mk("path", { d: pul.b, class: "nf lo" }, g);
  mk("path", { d: seg(P(34, -25, 23), P(T0[0] + 4, -1, T0[2] + 8)), class: "nf lo" }, g);
  pipe(off(B0, W), off(T0, W), 2.4);

  // the carriage: two rollers on the rails, a level deck and its fence
  const car = mk("g", {}, g);
  const rolls = [mk("path", { class: "sil" }, car), mk("path", { class: "sil" }, car)];
  const cable = mk("path", { class: "nf lo" }, car);
  const deck = solid(car), lip = solid(car);
  deck.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw(s) {
    const v = Math.round(s * 400) / 400;
    if (v === last) return;
    last = v;
    const L = at(v), d = [T0[0] - B0[0], 0, T0[2]].map((x) => x / Math.hypot(T0[0] - B0[0], T0[2]));
    [-W, W].forEach((y, i) => rolls[i].setAttribute("d", tube(P, [L[0] - 7 * d[0] + 2, y, L[2] - 7 * d[2] + 1], [L[0] + 7 * d[0] + 2, y, L[2] + 7 * d[2] + 1], 3.6).sil));
    cable.setAttribute("d", seg(P(L[0] + 2, 0, L[2] + 4), P(T0[0] + 4, 0, T0[2] + 6)));
    const z = L[2] + 6, x0 = faceX(z) + 3;
    put(deck, prism(P, front, ...rings(x0, -18, x0 + 26, 18, 3, 1.2), z, z + 3));
    put(lip, prism(P, front, ...rings(x0 + 22, -18, x0 + 26, 18, 1.5, 0.8), z + 3, z + 12));
  }

  const Bk = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(Bk.unregister);
  const a = P(...B0), b = P(...T0), ab = [b[0] - a[0], b[1] - a[1]], ab2 = ab[0] ** 2 + ab[1] ** 2;
  function aim(t) {
    sp.t = over ? t : REST;
    read.textContent = over ? `${(sp.t * LEN_M).toFixed(1)} m` : "rest";
    Bk.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = ((sx - a[0]) * ab[0] + (sy - a[1]) * ab[1]) / ab2;
      const px = a[0] + ab[0] * t, py = a[1] + ab[1] * t;
      over = t > -0.1 && t < 1.1 && Math.hypot(sx - px, sy - py) < 70;
      aim(clamp(Math.round(t * 10) / 10, 0.08, 0.9));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ladderhoist",
  means: "A roofer's ladder hoist: the carriage rides the rails up or down to the rung nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[226, 240], [170, 122], [150, 80], null],
  mount,
});
