/**
 * Pantelegraph: Caselli's fax telegraph, a long base carrying two curved
 * message plates, a tall cast column at the back, and a long pendulum hung
 * from the bracket at its top with a heavy bob that swings over the plates.
 * The pointer is where the bob should go: the pendulum swings on a spring
 * toward it. At rest it hangs a little off true, the pivot's dot bright. The
 * slider is how quickly the pendulum follows.
 *
 * The pattern: a continuous aim (one spring, on an angle); the hit compares the
 * pointer with the pivot's fixed screen point.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const HX = 42, PZ = 128, L = 100, RB = 9;
const D = Math.PI / 180, REST = 9 * D, SPAN = 24 * D;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-HX, -16, 0], [HX, 16, 0], [HX, -16, 0], [-HX, 16, 0], [0, -14, PZ + 6], [0, 6, PZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-HX, -16, HX, 16, 0, 7, 3, 1.4);
  box(-6, -15, 6, -8, 7, 12, 1.5, 0.8);
  box(-3.5, -14, 3.5, -9, 12, PZ + 2, 1.5, 0.6);
  box(-3, -14, 3, 3, PZ + 1, PZ + 6, 1.2, 0.6);
  // two curved message plates, each a saddle of arcs across the base
  for (const s of [-1, 1]) {
    const x0 = s * 12, x1 = s * 36, arc = (y) => Array.from({ length: 13 }, (_, i) => { const x = x0 + (x1 - x0) * (i / 12); return P(x, y, 9 + 5 * Math.sin((i / 12) * Math.PI)); });
    const near = arc(11), far = arc(-11);
    mk("path", { d: poly(far.concat(near.slice().reverse())) }, g).setAttribute("class", "sil");
    mk("path", { class: "lo nf", d: open(arc(0)) }, g);
  }
  const pivot = flatDot(g, C, 1.6, "dot");
  place(pivot, P(0, 0, PZ));
  const rod = mk("path", { class: "nf sil" }, g);
  const bob = mk("path", { class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const R = Math.hypot(...[0, 1].map((j) => P(RB * Math.SQRT1_2, -RB * Math.SQRT1_2, 0)[j] - P(0, 0, 0)[j]));
  const PV = P(0, 0, PZ);
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const bx = L * Math.sin(sp.x), bz = PZ - L * Math.cos(sp.x), c = P(bx, 0, bz);
    rod.setAttribute("d", seg(PV, P(bx * (1 - RB / L), 0, PZ - (PZ - bz) * (1 - RB / L))));
    bob.setAttribute("d", poly(Array.from({ length: 40 }, (_, i) => [c[0] + R * Math.cos((i / 40) * Math.PI * 2), c[1] + R * 0.92 * Math.sin((i / 40) * Math.PI * 2)])));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    bob.classList.toggle("hi", over !== null);
    pivot.setAttribute("class", over !== null ? "dot m" : "dot");
    read.textContent = over !== null ? `${Math.round(over / D)}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - PV[0], dy = p[1] - PV[1];
      if (Math.abs(dx) > 120 || dy < -10 || dy > 230) over = null;
      else over = clamp(Math.atan2(dx, Math.max(dy, 40)), -SPAN, SPAN);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pantelegraph",
  means: "Caselli's pantelegraph: the tall pendulum swings toward the pointer, its bob crossing over the two curved message plates.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[251, 241], [130, 230], [200, 250], null],
  mount,
});
