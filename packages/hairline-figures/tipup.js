/**
 * Tip-up: an ice fishing tip-up straddling its hole, two crossed sticks, a
 * short post, the line dropping into the water, and a spring-steel arm with
 * a flag at its end. The pointer is the bite: the flag springs up toward it,
 * higher the higher the pointer stands. At rest the flag lies cocked low,
 * bright. The slider is how quickly the flag springs (stiffer or softer).
 *
 * The pattern: a continuous angle on a spring; the hit is the pointer's
 * screen height against the fixed pivot, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 16, ARM = 32, REST = 14, V = [0.612, 0.612, 0.5];

function slab(P, o, u, v, n, s0, t0, s1, t1, r, th, b) {
  const at = (q, w) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j] + w * n[j]));
  const ring = rrect(s0, t0, s1, t1, r), inn = rrect(s0 + b, t0 + b, s1 - b, t1 - b, Math.max(r - b, 0.2));
  const face = n[0] * V[0] + n[1] * V[1] + n[2] * V[2] > 0 ? th : 0;
  return { sil: poly(hull(ring.map((q) => at(q, 0)).concat(ring.map((q) => at(q, th))))), crease: poly(inn.map((q) => at(q, face))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.7);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [-10, 0, PZ + ARM + 2], [ARM + 2, 0, PZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf lo", d: poly(circ(11, 40).map((q) => P(q.u, q.v, 0))) }, g);
  mk("path", { class: "nf dash", d: seg(P(0, 0, 0), P(0, 0, -16)) }, g);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-27, -2.2, 27, 2.2, 1.6, 0.6, 0, 2.6);
  box(-2.2, -27, 2.2, 27, 1.6, 0.6, 2.6, 5.2);
  box(-1.6, -1.6, 1.6, 1.6, 0.8, 0.4, 5.2, PZ + 1);
  mk("path", { class: "nf lo", d: seg(P(0, 0, 3), P(0, 0, 0.5)) }, g);
  const arm = mk("path", { class: "nf sil" }, g);
  const flag = solid(g);
  flag.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(sp.x - last) < 0.01) return;
    last = sp.x;
    const a = rad(sp.x), d = [Math.cos(a), 0, Math.sin(a)], q = [-Math.sin(a), 0, Math.cos(a)];
    const E = [ARM * d[0], 0, PZ + ARM * d[2]];
    arm.setAttribute("d", seg(P(0, 0, PZ), P(...E)));
    put(flag, slab(P, E, d.map((x) => -x), q, [0, 1, 0], 0, 0, 13, 10, 1.2, 0.8, 1.1));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const py = P(0, 0, PZ)[1];
  let over = false;
  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.abs(p[0] - 200) < 170 && p[1] > 10 && p[1] < 300;
      sp.t = over ? 10 + 80 * clamp((py + 30 - p[1]) / 120, 0, 1) : REST;
      read.textContent = over ? Math.round(sp.t) + "°" : "rest";
      B.wake();
    },
    leave: () => { over = false; sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tipup",
  means: "An ice fishing tip-up over its hole: the flag on its spring arm springs up toward the pointer, higher the higher it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[230, 200], [215, 110], [180, 60], null],
  mount,
});
