/**
 * Smudge pot: an orchard heater, a squat fuel bowl on a short collar with a
 * tall stack and a cap ring. The pointer is the frost coming in: the flame at
 * the top of the stack grows on a spring as the pointer nears and sinks back
 * when it leaves. At rest a small flame burns, bright. The read-out is the
 * flame's temperature. The slider is how tall the flame may reach.
 *
 * The pattern: a continuous falloff (terrain's spring, on one height); the hit
 * is on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 32, ZB = 18, ZS = 62, RS = 5, REACH = 130, F0 = 9, F1 = 40;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, ZS + 4 + F1], [-RB, RB, ZS + 4 + F1]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 64), circ(RB - 2, 64), 0, ZB));
  put(solid(g), prism(P, front, circ(RB - 4, 56), circ(RB - 6, 56), ZB, ZB + 4));
  put(solid(g), prism(P, front, circ(10, 40), circ(8.6, 40), ZB + 4, ZB + 8));
  put(solid(g), prism(P, front, circ(RS, 28), null, ZB + 8, ZS));
  put(solid(g), prism(P, front, circ(RS + 2.5, 32), circ(RS + 1.2, 32), ZS, ZS + 3));
  const flame = mk("path", { class: "hi" }, g), core = mk("path", { class: "nf lo" }, g);
  let scale = value;
  const h = spring(F0, {});
  let drawn = NaN, near = 0;

  /** A teardrop standing on the stack, in the plane that faces the viewer. */
  function drop(ht, w, z0) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, r = w * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 1.1);
      pts.push([t, r]);
    }
    const side = (sg) => pts.map(([t, r]) => P((sg * r) / Math.SQRT2, (-sg * r) / Math.SQRT2, z0 + t * ht));
    return poly(side(1).concat(side(-1).reverse()));
  }

  function draw() {
    if (Math.abs(h.x - drawn) < 1e-3) return;
    drawn = h.x;
    const w = 3.4 + h.x * 0.16;
    flame.setAttribute("d", drop(h.x, w, ZS + 3));
    core.setAttribute("d", drop(h.x * 0.5, w * 0.45, ZS + 3.6));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    h.t = F0 + (F1 - F0) * scale * near;
    read.textContent = near > 0 ? Math.round(480 + 520 * near * scale) + "°C" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      near = r > REACH ? 0 : clamp(1 - (r - RB) / (REACH - RB), 0.09, 1);
      retarget();
    },
    leave: () => { near = 0; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { scale = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "smudgepot",
  means: "An orchard smudge pot: the flame at the top of its stack grows as the pointer nears and sinks when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 286], [130, 250], [280, 250], null],
  mount,
});
