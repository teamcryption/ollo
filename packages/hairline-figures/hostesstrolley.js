/**
 * Hostess trolley: a heated cabinet on four casters, a tray top and a push
 * rail. Its door is hinged on the left of the front face. The pointer is
 * where the door swings to: it opens toward the pointer on a spring, clamped
 * between shut and wide, and lights up. At rest the door stands ajar with its
 * handle bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on one hinge; the hit is on the floor plane.
 */
const {
  Cam, clamp, fit, facing, fillet, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -40, X1 = 40, Y0 = -20, Y1 = 20, ZB = 10, ZT = 58, HX = -36, W = 40, D0 = 14, D1 = 54;
const REST = 0.42, MAX = 1.85;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[X0 - 3, Y0 - 3, 0], [X1 + 8, Y1 + 3, 0], [X0 - 3, Y0 - 3, ZT + 16], [X1 + 8, Y0, ZT + 16],
    [HX + W * Math.cos(MAX), Y1 + W * Math.sin(MAX), 0], [HX + W * Math.cos(0.9), Y1 + W * Math.sin(0.9), 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // casters and legs
  const legs = [];
  for (const [x, y] of [[X0 + 5, Y0 + 5], [X1 - 5, Y0 + 5], [X0 + 5, Y1 - 5], [X1 - 5, Y1 - 5]]) {
    legs.push(seg(P(x, y, ZB), P(x, y, 3)));
    place(flatDot(g, C, 2.2, "dot off"), P(x, y, 0));
  }
  mk("path", { class: "nf sil", d: legs.join("") }, g);
  const [br, bi] = rings(X0, Y0, X1, Y1, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, ZB, ZT));
  const [tr, ti] = rings(X0 - 3, Y0 - 3, X1 + 3, Y1 + 3, 4, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZT, ZT + 3));
  // the push rail at the right end
  mk("path", { class: "nf sil", d: seg(P(X1 + 6, -14, ZT + 3), P(X1 + 6, -14, ZT + 14)) + seg(P(X1 + 6, 14, ZT + 3), P(X1 + 6, 14, ZT + 14)) + seg(P(X1 + 6, -16, ZT + 14), P(X1 + 6, 16, ZT + 14)) }, g);
  // the doorway and its shelf, then the door in front of it
  mk("path", { class: "nf lo", d: poly(fillet([P(HX, Y1, D0), P(HX + W, Y1, D0), P(HX + W, Y1, D1), P(HX, Y1, D1)], [1.5, 1.5, 1.5, 1.5])) }, g);
  mk("path", { class: "nf lo", d: seg(P(HX + 2, Y1, 34), P(HX + W - 2, Y1, 34)) }, g);
  const door = mk("path", { class: "sil" }, g);
  const rim = mk("path", { class: "nf lo" }, g);
  const knob = mk("circle", { r: 2, class: "dot" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), at = (d, z) => P(HX + d * c, Y1 + 0.6 + d * s, z);
    door.setAttribute("d", poly(fillet([at(0, D0), at(W, D0), at(W, D1), at(0, D1)], [2, 2, 2, 2])));
    rim.setAttribute("d", poly(fillet([at(3, D0 + 3), at(W - 3, D0 + 3), at(W - 3, D1 - 3), at(3, D1 - 3)], [1.5, 1.5, 1.5, 1.5])));
    place(knob, at(W - 6, 34));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    sp.t = aim ?? REST;
    door.classList.toggle("hi", aim != null);
    knob.setAttribute("class", aim != null ? "dot m" : "dot");
    read.textContent = aim != null ? Math.round((aim * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) > 115) return retarget(null);
      retarget(clamp(y < Y1 ? 0.05 : Math.atan2(y - Y1, x - HX), 0.05, MAX));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hostesstrolley",
  means: "A hostess trolley on casters: its cabinet door swings open toward the pointer, from shut to wide.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[143, 254], [67, 244], [60, 199], null],
  mount,
});
