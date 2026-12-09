/**
 * Field telephone: a rugged case with a lid seam, the handset lying in two
 * cradle forks on top, two line terminals at the back and the magneto crank
 * on its side face. The pointer's place along the case is how hard the crank
 * is wound: the arm turns on a spring, further the nearer the pointer comes to
 * the crank side. At rest the arm stands a little past upright, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the case's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 46, D = 32, H = 24, AX = [W + 3.5, D / 2, 12], ARM = 11, REST = 1.95;
function tube(P, a, b, r0, r1 = r0, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), len = Math.hypot(...d), w = d.map((x) => x / len);
  const t = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j])));
  });
  return poly(hull(ring(a, r0).concat(ring(b, r1))));
}
const { hull } = HL;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.0);
  fit(C, [[0, 0, 0], [W, D, 0], [W + 10, D / 2 + 13, 0], [W, 0, H + 9], [0, D, H + 9], [W + 10, D / 2, AX[2] + 13]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the case and the seam where its lid closes
  const [o, i] = rings(0, 0, W, D, 3.5, 1.4);
  put(solid(g), prism(P, front, o, i, 0, H));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(o, front), H - 6)) }, g);
  // two line terminals at the back
  for (const x of [8, 15]) place(flatDot(g, C, 1.3, "dot m"), P(x, 5, H));
  // the cradle forks and the handset lying in them
  for (const x of [14, 32]) put(solid(g), prism(P, front, rings(x - 2, D / 2 - 4, x + 2, D / 2 + 4, 1, 0.5)[0], null, H, H + 3.5));
  const cupA = [9, D / 2], cupB = [37, D / 2];
  mk("path", { class: "sil", d: tube(P, [...cupA, H + 1.5], [...cupA, H + 6], 4.6, 5) }, g);
  mk("path", { class: "sil", d: tube(P, [...cupA, H + 6], [...cupB, H + 6], 2.4) }, g);
  mk("path", { class: "sil", d: tube(P, [...cupB, H + 1.5], [...cupB, H + 6], 4.6, 5) }, g);
  // the magneto crank: hub, arm, knob
  mk("path", { class: "sil", d: tube(P, [W - 0.5, AX[1], AX[2]], [AX[0], AX[1], AX[2]], 3.2, 2.8) }, g);
  const arm = mk("path", { class: "sil hi" }, g), knob = mk("path", { class: "sil hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const end = [AX[0] + 0.6, AX[1] + ARM * Math.cos(a), AX[2] + ARM * Math.sin(a)];
    arm.setAttribute("d", tube(P, [AX[0] + 0.6, AX[1], AX[2]], end, 1.5, 1.2));
    knob.setAttribute("d", tube(P, [end[0] + 0.6, end[1], end[2]], [end[0] + 6.5, end[1], end[2]], 1.9, 1.7));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      if (x < -12 || x > W + 22 || y < -12 || y > D + 14) { sp.t = REST; read.textContent = "rest"; }
      else {
        const t = clamp((x + 6) / (W + 22), 0.05, 1);
        sp.t = REST + t * Math.PI * 2.4;
        read.textContent = Math.round(t * 120) + " rpm";
      }
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  read.textContent = "rest";
  draw();
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fieldtelephone",
  means: "A field telephone: its magneto crank winds round on a spring, turning further as the pointer nears the crank side.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 57], [230, 100], [286, 144], null],
  mount,
});
