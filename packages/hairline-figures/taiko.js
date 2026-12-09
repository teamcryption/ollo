/**
 * Taiko: one barrel drum lying on its side in a low cradle, its bulging
 * body between two heads, and one bachi stick held above the near head on a
 * pivot. The pointer is the player's intent: the nearer it comes to the
 * head, the further the stick swings down, until it rests on the skin, on a
 * spring. The stick stays bright. At rest it is raised, ready. The slider is
 * how far the stick may swing.
 *
 * The pattern: one continuous value from the pointer's distance to a fixed
 * screen point, the head's rest centre, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 30, RE = 23, RM = 27, ZC = 34, PV = [76, -4, 44], SL = 46, UP = 58, HIT = -5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-L, -RM, 0], [L, RM, 0], [-L, 0, ZC + RM], [PV[0] + 4, PV[1], PV[2] + SL * Math.sin(rad(UP)) + 4], [PV[0] - SL, PV[1], PV[2]]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ring = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });

  // the cradle, the barrel, the near head with its rim of tacks, the stick last
  for (const x of [-16, 16]) { const [o, i] = rings(x - 4, -20, x + 4, 20, 2, 0.8); put(solid(g), prism(P, front, o, i, 0, ZC - RM + 6)); }
  mk("path", { class: "sil", d: poly(hull(ring(-L, RE).concat(ring(-L / 2, RM - 1), ring(0, RM), ring(L / 2, RM - 1), ring(L, RE)))) }, g);
  const head = mk("path", { class: "nf", d: poly(ring(L, RE)) + poly(ring(L, RE - 2.4)) }, g);
  mk("path", { class: "nf lo", d: [-1, 1].map((s) => "M" + Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (0.25 + i / 24); return P(s * (L / 2), RM * Math.cos(t) - 0.6 * Math.cos(t), ZC + (RM - 0.6) * Math.sin(t)).join(","); }).join("L")).join("") }, g);
  const stick = mk("path", { class: "sil hi" }, g), knob = mk("path", { class: "nf lo" }, g);
  const a = spring(UP, { eps: 0.05 });
  let drawn = NaN, over = null;

  function draw() {
    if (a.x === drawn) return;
    drawn = a.x;
    const t = rad(a.x), d = [-Math.cos(t), 0, Math.sin(t)], u = [0, 1, 0], v = [d[2], 0, -d[0]];
    const cyl = (off, r) => Array.from({ length: 20 }, (_, i) => {
      const s = (i / 20) * Math.PI * 2, q = (j) => PV[j] + d[j] * off + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j]);
      return P(q(0), q(1), q(2));
    });
    stick.setAttribute("d", poly(hull(cyl(0, 2.2).concat(cyl(SL, 1.5)))));
    knob.setAttribute("d", poly(cyl(-0.2, 2.2)));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  // the stick's tip lands on the head's skin, which is a plane at x = L; HIT is the angle that reaches it
  const H = P(L, 0, ZC), box = 150;
  function retarget() {
    const near = over == null ? 0 : clamp(1 - (over - 20) / (box - 20), 0, 1);
    a.t = lerp(UP, HIT, near * reach);
    const struck = near * reach > 0.97;
    head.setAttribute("class", struck ? "nf hi" : "nf"); stick.setAttribute("class", struck ? "sil" : "sil hi");
    read.textContent = over == null ? "rest" : Math.round(a.t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const d = Math.hypot(p[0] - H[0], p[1] - H[1]); over = d < box ? d : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over != null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "taiko",
  means: "A barrel drum and its stick: the nearer the pointer comes to the head, the further the stick swings down onto it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[300, 150], [260, 180], [205, 177], null],
  mount,
});
