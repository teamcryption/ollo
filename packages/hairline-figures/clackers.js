/**
 * Clackers: two balls on a string hung from one knob. The pointer's side says
 * which ball swings up: left of the knob lifts the left ball, right lifts the
 * right one, higher the farther out. Crossing back drops it onto the other
 * with a clack, and the read-out counts them. At rest the left ball is a
 * little raised and bright. The slider is how high a ball can swing.
 *
 * The pattern: a continuous lift (a spring per ball); the hit is the pointer's
 * screen x against the knob's rest point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, run, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const H = 74, L = 56, R = 10, MAXA = 1.1, REST = [0.42, 0.05];
const E = [Math.SQRT1_2, -Math.SQRT1_2];
const A0 = Math.asin((R + 0.3) / L);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const at = (s, a) => { const g = A0 + a; return [E[0] * L * Math.sin(g) * s, E[1] * L * Math.sin(g) * s, H - L * Math.cos(g)]; };
  const ext = [[0, 0, H + 10]];
  for (const s of [-1, 1]) for (const a of [0, MAXA * 1.3]) { const c = at(s, a); ext.push([c[0], c[1], c[2] - R], [c[0] + E[0] * R * s, c[1] + E[1] * R * s, c[2] + R]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const strings = mk("path", { class: "nf sil" }, g);
  const [kr, ki] = rings(-3.4, -3.4, 3.4, 3.4, 3.4, 1);
  put(solid(g), prism(P, front, kr, ki, H, H + 9));
  const eq = run(circ(R, 32), front);
  const balls = [-1, 1].map((s, k) => ({ s, k, el: solid(g), sp: spring(REST[k]), lifted: false }));
  let over = 0, count = 0, lastKey = "";

  function draw() {
    const key = balls.map((b) => b.sp.x.toFixed(3)).join(",");
    if (key === lastKey) return;
    lastKey = key;
    const knot = P(0, 0, H);
    let ds = "";
    for (const b of balls) {
      const c = at(b.s, Math.max(0, b.sp.x)), o = P(...c), rs = R * C.S;
      ds += seg(knot, P(c[0], c[1], c[2] + R));
      const ring = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [o[0] + rs * Math.cos(t), o[1] + rs * Math.sin(t)]; });
      b.el.sil.setAttribute("d", poly(ring));
      b.el.cr.setAttribute("d", open(eq.map((q) => P(c[0] + q.u, c[1] + q.v, c[2]))));
    }
    strings.setAttribute("d", ds);
  }

  function show() {
    const pick = over < 0 ? 0 : over > 0 ? 1 : -1;
    balls.forEach((b, k) => b.el.sil.classList.toggle("hi", over ? k === pick : k === 0));
    read.textContent = over ? `${count} clk` : "rest";
  }

  const B = register(stage, (dt) => {
    let m = false, clacked = false;
    for (const b of balls) {
      if (stepS(b.sp, dt)) m = true;
      if (b.sp.x > 0.3) b.lifted = true;
      else if (b.lifted && b.sp.x < 0.03) { b.lifted = false; count++; clacked = true; }
    }
    if (clacked) show();
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget(p) {
    let lift = [REST[0], REST[1]];
    over = 0;
    if (p) {
      const kx = P(0, 0, H)[0], dx = p[0] - kx;
      if (Math.abs(dx) < 190 && p[1] > 20 && p[1] < 300) {
        over = dx < 0 ? -1 : 1;
        const a = clamp((Math.abs(dx) - 12) / 120, 0, 1) * MAXA * value;
        lift = over < 0 ? [a, 0] : [0, a];
      }
    }
    balls.forEach((b, k) => { b.sp.t = lift[k]; });
    show();
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { value = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "clackers",
  means: "Clackers: two balls on a string; the pointer's side swings one up and crossing back clacks it on the other.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[108, 190], [300, 190], [160, 150], null],
  mount,
});
