/**
 * Grip dynamometer: a hand dynamometer lying on the bench, a round dial on a
 * neck, the fixed grip bar under it and the sliding handle on two guide rods.
 * The pointer is the reading: the needle swings round the dial toward it on a
 * spring, and the handle squeezes in toward the fixed bar as the reading
 * rises. At rest the handle stands a little in, bright. The slider is how
 * quickly the needle follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DC = [0, -24], DR = 20, DZ = 8, A0 = 135, SWEEP = 270, KG = 90, GAP = 14, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-30, -46, 0], [30, 36, 0], [30, -46, 0], [-30, 36, 0], [0, -24, DZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 64) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  put(solid(g), prism(P, front, disc(DC[0], DC[1], DR), disc(DC[0], DC[1], DR - 1.6), 0, DZ));
  for (let i = 0; i <= 9; i++) {
    const a = ((A0 + (i / 9) * SWEEP) * Math.PI) / 180;
    place(flatDot(g, C, i % 3 === 0 ? 0.9 : 0.6, i % 3 === 0 ? "dot m" : "dot off"), P(DC[0] + 16.5 * Math.cos(a), DC[1] + 16.5 * Math.sin(a), DZ));
  }
  place(flatDot(g, C, 1.2, "dot m"), P(DC[0], DC[1], DZ));
  const needle = mk("path", { class: "nf sil" }, g);
  const [nr, ni] = rings(-5, -5, 5, 4, 1.5, 0.6);
  put(solid(g), prism(P, front, nr, ni, 0, 5));
  const bar = (x0, y0, x1, y1, z1) => { const [a, b] = rings(x0, y0, x1, y1, 2, 0.8); put(solid(g), prism(P, front, a, b, 0, z1)); };
  bar(-30, 3, -26, 35, 6);
  const [fr, fi] = rings(-26, 3, 26, 9, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 0, 7));
  const rods = mk("path", { class: "nf lo" }, g);
  rods.setAttribute("d", seg(P(-17, 9, 5), P(-17, 31, 5)) + seg(P(17, 9, 5), P(17, 31, 5)));
  const handle = solid(g);
  bar(-26, 31, 26, 35, 6);
  bar(26, 3, 30, 35, 6);

  const kg0 = REST;
  const toA = (kg) => A0 + (kg / KG) * SWEEP;
  const na = spring(toA(kg0), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(na.x - drawn) < 1e-4) return;
    drawn = na.x;
    const a = (na.x * Math.PI) / 180;
    needle.setAttribute("d", seg(P(DC[0] - 3 * Math.cos(a), DC[1] - 3 * Math.sin(a), DZ), P(DC[0] + 15 * Math.cos(a), DC[1] + 15 * Math.sin(a), DZ)));
    const sq = clamp((na.x - A0) / SWEEP, 0, 1) * (GAP - 3), y0 = 9 + GAP - sq;
    const [hr, hi] = rings(-24, y0, 24, y0 + 7, 3, 1);
    put(handle, prism(P, front, hr, hi, 0, 7.5));
  }

  const B = register(stage, (dt) => { const m = stepS(na, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    na.t = toA(over == null ? kg0 : over);
    handle.sil.classList.toggle("hi", over == null);
    needle.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : over + " kg";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - DC[0], dy = y - DC[1];
      if (Math.hypot(x, y + 8) > 75) { over = null; retarget(); return; }
      let a = (Math.atan2(dy, dx) * 180) / Math.PI;
      while (a < A0 - 45) a += 360;
      while (a >= A0 + 315) a -= 360;
      a = clamp(a, A0, A0 + SWEEP);
      over = Math.round(((a - A0) / SWEEP) * KG);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { na.k = 100 * v; na.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gripdynamometer",
  means: "A hand grip dynamometer: the needle swings round the dial toward the pointer and the handle squeezes in as it reads more.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[276, 106], [225, 95], [200, 200], null],
  mount,
});
