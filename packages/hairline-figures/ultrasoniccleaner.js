/**
 * Ultrasonic cleaner: a steel tank with its lid hinged open at the back, a
 * bath inside and a wire basket with a handle hanging at the rim. The pointer
 * sets how deep the basket goes: the lower the pointer, the deeper it sinks,
 * and ripples spread on the bath around it. At rest the basket sits just in
 * the water and the power light is bright. The slider is the reach.
 *
 * The pattern: one part following the pointer on a spring.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 44, TOP = 30, WAT = 26, BX0 = 14, BX1 = 50, BY0 = 12, BY1 = 32, BH = 15, UP = 36, DOWN = 14, REST = 27;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [2, -7, TOP + 27], [X1 - 2, -7, TOP + 27], [32, 22, UP + BH + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the lid, hinged open along the back edge, leaning away
  const lid = [P(2, 0, TOP), P(X1 - 2, 0, TOP), P(X1 - 2, -7, TOP + 27), P(2, -7, TOP + 27)];
  mk("path", { d: poly(fillet(lid, [1, 1, 3, 3], 4)), class: "sil" }, g);
  mk("path", { d: seg(P(5, -8.6, TOP + 26), P(X1 - 5, -8.6, TOP + 26)), class: "nf lo" }, g);
  // the tank, its opening and the bath seen through it
  const [tr, ti] = rings(0, 0, X1, Y1, 6, 1.6);
  put(solid(g), prism(P, front, tr, ti, 0, TOP));
  const back = (q) => !front(q);
  mk("path", { d: poly(ringAt(P, rrect(4, 4, X1 - 4, Y1 - 4, 4, 6), TOP)), class: "nf lo" }, g);
  mk("path", { d: open(ringAt(P, run(rrect(4, 4, X1 - 4, Y1 - 4, 4, 6), back), WAT)), class: "nf lo" }, g);
  const rip = mk("path", { class: "nf lo" }, g);
  // the front panel: a timer knob and the power light
  mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(X1 - 14 + 3.4 * Math.cos(a), Y1, 15 + 3.4 * Math.sin(a)); })), class: "nf" }, g);
  const led = flatDot(g, C, 1.6, "dot");
  place(led, P(12, Y1, 15));
  // the basket: only what stands above the bath shows
  const bk = solid(g), handle = mk("path", { class: "nf" }, g), mesh = mk("path", { class: "nf lo" }, g);
  const [br, bi] = rings(BX0, BY0, BX1, BY1, 3, 1.2);

  let last = NaN;
  function draw(zb) {
    if (Math.abs(zb - last) < 0.01) return;
    last = zb;
    const top = zb + BH, z0 = Math.max(zb, WAT);
    put(bk, prism(P, front, br, bi, z0, top));
    handle.setAttribute("d", open([P(22, 22, top - 1), P(22, 22, top + 8), P(42, 22, top + 8), P(42, 22, top - 1)]));
    const m = [];
    for (const x of [20, 26, 32, 38, 44]) m.push(seg(P(x, BY1, z0 + 1), P(x, BY1, top - 2)));
    mesh.setAttribute("d", m.join(""));
    const a = clamp((UP - zb) / (UP - DOWN), 0, 1), d = [];
    for (const k of [1, 2]) {
      const e = Math.min(1 + k * 4 * a, 7.5);
      d.push(open(ringAt(P, run(rrect(BX0 - e, BY0 - e, BX1 + e, BY1 + e, 3 + e, 6), back), WAT)));
    }
    rip.setAttribute("d", a > 0.25 ? d.join("") : "");
  }

  const s = spring(REST);
  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(s.x); return mv; });
  bag.add(B.unregister);

  const yTop = P(32, 22, UP + BH)[1], yBot = P(32, 22, DOWN)[1];
  let act = null;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -10 || x > X1 + 10 || y < -14 || y > Y1 + 10) return leave();
    const t = clamp((sy - yTop) / (yBot - yTop), 0, 1);
    s.t = lerp(UP, lerp(UP, DOWN, reach), t);
    if (act !== true) { bk.sil.classList.add("hi"); led.setAttribute("class", "dot off"); act = true; }
    read.textContent = Math.round(lerp(25, 80, (UP - s.t) / (UP - DOWN))) + "kHz";
    B.wake();
  }
  function leave() {
    s.t = REST;
    if (act !== false) { bk.sil.classList.remove("hi"); led.setAttribute("class", "dot"); act = false; }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "ultrasoniccleaner",
  means: "An ultrasonic cleaner: the wire basket lowers into the bath as the pointer goes down, and ripples spread around it.",
  rules: [1, 3, 5, 6],
  range: [0.3, 1, 1],
  tour: [[196, 131], [200, 175], [200, 215], null],
  mount,
});
