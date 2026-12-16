/**
 * Ore jig: a hutch tank in two halves, a screen of ore on the right and a
 * plunger box in the left, its rod standing out of the water. The plunger
 * pulses up toward the pointer: the nearer the pointer to it, the higher it
 * rides, falling off to a floor with distance. At rest it sits low and one
 * grain on the screen is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous lift with a clamped falloff (terrain); the hit is
 * on the tank's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, place, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 66, Y1 = 34, TOP = 24, MAX = 20, REST = 3, PX = 15, PY = 17, DIV = 31;
const GR = [[40, 8], [48, 10], [56, 7], [42, 17], [51, 19], [59, 16], [39, 26], [47, 27], [56, 25]], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [PX, PY, TOP + MAX + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ring, inner] = rings(0, 0, X1, Y1, 5, 1.6);
  put(solid(g), prism(P, front, ring, inner, 0, TOP));
  mk("path", { class: "nf lo", d: seg(P(DIV, 1.6, TOP), P(DIV, Y1 - 1.6, TOP)) + seg(P(DIV + 4, 4, TOP), P(DIV + 4, Y1 - 4, TOP)) + seg(P(X1 - 4, 4, TOP), P(X1 - 4, Y1 - 4, TOP)) }, g);
  const grains = GR.map(([x, y]) => { const d = flatDot(g, C, 1.3, "dot off"); place(d, P(x, y, TOP)); return d; });
  const box = solid(g), rod = solid(g), knob = solid(g);
  const [BR, BI] = rings(PX - 10, PY - 10, PX + 10, PY + 10, 3, 1.2);
  const disc = (r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + PX, v: q.v + PY }));
  const RR = disc(1.6, 12), KR = disc(3.2, 20), KI = disc(2.4, 20);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const l = sp.x;
    if (Math.abs(l - drawn) < 1e-3) return;
    drawn = l;
    put(box, prism(P, front, BR, BI, TOP, TOP + l));
    put(rod, prism(P, front, RR, null, TOP + l, TOP + l + 14));
    put(knob, prism(P, front, KR, KI, TOP + l + 14, TOP + l + 17));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const on = !!p;
    let l = REST;
    if (on) {
      const d = Math.hypot(p[0] - PX, p[1] - PY);
      l = 2 + (MAX - 2) * clamp(1 - d / 60, 0.09, 1);
    }
    sp.t = l;
    box.sil.classList.toggle("hi", on);
    grains.forEach((d, i) => d.setAttribute("class", i === FAV ? (on ? "dot m" : "dot") : "dot off"));
    read.textContent = on ? Math.round(l * 2) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (pt) => { const [x, y] = unproj(C, pt[0], pt[1], TOP); aim(x < -14 || x > X1 + 14 || y < -14 || y > Y1 + 14 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "orejig",
  means: "An ore jig: the plunger box in the hutch tank pulses up toward the pointer, riding higher the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[162, 143], [228, 196], [190, 168], null],
  mount,
});
