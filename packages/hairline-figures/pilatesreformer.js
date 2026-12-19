/**
 * Pilates reformer: a long low frame on four feet, a padded carriage with a
 * headrest and two shoulder rests, three springs from the carriage to the
 * foot end, and a footbar. The pointer's place along the frame is where the
 * carriage slides to, on a spring; the springs stretch with it. At rest the
 * carriage sits a little out from the head end, bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: a continuous aim (terrain's spring, on one number); the hit
 * is on the frame's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LEN = 120, WID = 36, TOP = 14, CW = 34, C0 = 6, C1 = 72, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, 0], [LEN, WID, 0], [LEN, 0, 0], [0, WID, 0], [LEN, 0, 36], [0, 0, 28]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8, s = solid(par)) => {
    const [ri, ii] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ri, ii, z0, z1));
    return s;
  };

  for (const [x, y] of [[3, 3], [3, WID - 9], [LEN - 9, 3], [LEN - 9, WID - 9]]) box(g, x, y, x + 6, y + 6, 0, 6, 1.5, 0.7);
  box(g, 0, 0, LEN, WID, 6, TOP, 4, 1.4);
  const springs = mk("path", { class: "nf lo" }, g);
  const car = mk("g", {}, g);
  const parts = { base: solid(car), far: solid(car), head: solid(car), near: solid(car) };
  box(g, 110, 1, 114, 5, TOP, 32, 1.5, 0.7);
  box(g, 110, WID - 5, 114, WID - 1, TOP, 32, 1.5, 0.7);
  box(g, 109, 0, 115, WID, 32, 35.5, 1.6, 0.8);

  function draw(c) {
    box(null, c, 4, c + CW, WID - 4, TOP, TOP + 4.5, 2.5, 1, parts.base);
    box(null, c + 8, 6, c + 12, 11, TOP + 4.5, TOP + 13, 1.4, 0.6, parts.far);
    box(null, c + 1, 12, c + 6, WID - 12, TOP + 4.5, TOP + 7, 1.4, 0.6, parts.head);
    box(null, c + 8, WID - 11, c + 12, WID - 6, TOP + 4.5, TOP + 13, 1.4, 0.6, parts.near);
    springs.setAttribute("d", [11, 18, 25].map((y) => seg(P(c + CW, y, TOP + 0.6), P(110, y, TOP + 0.6))).join(""));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (!(Math.abs(sp.x - drawn) < 1e-3)) { drawn = sp.x; draw(sp.x); }
    return m;
  });
  bag.add(B.unregister);
  parts.base.sil.classList.add("hi");

  function set(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      on = x > -24 && x < LEN + 20 && y > -30 && y < WID + 30;
      if (on) sp.t = clamp(x - CW / 2, C0, C1);
    }
    if (!on) sp.t = REST;
    read.textContent = on ? Math.round((sp.t - C0) * 0.9) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pilatesreformer",
  means: "A Pilates reformer: the carriage slides along the frame toward the pointer, stretching its springs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 117], [200, 160], [255, 197], null],
  mount,
});
