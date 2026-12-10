/**
 * Posing stand: a round weighted foot, a tall column with a cap, and a
 * head clamp on a sleeve: an arm reaching forward to a cradle with two
 * prongs. The pointer's height along the column is where the clamp goes:
 * the sleeve slides up or down on a spring. At rest the clamp sits low and
 * the cap is bright. The slider is how far up the clamp can go.
 *
 * The pattern: one continuous value from the pointer (a spring), read from
 * the column's fixed screen span.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOPZ = 86, LO = 22, HI = 64, REST = 34;
const shift = (ring, cx, cy) => ring.map((s) => ({ ...s, u: s.u + cx, v: s.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-22, -22, 0], [22, 22, 0], [0, 0, TOPZ + 4], [-10, 18, HI + 22], [10, 18, HI + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (el, R, b, z0, z1) => put(el, prism(P, front, circ(R, 48), circ(R - b, 48), z0, z1));

  cyl(solid(g), 22, 1.4, 0, 4);
  cyl(solid(g), 6, 1, 4, 8);
  cyl(solid(g), 2.2, 0.7, 8, TOPZ);
  const cap = solid(g);
  cyl(cap, 3.4, 0.8, TOPZ, TOPZ + 4);
  const sleeve = solid(g), armS = solid(g), cradle = solid(g), pl = solid(g), pr = solid(g);
  const box = (el, x0, y0, x1, y1, z0, z1) => { const [a, b] = rings(x0, y0, x1, y1, 1.2, 0.5); put(el, prism(P, front, a, b, z0, z1)); };

  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    put(sleeve, prism(P, front, circ(3.8, 32), circ(3, 32), h, h + 9));
    box(armS, -1.5, 3, 1.5, 14, h + 4, h + 7);
    box(cradle, -10, 13, 10, 17, h + 4, h + 7);
    box(pl, -10, 13, -6.5, 17, h + 7, h + 20);
    box(pr, 6.5, 13, 10, 17, h + 7, h + 20);
  }
  const sp = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the column's rest span on screen, which never moves
  const foot = P(0, 0, 8), top = P(0, 0, TOPZ);
  function hit([sx, sy]) {
    if (Math.abs(sx - foot[0]) > 60 || sy > foot[1] + 20 || sy < top[1] - 20) return -1;
    return clamp((foot[1] - sy) / (foot[1] - top[1]), 0, 1);
  }
  function aim(t) {
    const on = t >= 0;
    sp.t = on ? LO + t * (HI - LO) * reach : REST;
    cap.sil.classList.toggle("hi", !on);
    [sleeve, armS, cradle, pl, pr].forEach((s) => s.sil.classList.toggle("hi", on));
    read.textContent = on ? Math.round(sp.t * 1.6) + " cm" : "rest";
    B.wake();
  }
  aim(-1);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "posingstand",
  means: "A posing stand: the head clamp slides up or down the column to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[229, 232], [229, 140], [229, 79], null],
  mount,
});
