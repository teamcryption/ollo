/**
 * Bike counter: a counting totem on a plinth beside a cycle lane, a column of
 * tally ticks down its face and an induction loop set in the lane before it.
 * The pointer rides along the lane: a wheel mark follows it on a spring, and
 * the tally ticks up with how far it has come, the newest tick bright. At
 * rest four ticks stand, the fourth bright. The slider is the ticks per lane.
 *
 * The pattern: a value along one line; the hit is on the ground plane, which
 * never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const NT = 12, LX0 = -46, LX1 = 70, LY0 = 24, LY1 = 40, REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let per = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[LX0, LY0, 0], [LX1, LY1, 0], [LX1, LY0, 0], [LX0, LY1, 0], [-3, -3, 96], [17, 13, 96]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the totem: plinth, column, cap; its face carries the tally window
  block(-3, -3, 17, 13, 2.5, 1, 0, 5);
  const col = block(0, 0, 14, 10, 3, 1.2, 5, 90);
  block(-2, -2, 16, 12, 3, 1.2, 90, 95);
  mk("path", { class: "nf lo", d: seg(P(2.5, 10, 84), P(11.5, 10, 84)) + seg(P(2.5, 10, 26), P(11.5, 10, 26)) + seg(P(2.5, 10, 26), P(2.5, 10, 84)) + seg(P(11.5, 10, 26), P(11.5, 10, 84)) }, col.g);
  const ticks = [];
  const slat = (z) => "M" + [P(4, 10, z), P(10, 10, z), P(10, 10, z + 2.6), P(4, 10, z + 2.6)].map((q) => q.join(",")).join("L") + "Z";
  for (let k = 0; k < NT; k++) { const z = 29 + k * 4.5; ticks.push({ el: mk("path", { class: "nf lo" }, col.g), off: seg(P(4, 10, z + 1.3), P(10, 10, z + 1.3)), on: slat(z) }); }

  // the lane before it, with the loop cut into it
  const lane = block(LX0, LY0, LX1, LY1, 3, 1.2, -1, 0);
  const [lr] = rings(4, LY0 + 4, 24, LY1 - 4, 3, 0.8);
  mk("path", { class: "nf lo", d: "M" + lr.map((q) => P(q.u, q.v, 0).join(",")).join("L") + "Z" }, lane.g);
  const wheel = flatDot(g, C, 4.5, "dot off");

  const sp = spring(LX0 + 4, { eps: 0.05 });
  let over = null, drawn = NaN, shown = -1;
  const draw = () => {
    if (sp.x === drawn) return;
    drawn = sp.x;
    place(wheel, P(sp.x, (LY0 + LY1) / 2, 0));
  };
  function tally(n, live) {
    if (n === shown && live === !!over) return;
    shown = n;
    ticks.forEach((t, k) => { t.el.setAttribute("class", k === n - 1 ? "nf hi" : k < n ? "nf" : "nf lo"); t.el.setAttribute("d", k < n ? t.on : t.off); });
    wheel.setAttribute("class", live ? "dot m" : "dot off");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (!over) { sp.t = LX0 + 4; tally(REST, false); read.textContent = "rest"; B.wake(); return; }
    sp.t = over;
    const n = clamp(Math.ceil(((over - LX0) / (LX1 - LX0)) * per), 1, NT);
    shown = -1; tally(n, true);
    read.textContent = String(n).padStart(2, "0");
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > LX0 - 4 && x < LX1 + 4 && y > -6 && y < LY1 + 14 ? clamp(x, LX0 + 4, LX1 - 4) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { per = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bikecounter",
  means: "A bike counter totem by a lane: a wheel mark rides with the pointer and the tally on its face ticks up.",
  rules: [1, 3, 5, 8],
  range: [6, 10, 12],
  tour: [[150, 218], [225, 254], [265, 274], null],
  mount,
});
