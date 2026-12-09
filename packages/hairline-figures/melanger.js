/**
 * Melanger: a stone chocolate grinder. A granite drum stands on the motor
 * housing, two granite rollers lie in it on a crossbar with a tension knob.
 * The pointer's place across the machine is the speed: the drum turns under
 * the rollers to that setting, its lugs travelling round the rim. At rest the
 * drum sits at a slow setting and the lead lug is bright. The slider is the
 * top speed.
 *
 * The pattern: a continuous value on a spring; the hit is the screen x of the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RB = 42, RD = 36, Z0 = 16, Z1 = 32, NL = 8, RR = 9, ZC = Z1 + 4, REST = 0.35;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, 66]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-RB, -RB, RB, RB, 10, 2);
  put(solid(g), prism(P, front, br, bi, 0, Z0));
  const drum = solid(g);
  put(drum, prism(P, front, disc(0, 0, RD), disc(0, 0, RD - 3), Z0, Z1));
  const lugs = Array.from({ length: NL }, (_, i) => flatDot(g, C, 1.3, i === 0 ? "dot" : "dot off"));

  /** A roller lying along x, from x0 to x1, its end facing the viewer drawn as the crease. */
  function roller(x0, x1) {
    const ring = (x) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      return P(x, RR * Math.cos(t), ZC + RR * Math.sin(t));
    });
    put(solid(g), { sil: poly(hull(ring(x0).concat(ring(x1)))), crease: poly(ring(x1)) });
  }
  const rod = (x) => mk("path", { d: seg(P(x, 0, 58), P(x, 0, ZC)), class: "nf" }, g);
  rod(-15); roller(-24, -6);
  put(solid(g), prism(P, front, disc(0, 0, 3.2, 20), disc(0, 0, 2.2, 20), Z1, 58));
  rod(15); roller(6, 24);
  const [xr, xi] = rings(-22, -3.5, 22, 3.5, 2, 0.9);
  put(solid(g), prism(P, front, xr, xi, 58, 62));
  put(solid(g), prism(P, front, disc(0, 0, 4.5, 24), disc(0, 0, 3.3, 24), 62, 67));

  const rpm = spring(REST * top);
  let last = NaN, over = false;
  function draw() {
    if (rpm.x === last) return;
    last = rpm.x;
    const th = (rpm.x / 90) * Math.PI;
    lugs.forEach((d, i) => {
      const a = th + (i / NL) * Math.PI * 2;
      place(d, P((RD - 1.5) * Math.cos(a), (RD - 1.5) * Math.sin(a), Z1));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(rpm, dt); draw(); return m; });
  bag.add(B.unregister);

  const xl = P(-RB, RB, 0)[0], xR = P(RB, -RB, 0)[0];
  function set(on, f) {
    over = on;
    rpm.t = on ? f * top : REST * top;
    drum.sil.classList.toggle("hi", on);
    lugs[0].setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(rpm.t)} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) > RB + 40) return over && set(false);
      set(true, clamp((p[0] - xl) / (xR - xl), 0, 1));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return { set: (v) => { top = v; set(over, rpm.t / (top || 1)); }, destroy: bag.dispose };
}

hairline({
  name: "melanger",
  means: "A stone chocolate grinder: the granite drum turns under its rollers to the speed the pointer sets across it.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 240],
  tour: [[110, 195], [290, 195], [200, 140], null],
  mount,
});
