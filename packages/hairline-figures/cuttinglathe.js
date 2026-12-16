/**
 * Record cutting lathe: a heavy plinth with a platter and a blank disc, a
 * post at the side and a rail over the disc carrying the cutter head. The
 * pointer over the disc is where the groove is cut: the cutter rides the rail
 * to that radius and lowers onto the disc, and the disc turns as the cutter
 * tracks inward. At rest the cutter is raised near the rim, bright. The
 * slider is the speed in rpm.
 *
 * The pattern: a continuous input on springs; the hit is on the disc's top
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PC = -12, R = 34, ZT = 15.2, RAIL = 46, UP = 32, DOWN = 17.8, R0 = 24;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rpm = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-56, -40, 0], [56, 40, 0], [56, -40, 0], [-56, 40, 0], [46, 0, RAIL + 4], [PC + 8, 0, RAIL + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-56, -40, 56, 40, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 10));
  put(solid(g), prism(P, front, disc(PC, 0, R, 64), disc(PC, 0, R - 1.6, 64), 10, 14));
  put(solid(g), prism(P, front, disc(PC, 0, R - 2, 64), disc(PC, 0, R - 3.2, 64), 14, ZT));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(PC, 0, 9, 40), ZT + 0.1)) + poly(ringAt(P, disc(PC, 0, 26, 56), ZT + 0.1)) }, g);
  const mark = flatDot(g, C, 1.4, "dot m");
  put(solid(g), prism(P, front, disc(PC, 0, 1.4, 12), null, ZT, ZT + 3));
  const rod = solid(g), tip = mk("path", {}, g), house = solid(g);
  const [rr, ri] = rings(PC + 4, -2.5, 46, 2.5, 1.5, 0.6);
  put(solid(g), prism(P, front, rr, ri, RAIL, RAIL + 4));
  const car = solid(g);
  const [pr, pi] = rings(40, -7, 52, 7, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 10, RAIL + 6));
  const cx = spring(PC + R0, { k: 100, c: 18 }), cz = spring(UP, { k: 100, c: 18 }), spin = spring(0.9, { k: 100, c: 18 });
  let drawn = "";

  function draw() {
    const key = cx.x.toFixed(2) + cz.x.toFixed(2) + spin.x.toFixed(3);
    if (key === drawn) return;
    drawn = key;
    const x = cx.x, z = cz.x;
    put(rod, prism(P, front, disc(x, 0, 2.6, 20), disc(x, 0, 1.8, 20), z, RAIL - 8));
    tip.setAttribute("d", poly(hull(ringAt(P, disc(x, 0, 2.6, 16), z).concat([P(x, 0, z - 2.5)]))));
    put(house, prism(P, front, disc(x, 0, 4.2, 24), disc(x, 0, 3.2, 24), RAIL - 10, RAIL - 1));
    put(car, prism(P, front, ...rings(x - 6, -5, x + 6, 5, 2, 0.8), RAIL - 2, RAIL + 6));
    place(mark, P(PC + 6 * Math.cos(spin.x), 6 * Math.sin(spin.x), ZT + 0.1));
  }

  const B = register(stage, (dt) => { const a = stepS(cx, dt), b = stepS(cz, dt), c = stepS(spin, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const r = over == null ? R0 : over;
    cx.t = PC + r;
    cz.t = over == null ? UP : DOWN;
    spin.t = 0.9 + (R0 - r) * 0.22 * (rpm / 33);
    rod.sil.classList.add("hi");
    read.textContent = over == null ? "rest" : Math.round(rpm) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT), r = Math.hypot(x - PC, y);
      over = r > R + 4 ? null : clamp(r, 11, 30);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { rpm = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "cuttinglathe",
  means: "A record cutting lathe: the cutter head rides its rail to the pointer's radius and lowers onto the disc, which turns beneath it.",
  rules: [1, 3, 5, 8],
  range: [33, 45, 78],
  tour: [[133, 117], [200, 162], [232, 166], null],
  mount,
});
