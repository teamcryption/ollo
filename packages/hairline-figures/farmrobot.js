/**
 * Farm robot: a raised crop bed with three rows of cabbages, weeds between
 * them, and a wheeled gantry robot straddling the bed with a picker head on
 * its beam. The pointer is where the robot should work: the gantry rolls
 * along the bed to it, the head slides across to the nearest row and drops,
 * and every weed behind the gantry is plucked. At rest the gantry stands
 * halfway, head bright. The slider is how fast it follows.
 *
 * The pattern: a continuous aim (spotlights' spring, along a bed); the hit is
 * on the bed's top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, D = 54, TOP = 8, ROWS = [11, 27, 43], BEAM = 40, REST = [58, 27];
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-4, -10, 0], [L + 4, D + 10, 0], [L + 4, -10, 0], [-4, D + 10, 0], [10, -10, BEAM + 6], [L - 10, D + 10, BEAM + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, L, D, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, TOP));
  // furrows, then crops and weeds, far to near
  mk("path", { class: "nf lo", d: ROWS.map((y) => seg(P(5, y, TOP), P(L - 5, y, TOP))).join("") }, g);
  const weeds = [];
  ROWS.forEach((y, r) => {
    for (let i = 0; i < 8; i++) put(solid(g), prism(P, front, disc(10 + i * 14, y, 4), disc(10 + i * 14, y, 2.6), TOP, TOP + 4 + ((i + r) % 3)));
    for (let i = 0; i < 7; i++) {
      const x = 17 + i * 14, dot = mk("circle", { r: 1.8, class: "dot m" }, g), [sx, sy] = P(x, y + ((i + r) % 2 ? 3 : -3), TOP);
      dot.setAttribute("cx", sx); dot.setAttribute("cy", sy);
      weeds.push({ x, dot, on: true });
    }
  });
  // the gantry: far leg, head, near leg, beam
  const gg = mk("g", {}, g);
  const farW = solid(gg), farL = solid(gg), rod = mk("path", { class: "nf" }, gg), car = solid(gg), grip = solid(gg), nearW = solid(gg), nearL = solid(gg), beam = solid(gg);
  grip.sil.classList.add("hi");
  const sk = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const gx = spring(REST[0], sk), hy = spring(REST[1], sk), gz = spring(20, sk);
  let last = "", over = null;

  function draw() {
    const key = [gx.x, hy.x, gz.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = gx.x, y = hy.x, z = gz.x;
    const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); };
    box(farW, x - 7, -10, x + 7, -4, 0, 6, 3, 1);
    box(farL, x - 3, -9, x + 3, -5, 6, BEAM, 1.5, 0.6);
    box(car, x - 5, y - 4, x + 5, y + 4, BEAM - 8, BEAM, 2, 0.8);
    rod.setAttribute("d", seg(P(x, y, BEAM - 8), P(x, y, z)));
    put(grip, prism(P, front, disc(x, y, 3.2), disc(x, y, 2), z - 4, z));
    box(nearW, x - 7, D + 4, x + 7, D + 10, 0, 6, 3, 1);
    box(nearL, x - 3, D + 5, x + 3, D + 9, 6, BEAM, 1.5, 0.6);
    box(beam, x - 4.5, -11, x + 4.5, D + 11, BEAM, BEAM + 6, 2, 0.8);
    let left = 0;
    for (const w of weeds) {
      const on = w.x > x;
      if (on !== w.on) { w.on = on; w.dot.setAttribute("class", on ? "dot m" : "dot off"); }
      if (on) left++;
    }
    read.textContent = over ? "weeds " + left : "rest";
  }

  const B = register(stage, (dt) => { const a = stepS(gx, dt), b = stepS(hy, dt), c = stepS(gz, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    gx.t = clamp(x, 10, L - 10);
    hy.t = over ? ROWS.reduce((m, r) => (Math.abs(r - y) < Math.abs(m - y) ? r : m), ROWS[0]) : REST[1];
    gz.t = over ? TOP + 6 : 20;
    last = "";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      over = x < -8 || x > L + 8 || y < -14 || y > D + 14 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { gx.k = hy.k = gz.k = 100 * v; gx.c = hy.c = gz.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "farmrobot",
  means: "A gantry robot over crop rows: it rolls to the pointer, drops its picker on the nearest row, and plucks the weeds it passes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 170], [242, 210], [200, 230], null],
  mount,
});
