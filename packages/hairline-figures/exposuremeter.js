/**
 * Exposure meter: a handheld light meter, a tall rounded body with a white
 * diffuser dome on a collar at its top, an arc window with ticks and a
 * needle on its face, and a round measure button under it. The pointer is
 * the light: across the meter from left to right the light rises and the
 * needle swings toward the pointer on a spring, and the read-out gives the
 * exposure value. At rest the needle sits left of centre, bright. The slider
 * is how quickly the needle follows.
 *
 * The pattern: a continuous value (terrain's spring, on an angle); the hit is
 * the pointer's screen x across the meter's rest face, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 22, D = 8, H = 64, FZ = 37, R0 = 9, R1 = 17, A0 = 36, A1 = 144, REST = 118;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [-12, -12, H + 14], [12, 12, H + 14], [0, 0, H + 15]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-W, -D, W, D, 5, 1.4);
  const body = solid(g);
  put(body, prism(P, front, bo, bi, 0, H));
  const F = (x, z) => P(x, D, z);
  const arc = (r, a0, a1) => Array.from({ length: 25 }, (_, i) => { const a = rad(lerp(a0, a1, i / 24)); return F(r * Math.cos(a), FZ + r * Math.sin(a)); });
  const win = arc(R1 + 2, A0 - 5, A1 + 5).concat(arc(R0 - 2, A1 + 5, A0 - 5));
  mk("path", { class: "nf", d: poly(win) }, body.g);
  const ticks = [];
  for (let i = 0; i <= 8; i++) { const a = rad(lerp(A0, A1, i / 8)), r = i % 4 === 0 ? R1 - 4 : R1 - 2; ticks.push(seg(F(r * Math.cos(a), FZ + r * Math.sin(a)), F(R1 * Math.cos(a), FZ + R1 * Math.sin(a)))); }
  mk("path", { class: "nf lo", d: ticks.join("") + open(arc(R1 - 0.6, A0, A1)) }, body.g);
  const knob = (r, z) => poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return F(r * Math.cos(a), z + r * Math.sin(a)); }));
  mk("path", { class: "nf", d: knob(5, 14) }, body.g);
  mk("path", { class: "nf lo", d: knob(3.4, 14) }, body.g);
  // the collar and the diffuser dome
  put(solid(g), prism(P, front, circ(12, 40), circ(10.8, 40), H, H + 3));
  const dome = [];
  for (let k = 0; k <= 6; k++) { const t = rad(k * 15); dome.push(...circ(11 * Math.cos(t) + 0.01, 40).map((q) => P(q.u, q.v, H + 3 + 11 * Math.sin(t)))); }
  mk("path", { class: "sil", d: poly(hull(dome)) }, g);
  const needle = mk("path", { class: "nf hi" }, g), pivot = mk("path", { class: "nf", d: knob(1.6, FZ) }, g);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const L0 = P(-W, D, FZ)[0] - 6, L1 = P(W, D, FZ)[0] + 6, T0 = P(0, 0, H + 15)[1] - 20, T1 = P(W, D, 0)[1] + 20;

  function draw() {
    if (Math.abs(ang.x - last) < 1e-3) return;
    last = ang.x;
    const a = rad(ang.x);
    needle.setAttribute("d", seg(F(-3 * Math.cos(a), FZ - 3 * Math.sin(a)), F((R1 - 1) * Math.cos(a), FZ + (R1 - 1) * Math.sin(a))));
    pivot.before(needle);
  }
  const L = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(L.unregister);

  function set(t) {
    ang.t = t === null ? REST : lerp(A1, A0, t);
    read.textContent = t === null ? "rest" : "EV " + Math.round(lerp(1, 20, t));
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > L0 - 40 && p[0] < L1 + 40 && p[1] > T0 && p[1] < T1;
      set(inside ? clamp((p[0] - L0) / (L1 - L0), 0, 1) : null);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "exposuremeter",
  means: "A handheld light meter: the light rises across it and the needle swings toward the pointer; the read-out gives the EV.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[129, 152], [233, 204], [181, 178], null],
  mount,
});
