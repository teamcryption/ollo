/**
 * Ink balls: a leather ink ball, a domed pad gathered under a turned wooden
 * handle with a knob, over a locked-up forme of type sorts in its chase. The
 * pointer is where to ink: the ball glides there on a spring and presses down,
 * and the sorts under the pad sink a little, most in the middle. At rest the
 * ball hangs lifted over the forme, bright. The slider is the press, in units.
 *
 * The pattern: a continuous aim (terrain's spring) with a falloff field; the
 * hit is on the plane of the sorts' resting tops, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 7, NY = 5, CW = 10.8, CH = 11.2, X0 = -NX * CW / 2, Y0 = -NY * CH / 2, TZ = 11, PR = 14;
const REST = [-10, 4], LIFT = 22;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const fall = (u) => (u <= 0.4 ? 1 : u <= 1 ? 1 - (u - 0.4) / 0.6 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let press = value, over = null;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-46, -36, 0], [46, 36, 0], [46, -36, 0], [-46, 36, 0], [-30, -22, TZ + LIFT + 32], [30, -22, TZ + LIFT + 32]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // the bed, the far rails of the chase, the sorts far to near, the near rails
  block(-46, -36, 46, 36, 4, 1.6, 0, 5);
  block(-44, -34, 44, -30, 1.5, 0.6, 5, 9);
  block(-44, -30, -40, 30, 1.5, 0.6, 5, 9);
  const sorts = [];
  for (let s = 0; s < NX + NY - 1; s++) for (let i = 0; i < NX; i++) {
    const j = s - i;
    if (j < 0 || j >= NY) continue;
    const x0 = X0 + i * CW + 0.5, y0 = Y0 + j * CH + 0.5, x1 = x0 + CW - 1, y1 = y0 + CH - 1;
    const [o, n] = rings(x0, y0, x1, y1, 1.2, 0.8);
    sorts.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, o, n, el: solid(g), sp: spring(0, { eps: 0.01 }), drawn: NaN });
  }
  block(40, -30, 44, 30, 1.5, 0.6, 5, 9);
  block(-44, 30, 44, 34, 1.5, 0.6, 5, 9);
  const pad = mk("path", { class: "sil hi" }, g), gather = mk("path", { class: "nf lo" }, g);
  const handle = solid(g), knob = solid(g);

  const bx = spring(REST[0]), by = spring(REST[1]), bz = spring(TZ + LIFT);
  let drawn = "";
  function drawBall() {
    const x = bx.x, y = by.x, z = bz.x, key = [x, y, z].map((v) => v.toFixed(2)).join();
    if (key === drawn) return;
    drawn = key;
    const pts = [];
    for (const [r, dz] of [[PR - 1, 0], [PR, 2], [PR - 1.5, 7], [10, 11], [5, 13]]) pts.push(...ringAt(P, disc(x, y, r), z + dz));
    pad.setAttribute("d", poly(hull(pts)));
    gather.setAttribute("d", open(ringAt(P, run(disc(x, y, PR - 1.6), front), z + 6)));
    put(handle, prism(P, front, disc(x, y, 2.8, 20), disc(x, y, 2, 20), z + 12, z + 27));
    put(knob, prism(P, front, disc(x, y, 4.6, 24), disc(x, y, 3.4, 24), z + 27, z + 32));
  }
  function drawSort(s) {
    const d = clamp(s.sp.x, 0, 3);
    if (d === s.drawn) return;
    s.drawn = d;
    put(s.el, prism(P, front, s.o, s.n, 5, TZ - d));
  }
  const B = register(stage, (dt) => {
    let m = stepS(bx, dt) | stepS(by, dt) | stepS(bz, dt);
    for (const s of sorts) { if (stepS(s.sp, dt)) m = true; drawSort(s); }
    drawBall();
    return !!m;
  });
  bag.add(B.unregister);

  function retarget() {
    const tx = over ? clamp(over[0], X0 + 6, -X0 - 6) : REST[0], ty = over ? clamp(over[1], Y0 + 6, -Y0 - 6) : REST[1];
    bx.t = tx; by.t = ty;
    let n = 0, deep = 0;
    for (const s of sorts) {
      const u = Math.hypot(s.cx - tx, s.cy - ty) / PR;
      s.sp.t = over ? press * fall(u) : 0;
      if (over && u < 1) { n++; deep = Math.max(deep, s.sp.t); }
    }
    bz.t = over ? TZ - deep : TZ + LIFT;
    read.textContent = over ? n + " sorts" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], TZ); over = Math.abs(x) < 46 && Math.abs(y) < 36 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  drawBall();
  for (const s of sorts) drawSort(s);
  retarget();
  return { set: (v) => { press = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "inkballs",
  means: "A leather ink ball over a forme of type: it glides to the pointer and presses down, the sorts under the pad sinking.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1.4, 2.4],
  tour: [[233, 204], [177, 146], [223, 246], null],
  mount,
});
