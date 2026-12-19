/**
 * Ear tag applicator: a pair of tagging pliers lying flat, two crossed arms
 * on a rivet, each a jaw on one side and a sleeved grip on the other; one jaw
 * holds the tag's cup, the other its pin. The pointer is the hand: the nearer
 * it comes to the grips, the further the handles squeeze closed on a spring,
 * the jaws closing with them. At rest the pliers lie a little open, the tag
 * cup bright. The slider is how quickly the handles follow.
 *
 * The pattern: a continuous squeeze (one spring); the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, prism, proj, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const T0 = -Math.PI / 4, OPEN = 18, SHUT = 2.5, REST = 0.25, GX = 50, R = 72;
const turn = (ring, a, cx = 0, cy = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const at = (x, a) => [x * Math.cos(a), x * Math.sin(a)];
const BAR = rrect(-26, -3, 30, 3, 3, 4), GRIP = rrect(28, -4.4, 70, 4.4, 4.4, 4), JAW = rrect(-30, -5, -14, 5, 4, 4);
const CUP = circ(5, 28), PIN = circ(2.4, 20);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const ext = [];
  for (const s of [1, -1]) for (const [u, v] of [[70, 4.4], [70, -4.4], [-30, 5], [-30, -5]]) {
    const a = T0 + s * (OPEN * Math.PI) / 180;
    for (const z of [0, 10]) ext.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), z]);
  }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const A = { bar: solid(g), jaw: solid(g), grip: solid(g) }, cup = solid(g);
  const B2 = { bar: solid(g), jaw: solid(g), grip: solid(g) }, pin = solid(g);
  const rivet = solid(g), rdot = flatDot(g, C, 1.2, "dot m");
  put(rivet, prism(P, front, circ(3.4, 24), circ(2.6, 24), 6, 7.6));
  place(rdot, P(0, 0, 7.6));

  const sq = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function arm(o, a, z0) {
    put(o.bar, prism(P, front, turn(BAR, a), null, z0, z0 + 3));
    put(o.jaw, prism(P, front, turn(JAW, a), turn(rrect(-29, -4, -15, 4, 3, 4), a), z0, z0 + 3));
    put(o.grip, prism(P, front, turn(GRIP, a), turn(rrect(29, -3.4, 69, 3.4, 3.4, 4), a), z0, z0 + 3.6));
  }
  function draw() {
    if (Math.abs(sq.x - drawn) < 1e-4) return;
    drawn = sq.x;
    const h = (lerp(OPEN, SHUT, clamp(sq.x, 0, 1.05)) * Math.PI) / 180, a1 = T0 + h, a2 = T0 - h;
    arm(A, a1, 0);
    const [cx, cy] = at(-22, a1), [px, py] = at(-22, a2);
    put(cup, prism(P, front, circ(5, 28).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })), CUP.map((q) => ({ ...q, u: q.u * 0.75 + cx, v: q.v * 0.75 + cy })), 3, 5.5));
    arm(B2, a2, 3);
    put(pin, prism(P, front, PIN.map((q) => ({ ...q, u: q.u + px, v: q.v + py })), null, 6, 9));
  }
  const L = register(stage, (dt) => { const m = stepS(sq, dt); draw(); return m; });
  bag.add(L.unregister);

  let over = null;
  function retarget() {
    let c = REST;
    if (over) {
      const [gx, gy] = at(GX, T0);
      c = clamp(1 - Math.hypot(over[0] - gx, over[1] - gy) / R, 0, 1);
    }
    sq.t = c;
    for (const o of [A, B2]) o.grip.sil.classList.toggle("hi", !!over);
    cup.sil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(c * 100) + "%" : "rest";
    L.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x - 20, y + 20);
      over = r > 95 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sq.k = 100 * v; sq.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "eartagger",
  means: "Ear tag pliers lying open: the handles squeeze closed as the pointer nears the grips, closing the cup on the pin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[325, 172], [250, 180], [120, 170], null],
  mount,
});
