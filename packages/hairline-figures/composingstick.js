/**
 * Composing stick: a long metal tray with a back wall and a fixed head, a
 * sliding knee with its clamp, and a line of type sorts set between head and
 * knee, each with its nick. The pointer sets the knee along the tray: the
 * line's width follows it and the sorts fill the measure. At rest the knee
 * holds a half line and its clamp screw is bright. The slider is the reach.
 *
 * The pattern: one part following the pointer on a spring.
 */
const {
  Cam, clamp, facing, fit, lerp, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 84, D = 16, N = 17, SW = 4.6, SX0 = 4, KW = 5, KMIN = 16, REST = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.7);
  fit(C, [[-1, -1, 0], [L + 1, D + 1, 0], [L + 1, -1, 0], [-1, D + 1, 0], [0, 0, 14], [L, 0, 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  block(g, 0, 0, L, D, 0, 2, 2, 0.8);
  block(g, 0, 0, L, 3, 2, 12, 1.2, 0.6);
  block(g, 0, 0, 3.4, D, 2, 12, 1.2, 0.6);
  // the sorts: same body, a nick across the near face, a face on top
  const sorts = [];
  for (let i = 0; i < N; i++) {
    const x = SX0 + i * SW, s = block(g, x, 5, x + SW - 0.4, 13, 2, 11, 0.8, 0.5);
    mk("path", { d: seg(P(x + 0.4, 13, 5), P(x + SW - 0.8, 13, 5)), class: "nf lo" }, s.g);
    sorts.push({ x, s, on: true });
  }
  // the knee: a block that slides, with its clamp screw on top
  const knee = solid(g), screw = flatDot(g, C, 1.6, "dot");
  const kneeArm = mk("path", { class: "nf lo" }, knee.g);

  let last = NaN;
  function draw(k) {
    if (Math.abs(k - last) < 0.01) return;
    last = k;
    const [o, i] = rings(k, 3, k + KW, D, 1.4, 0.7);
    put(knee, prism(P, front, o, i, 2, 13.5));
    kneeArm.setAttribute("d", seg(P(k + 1, 13, 9), P(k + KW - 1, 13, 9)));
    place(screw, P(k + KW / 2, 9, 13.5));
    for (const st of sorts) {
      const on = st.x + SW - 0.4 <= k;
      if (on !== st.on) { st.on = on; st.s.g.setAttribute("display", on ? "inline" : "none"); }
    }
  }

  const s = spring(REST);
  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(s.x); return mv; });
  bag.add(B.unregister);

  let act = null;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 8);
    if (x < -10 || x > L + 12 || y < -16 || y > D + 14) return leave();
    s.t = clamp(x - KW / 2, KMIN, lerp(REST, L - KW, reach));
    if (act !== true) { knee.sil.classList.add("hi"); screw.setAttribute("class", "dot off"); act = true; }
    read.textContent = Math.round((s.t - SX0) * 0.5) + "pc";
    B.wake();
  }
  function leave() {
    s.t = REST;
    if (act !== false) { knee.sil.classList.remove("hi"); screw.setAttribute("class", "dot"); act = false; }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "composingstick",
  means: "A composing stick: the knee slides along the tray to the pointer, and the line of type sorts fills the measure up to it.",
  rules: [1, 3, 5, 6],
  range: [0.3, 1, 1],
  tour: [[120, 140], [218, 157], [300, 185], null],
  mount,
});
