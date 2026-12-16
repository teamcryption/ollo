/**
 * Vibrating screen: a long screening box with a mesh deck, an exciter drum
 * across its top, riding on four coil springs on a base frame. The pointer is
 * where the ore should run: the deck tilts down toward it on a spring, the
 * springs stretching and squeezing under the ends. At rest it slopes gently
 * to its discharge end, bright. The slider is the steepest tilt.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CAM = [0.612, 0.612, 0.5], L = 56, Wd = 22, H = 15, Z0 = 32, REST = 9, SX = 46, SY = 17;
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-62, -28, 0], [62, 28, 0], [62, -28, 0], [-62, 28, 0], [-58, -24, Z0 + 32], [58, 24, Z0 + 24], [-58, 26, Z0 + 32], [58, -26, Z0 + 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-60, -26, 60, 26, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const farS = mk("path", { class: "nf" }, g);
  const box = solid(g), mesh = mk("path", { class: "nf lo" }, box.g), drum = solid(g);
  const nearS = mk("path", { class: "nf" }, g);
  box.sil.classList.add("hi");

  const th = spring(REST);
  let last = NaN;
  function coil(top, x, y) {
    const pts = [P(x, y, 8)], n = 7;
    for (let k = 1; k < n; k++) { const z = 8 + ((top - 8) * k) / n, s = k % 2 ? 3.4 : -3.4; pts.push(P(x + s * 0.707, y - s * 0.707, z)); }
    pts.push(P(x, y, top));
    return open(pts);
  }
  function draw() {
    const t = Math.round(th.x * 20) / 20;
    if (t === last) return;
    last = t;
    const a = (t * Math.PI) / 180, U = [Math.cos(a), 0, -Math.sin(a)], W = [Math.sin(a), 0, Math.cos(a)], V = [0, 1, 0], o = [0, 0, Z0];
    const at = (u, v, w) => add(add(add(o, U, u), V, v), W, w);
    const ring = rrect(-L, -Wd, L, Wd, 4, 4), inn = rrect(-L + 2.2, -Wd + 2.2, L - 2.2, Wd - 2.2, 2, 4);
    box.sil.setAttribute("d", poly(hull(ring.map((q) => P(...at(q.u, q.v, 0))).concat(ring.map((q) => P(...at(q.u, q.v, H)))))));
    box.cr.setAttribute("d", poly(inn.map((q) => P(...at(q.u, q.v, H)))));
    // the mesh on the deck: cross wires and two long wires
    let m = "";
    for (let u = -L + 10; u < L - 4; u += 9) m += open([P(...at(u, -Wd + 2.2, H)), P(...at(u, Wd - 2.2, H))]);
    for (const v of [-7, 7]) m += open([P(...at(-L + 2.2, v, H)), P(...at(L - 2.2, v, H))]);
    mesh.setAttribute("d", m);
    // the exciter drum across the top, on its axis along y
    const c = at(-14, 0, H + 6.5), pts = [], end = [];
    for (let k = 0; k < 28; k++) {
      const q = (k / 28) * Math.PI * 2, d = add(add([0, 0, 0], U, 6.5 * Math.cos(q)), W, 6.5 * Math.sin(q));
      pts.push(P(...add(add(c, d, 1), V, -Wd - 3)), P(...add(add(c, d, 1), V, Wd + 3)));
      end.push(P(...add(add(c, d, 1), V, Wd + 3)));
    }
    put(drum, { sil: poly(hull(pts)), crease: poly(end) });
    const bot = (u, v) => at(u, v, 0)[2];
    farS.setAttribute("d", coil(bot(-SX, -SY), at(-SX, 0, 0)[0], -SY) + coil(bot(SX, -SY), at(SX, 0, 0)[0], -SY));
    nearS.setAttribute("d", coil(bot(-SX, SY), at(-SX, 0, 0)[0], SY) + coil(bot(SX, SY), at(SX, 0, 0)[0], SY));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(x) {
    th.t = x === null ? REST : clamp(x / 50, -1, 1) * lim;
    read.textContent = x === null ? "rest" : `${Math.round(th.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(x) > 90 || Math.abs(y) > 70 ? null : x);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { lim = v; }, destroy: bag.dispose };
}

hairline({
  name: "vibratingscreen",
  means: "A vibrating screen on coil springs: the mesh deck tilts down toward the pointer, the springs stretching under it.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 20],
  tour: [[122, 193], [295, 280], [210, 235], null],
  mount,
});
