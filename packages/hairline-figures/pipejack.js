/**
 * Pipe jacking rig: a shaft pit's floor with the earth wall at its far end,
 * a reaction block at the near end, and between them a concrete pipe on its
 * bed, driven by two hydraulic jacks through a thrust collar. The nearer the
 * pointer comes to the earth wall, the farther the jacks push the pipe into
 * it, on a spring: the rams run out and less pipe shows. At rest the pipe
 * stands a little way in, bright. The slider is the jacks' stroke.
 *
 * The pattern: a part following the pointer (spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 10, PZ = 15, WY = -4, R0 = 30, REST = 6, JX = 16, JZ = 12, BY = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-26, -16, 0], [26, 54, 0], [26, -16, 0], [-26, 54, 0], [-26, -16, 40], [26, -16, 40], [0, 54, 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ring = (x, z, r, y, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x + r * Math.cos(a), y, z + r * Math.sin(a)); });
  const cyl = (el, x, z, r, ya, yb) => {
    el.sil.setAttribute("d", poly(hull(ring(x, z, r, ya).concat(ring(x, z, r, yb)))));
    el.cr.setAttribute("d", poly(ring(x, z, Math.max(0.6, r - 1), yb)));
  };
  const part = (cls = "sil") => { const gg = mk("g", {}, g); return { sil: mk("path", { class: cls }, gg), cr: mk("path", { class: "nf lo" }, gg) }; };

  block(-26, -16, 26, WY, 4, 1.5, 0, 40);                                      // the earth wall
  mk("path", { class: "nf lo", d: poly(ring(0, PZ, R + 1.5, WY)) }, g);         // the bore's mouth
  block(-20, WY, 20, BY, 3, 1.5, 0, 4);                                        // the pit floor
  mk("path", { class: "nf lo", d: seg(P(-6, WY + 2, 4), P(-6, BY - 2, 4)) + seg(P(6, WY + 2, 4), P(6, BY - 2, 4)) }, g); // the bed's rails
  const farRod = part(), farJack = part();
  const pipe = part("sil hi"), collar = part(), bore = mk("path", { class: "nf lo" }, g);
  const nearRod = part(), nearJack = part();
  block(-22, BY, 22, BY + 5, 2, 1, 0, 19);                                    // the reaction block

  const push = spring(REST);
  let last = NaN;
  function draw(p) {
    if (p === last) return;
    last = p;
    const rear = R0 - p;
    cyl(pipe, 0, PZ, R, WY, rear);
    bore.setAttribute("d", poly(ring(0, PZ, R - 3, rear + 4)));
    cyl(collar, 0, PZ, R + 1.5, rear, rear + 4);
    for (const [x, rod, jack] of [[-JX, farRod, farJack], [JX, nearRod, nearJack]]) {
      cyl(rod, x, JZ, 1.6, rear + 2, BY - 10);
      cyl(jack, x, JZ, 3.2, BY - 12, BY);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(push, dt); draw(push.x); return m; });
  bag.add(B.unregister);

  function aim(pt) {
    const [x, y] = unproj(C, pt[0], pt[1], 0);
    if (x < -44 || x > 44 || y < -40 || y > 70) return leave();
    const t = clamp((BY - y) / (BY - WY + 10), 0, 1);
    push.t = 1 + t * (max - 1);
    read.textContent = (push.t / 8).toFixed(1) + " m";
    B.wake();
  }
  function leave() { push.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (push.t > REST) push.t = Math.min(push.t, max); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pipejack",
  means: "A pipe jacking rig in a shaft pit: the nearer the pointer comes to the earth wall, the farther the jacks push the pipe into it.",
  rules: [1, 3, 5, 8],
  range: [14, 20, 26],
  tour: [[150, 190], [200, 160], [232, 138], null],
  mount,
});
