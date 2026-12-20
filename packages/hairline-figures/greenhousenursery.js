/**
 * Greenhouse nursery: a long hoop house cut open along its near side. Three
 * benches of seedlings run its length and an irrigation boom hangs from the
 * ridge rail. The pointer says where along the house the boom stands; it
 * travels there, and the seedlings it waters stand up, less the farther they
 * are. At rest it waits past the middle. The slider is how wide it waters.
 *
 * The pattern: a continuous place (terrain's spring) on one axis; the hit is
 * on the bench-top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 132, W = 64, POST = 9, ARC = 33, TOP = 13, REST = 84;
const BENCH = [[4, 18], [25, 39], [46, 60]], COLS = 9, RIBS = 6;
const hoop = (x, t) => [x, W / 2 - (W / 2) * Math.cos(t), POST + ARC * Math.sin(t)];
const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.06);
  fit(C, [[-5, -5, -4], [L + 5, -5, -4], [-5, W + 5, -4], [L + 5, W + 5, -4], hoop(0, 1.2), hoop(0, 1.6)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, pts, par = g) => mk("path", { class: "nf " + cls, d: open(pts.map((p) => P(...p))) }, par);
  const arch = (x, a, b) => [...(a ? [] : [[x, 0, 0]]), ...span(a, b, 24, (t) => hoop(x, t)), ...(b < 3 ? [] : [[x, W, 0]])];

  const [sr, si] = rings(-5, -5, L + 5, W + 5, 7, 1.6);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  // the far half keeps its film; the far end wall has a double door and a fan
  const far = [0, L].flatMap((x) => arch(x, 0, Math.PI / 2)).map((p) => P(...p));
  mk("path", { class: "fo", d: poly(hull(far)) }, g);
  mk("path", { class: "sil", d: poly(arch(0, 0, Math.PI).map((p) => P(...p))) }, g);
  const wall = (pts, cls) => mk("path", { class: cls, d: poly(pts.map(([y, z]) => P(0, y, z))) }, g);
  wall([[21, 0], [21, 23], [22, 24], [42, 24], [43, 23], [43, 0]], "nf");
  mk("path", { class: "nf lo", d: seg(P(0, 32, 0), P(0, 32, 24)) }, g);
  wall(span(0, 6.283, 24, (a) => [32 + 4.5 * Math.cos(a), 33 + 4.5 * Math.sin(a)]), "nf lo");
  for (let i = 1; i < RIBS; i++) line("lo", arch((L * i) / RIBS, 0, Math.PI / 2));
  line("lo", [[0, 0, POST], [L, 0, POST]]);
  // the film's own horizon: the line along the house that stands highest on screen
  const [ox, oy] = P(0, 0, 0), [lx, ly] = P(L, 0, 0);
  let tb = 0, best = -Infinity;
  span(0, Math.PI, 60, (t) => { const q = P(...hoop(0, t)), v = (lx - ox) * (oy - q[1]) + (ly - oy) * (q[0] - ox); if (v > best) { best = v; tb = t; } });
  line("sil", [hoop(0, tb), hoop(L, tb)]);

  const plants = [];
  BENCH.forEach(([y0, y1], b) => {
    const legs = [];
    for (const x of [10, L / 2, L - 10]) for (const y of [y0 + 2, y1 - 2]) legs.push(seg(P(x, y, 0), P(x, y, TOP - 3)));
    mk("path", { class: "nf", d: legs.join("") }, g);
    const [r, i] = rings(5, y0, L - 5, y1, 2, 1);
    put(solid(g), prism(P, front, r, i, TOP - 3, TOP));
    for (let c = 0; c < COLS; c++) {
      const x = 13 + c * 13.2;
      plants.push({ x, p: P(x, (y0 + y1) / 2, TOP), k: 0.9 + 0.2 * ((b * 2 + c * 3) % 4) / 3, el: mk("path", {}, g), last: NaN });
    }
  });
  const spray = mk("path", { class: "dash nf" }, g), hang = mk("path", { class: "nf" }, g), boom = solid(g);
  boom.sil.classList.add("hi");
  // the near half is cut back to its ribs
  for (let i = 1; i < RIBS; i++) line("lo", arch((L * i) / RIBS, Math.PI / 2, Math.PI));
  line("sil", arch(L, 0, Math.PI));
  line("lo", [hoop(0, Math.PI / 2), hoop(L, Math.PI / 2)]);

  const at = spring(REST);
  let last = NaN, lw = NaN;
  function draw() {
    if (at.x === last && wide === lw) return;
    last = at.x; lw = wide;
    const x = at.x;
    for (const q of plants) {
      const d = (q.x - x) / wide, u = (7 + 14 * Math.exp(-d * d)) * q.k * 1.7;
      if (Math.abs(u - q.last) < 0.02) continue;
      q.last = u;
      const [a, b] = q.p, f = (s, h) => `${(a + s * u).toFixed(2)} ${(b - h * u).toFixed(2)}`;
      const leaf = (s) => `M${f(0, 0)}Q${f(s * 0.62, 0.12)} ${f(s * 0.58, 0.92)}Q${f(s * 0.06, 0.72)} ${f(0, 0)}Z`;
      q.el.setAttribute("d", leaf(-1) + leaf(1));
    }
    const [r, i] = rings(x - 1.6, 5, x + 1.6, W - 5, 1.6, 0.7);
    put(boom, prism(P, front, r, i, 33, 36));
    hang.setAttribute("d", seg(P(x, W / 2 - 4, 35), P(x, W / 2 - 1, POST + ARC)) + seg(P(x, W / 2 + 4, 35), P(x, W / 2 + 1, POST + ARC)));
    spray.setAttribute("d", BENCH.flatMap(([a, b]) => [a + 1, b - 1].map((y) => seg(P(x, (a + b) / 2, 33), P(x, y, TOP)))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(at, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(x) {
    at.t = x === null ? REST : clamp(x, 12, L - 12);
    read.textContent = x === null ? "rest" : (at.t / 4).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], TOP); aim(x < -25 || x > L + 25 || y < -45 || y > W + 25 ? null : x); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null); draw();
  return { set: (v) => { wide = v; draw(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "greenhousenursery",
  means: "A hoop house of seedling benches: the irrigation boom travels to the pointer, and the seedlings under it stand up.",
  rules: [1, 3, 5, 6],
  range: [14, 26, 40],
  tour: [[69, 139], [156, 142], [331, 188], null],
  mount,
});
