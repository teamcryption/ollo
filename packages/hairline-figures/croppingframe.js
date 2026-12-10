/**
 * Cropping frame: a long cutting bench with a length of cloth laid flat on
 * it, a chalk line down its middle, and a pair of giant shears riding the line
 * on a carriage, the upper blade open. The pointer says where along the cloth
 * to cut: the shears slide to it on a spring. At rest they wait a third of
 * the way in, bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous slide (terrain's spring, on one number); the hit
 * is on the cloth's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 160, W = 60, ZC = 8, REST = 46, Y = W / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [L, Y, 32], [0, Y, 32]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, L, W, 4, 1.6); put(solid(g), prism(P, front, r, i, 0, 6)); }
  { const [r, i] = rings(6, 8, L - 6, W - 8, 2, 1); put(solid(g), prism(P, front, r, i, 6, ZC)); }
  mk("path", { class: "nf lo", d: seg(P(12, Y, ZC), P(L - 12, Y, ZC)) }, g);
  const car = solid(g), lower = mk("path", { class: "sil" }, g), upper = mk("path", { class: "sil" }, g);
  const pivot = mk("path", { class: "nf lo" }, g);

  // a blade: a tapered plate from the carriage to its tip, its tip raised by lift
  const blade = (s, z, lift) => {
    const pts = [];
    for (const [x, w, zz] of [[s + 6, 4, z], [s + 36, 0.8, z + lift]]) {
      for (const dz of [0, 1.8]) pts.push(P(x, Y - w, zz + dz), P(x, Y + w, zz + dz));
    }
    const h = hull(pts);
    return poly(fillet(h, h.map(() => 1.4)));
  };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-3) return;
    drawn = s;
    const [r, i] = rings(s - 10, Y - 9, s + 6, Y + 9, 3, 1.2);
    put(car, prism(P, front, r, i, ZC, ZC + 20));
    lower.setAttribute("d", blade(s, ZC + 0.5, 0));
    upper.setAttribute("d", blade(s, ZC + 13, 12));
    pivot.setAttribute("d", seg(P(s + 8, Y, ZC + 2), P(s + 8, Y, ZC + 14)));
  }
  for (const el of [car.sil, lower, upper]) el.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x == null ? REST : clamp(x - 14, 10, L - 40);
    read.textContent = x == null ? "rest" : Math.round(sp.t) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZC);
      aim(x < -20 || x > L + 20 || y < -20 || y > W + 20 ? null : x);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "croppingframe",
  means: "A cutting bench with cloth laid on it: the giant shears slide along the chalk line toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[158, 117], [230, 170], [299, 218], null],
  mount,
});
