/**
 * Microfilm camera: a copy stand, a document bed with a column at its back
 * and a big camera head on an arm over the bed. The pointer's height is where
 * the head should be: it slides along the column on a spring to meet it. At
 * rest the document on the bed is bright; the head takes the bright while the
 * pointer drives it. The slider is how quickly the head follows.
 *
 * The pattern: a continuous height (spring); the hit maps screen y to world
 * height on the column's fixed line, never on the moving head.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 100, BY = 72, BZ = 5, CX = 12, CY = 36, TOP = 132, HX = 58, HY = 36, REST = 74, LO = 28, HI = 100;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [CX, CY, TOP + 4], [HX + 14, HY - 12, HI + 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, BX, BY, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  put(solid(g), prism(P, front, disc(CX, CY, 4.5), disc(CX, CY, 3), BZ, TOP));
  put(solid(g), prism(P, front, disc(CX, CY, 6.5), disc(CX, CY, 5), TOP, TOP + 4));
  const [dr, di] = rings(36, 16, 84, 56, 1.5, 0.8);
  const doc = solid(g);
  put(doc, prism(P, front, dr, di, BZ, BZ + 1));
  const car = solid(g), arm = solid(g), lens = solid(g), head = solid(g);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  function draw() {
    const z = Math.round(h.x * 100) / 100;
    if (z === last) return;
    last = z;
    put(car, prism(P, front, disc(CX, CY, 7.5, 24), disc(CX, CY, 6, 24), z + 4, z + 18));
    const [ar, ai] = rings(CX + 4, CY - 3.5, HX - 10, CY + 3.5, 2, 0.8);
    put(arm, prism(P, front, ar, ai, z + 8, z + 15));
    put(lens, prism(P, front, disc(HX, HY, 8), disc(HX, HY, 6.5), z - 10, z));
    const [hr, hi] = rings(HX - 15, HY - 13, HX + 15, HY + 13, 5, 1.8);
    put(head, prism(P, front, hr, hi, z, z + 24));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  // the column's line on screen never moves: px per unit of height along it
  const base = P(HX, HY, 0), per = (P(HX, HY, 0)[1] - P(HX, HY, 100)[1]) / 100;
  const xl = P(0, BY, 0)[0] - 10, xr = P(BX, 0, 0)[0] + 10;
  function retarget() {
    h.t = on ? h.t : REST;
    doc.sil.classList.toggle("hi", !on);
    head.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round(h.t * 4) + "mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      on = sx > xl && sx < xr && sy > P(CX, CY, TOP + 10)[1] && sy < P(BX, BY, 0)[1] + 10;
      if (on) h.t = clamp((base[1] - sy) / per - 12, LO, HI);
      retarget();
    },
    leave: () => { on = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "microfilm",
  means: "A microfilm copy stand: the big camera head slides along its column to the pointer's height over the document bed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 195], [209, 114], [209, 150], null],
  mount,
});
