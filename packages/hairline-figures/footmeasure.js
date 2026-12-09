/**
 * Foot measure: a shoe shop's sizing plate, a long flat base with a raised
 * heel cup at one end, a width bar along one side, a ruled scale down the
 * other, and the toe slider riding its rail. The pointer stands a foot on
 * it: the slider runs on a spring to the pointer's toe plus room, its dashed guide
 * across the plate with it. At rest the slider waits at a child's size,
 * bright. The slider is the toe room, in cm.
 *
 * The pattern: a value along one line; the hit is on the plate's top plane,
 * which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, D = 46, T = 3, HEEL = 12, XMIN = 34, XMAX = L - 8, REST = 64, CM = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let allow = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [L, D, 0], [L, 0, 0], [0, D, 0], [0, 0, 16], [L, 0, 10]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the plate, the scale ruled down its far side, the width bar, the heel cup
  const plate = block(0, 0, L, D, 6, 1.8, 0, T);
  let rule = "";
  for (let x = HEEL + 2, k = 0; x < L - 4; x += 4, k++) rule += seg(P(x, 2, T), P(x, k % 2 ? 5 : 8, T));
  mk("path", { class: "nf lo", d: rule + seg(P(HEEL + 2, 2, T), P(L - 4, 2, T)) }, plate.g);
  const guide = mk("path", { class: "dash" }, g);
  block(0, 0, HEEL, D, 5, 1.5, T, 16);
  block(HEEL + 20, D - 9, HEEL + 34, D - 2, 2, 0.8, T, T + 4);
  const slider = block(0, 0, 1, 1, 1, 0.3, 0, 1);
  slider.sil.classList.add("hi");

  const sp = spring(REST, { eps: 0.03 });
  let over = null, drawn = NaN;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const x = clamp(sp.x, XMIN, XMAX);
    guide.setAttribute("d", seg(P(x, 10, T), P(x, D - 4, T)));
    const [o, i] = rings(x - 5, -2, x + 5, 12, 2.2, 0.8);
    put(slider, prism(P, front, o, i, T, T + 6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over + allow / CM, XMIN, XMAX);
    read.textContent = over === null ? "rest" : (10 + (sp.t - HEEL) * CM).toFixed(1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], T);
      over = x > HEEL && x < L + 4 && y > -8 && y < D + 6 ? clamp(x, XMIN, XMAX) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { allow = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "footmeasure",
  means: "A shoe shop's foot measure: the toe slider runs along its rail to the pointer, a dashed guide across the plate.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1.5],
  tour: [[186, 144], [259, 180], [300, 200], null],
  mount,
});
