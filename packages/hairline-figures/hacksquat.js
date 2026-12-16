/**
 * Hack squat: a machine on a floor frame, two rails rising at 45° from the
 * footplate to a rear post, and a sled riding them, a back pad with two
 * shoulder pads standing off its top. The pointer slides along the rails:
 * the sled follows it up or down on a spring. At rest it sits a third of the
 * way up, bright. The slider is how quickly the sled follows.
 *
 * The pattern: a continuous value along one line (terrain's spring); the hit
 * is the pointer's place along the rails' fixed screen line.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = [-Math.SQRT1_2, 0, Math.SQRT1_2], N = [Math.SQRT1_2, 0, Math.SQRT1_2], Y = [0, 1, 0], A0 = [30, 0, 6];
const LEN = 80, SMIN = 16, SMAX = 58, REST = 28;
const add = (...vs) => [0, 1, 2].map((j) => vs.reduce((s, v) => s + v[j], 0));
const mul = (v, k) => v.map((x) => x * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A bar from a to b with a rounded rectangular section, u across it (unit), half sizes hu, hv. */
function bar(P, a, b, u, hu, hv, r) {
  const d = add(b, mul(a, -1)), n = Math.hypot(...d), e = mul(d, 1 / n), v = cross(e, u);
  const sec = rrect(-hu, -hv, hu, hv, r, 3);
  const ring = (c) => sec.map((q) => P(...add(c, mul(u, q.u), mul(v, q.v))));
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-34, -18, 0], [58, 18, 0], [58, -18, 0], [-34, 18, 0], [-28, -12, 66], [-28, 12, 66], [-6, 12, 72]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the floor frame, the rear posts, the rails, the footplate
  const [br, bi] = rings(-34, -16, 58, 16, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  for (const y of [-9, 9]) mk("path", { d: bar(P, [-28, y, 3], [-28, y, 64], D, 2, 2, 1) }, g);
  for (const y of [-9, 9]) mk("path", { d: bar(P, add(A0, [0, y, 0]), add(A0, [0, y, 0], mul(D, LEN)), Y, 1.6, 1.6, 0.8) }, g);
  const [fr, fi] = rings(34, -15, 56, 15, 3, 1.2);
  const foot = solid(g);
  put(foot, prism(P, front, fr, fi, 3, 7));
  let tread = "";
  for (let x = 39; x <= 52; x += 4) tread += poly([P(x, -12, 7), P(x + 1, -12, 7), P(x + 1, 12, 7), P(x, 12, 7)]);
  mk("path", { class: "nf lo", d: tread }, foot.g);

  // the sled: a back pad and two shoulder pads
  const sled = mk("g", {}, g);
  const pad = mk("path", { class: "sil hi" }, sled), padLine = mk("path", { class: "nf lo" }, sled);
  const prongs = [mk("path", {}, sled), mk("path", {}, sled)];
  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const c = add(A0, mul(D, v), mul(N, 4.5));
    pad.setAttribute("d", bar(P, add(c, mul(D, -12)), add(c, mul(D, 12)), Y, 13, 2.6, 2));
    padLine.setAttribute("d", poly([add(c, mul(D, -10), mul(N, 2.7), [0, -11, 0]), add(c, mul(D, 10), mul(N, 2.7), [0, -11, 0]), add(c, mul(D, 10), mul(N, 2.7), [0, 11, 0]), add(c, mul(D, -10), mul(N, 2.7), [0, 11, 0])].map((p) => P(...p))));
    [-7.5, 7.5].forEach((y, k) => {
      const base = add(c, mul(D, 9), mul(N, 2.6), [0, y, 0]);
      prongs[k].setAttribute("d", bar(P, base, add(base, mul(N, 10)), Y, 3.2, 3, 1.6));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  const lineAt = (v) => P(...add(A0, mul(D, v), mul(N, 4.5)));
  function move([sx, sy]) {
    const a = lineAt(SMIN), b = lineAt(SMAX), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = ((sx - a[0]) * dx + (sy - a[1]) * dy) / L2, off = Math.abs((sx - a[0]) * dy - (sy - a[1]) * dx) / Math.sqrt(L2);
    if (off > 70 || t < -0.3 || t > 1.3) { leave(); return; }
    const tc = clamp(t, 0, 1);
    s.t = SMIN + tc * (SMAX - SMIN);
    read.textContent = Math.round(tc * 70) + " cm";
    B.wake();
  }
  function leave() { s.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  draw(REST);
  read.textContent = "rest";
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hacksquat",
  means: "A hack squat machine: the shoulder sled slides up or down its 45° rails to follow the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 215], [205, 165], [174, 120], null],
  mount,
});
