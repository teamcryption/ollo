/**
 * Napier's bones: a wooden box holding a row of square rods, each marked on
 * its face with the bones' diagonal divisions. The pointer picks a rod by
 * where it stands: it slides up out of the box, and the rods beside it rise
 * a little, staggered from it. At rest one rod is half lifted, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the rod
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, STEP = 6.4, RW = 5, D0 = 3, D1 = 9, BH = 24, RH = 44, LIFT = 26, FAV = 3;
const X1 = 3 + N * STEP + 1.4;
const REST = [0, 1, 0, 16, 2, 0, 1, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[0, 0, 0], [X1, 12, 0], [X1, 0, 0], [0, 12, 0], [3, D0, RH + LIFT + 2], [X1 - 3, D0, RH + LIFT + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the box: an outer solid whose crease is the opening, rods inside, then the front wall over their feet
  const [or, oi] = rings(0, 0, X1, 12, 2, 1.2);
  put(solid(g), prism(P, front, or, oi, 0, BH));
  const rods = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), marks = mk("path", { class: "nf lo" }, el.g);
    rods.push({ k, x: 3 + k * STEP, el, marks, z: tween(REST[k]), last: NaN });
  }
  { const [r, i] = rings(0, 10.4, X1, 12, 0.8, 0.4); put(solid(g), prism(P, front, r, i, 0, BH)); }

  function draw(b, lift) {
    if (lift === b.last) return;
    b.last = lift;
    const z0 = 1.5 + lift, top = z0 + RH, x0 = b.x + 0.7, x1 = b.x + RW - 0.7;
    const [r, i] = rings(b.x, D0, b.x + RW, D1, 1, 0.5);
    put(b.el, prism(P, front, r, i, z0, top));
    const h = (z) => seg(P(x0, D1, z), P(x1, D1, z));
    b.marks.setAttribute("d", h(top - 4) + seg(P(x1, D1, top - 4), P(x0, D1, top - 10)) + h(top - 10) + seg(P(x1, D1, top - 10), P(x0, D1, top - 16)) + h(top - 16));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of rods) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The rod whose resting middle is nearest the pointer's x on screen; -1 off the box. */
  const mids = rods.map((b) => P(b.x + RW / 2, D1, 1.5 + RH * 0.7));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rods.forEach((b, k) => {
      const d = Math.abs(k - a), z = a < 0 ? REST[k] : d === 0 ? LIFT : d === 1 ? 8 : d === 2 ? 3 : 0;
      tset(b.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "rod " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "napiersbones",
  means: "A box of Napier's bones: the rod under the pointer slides up out of the box, and the rods beside it rise a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[125, 121], [171, 143], [258, 187], null],
  mount,
});
