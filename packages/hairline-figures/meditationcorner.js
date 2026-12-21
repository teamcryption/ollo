/**
 * Meditation corner: a room corner, two low walls with a window, a potted
 * plant, a mat on the floor with a round cushion on it and a singing bowl
 * beside it, and three breath rings drawn round the cushion. The pointer is
 * the breath: near the cushion the rings swell wide, a slow deep breath;
 * further away they draw in close. At rest the rings sit half way and the
 * cushion is bright. The slider is how wide the breath can go.
 *
 * The pattern: a continuous answer (a spring per ring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 50, CY = 47, MZ = 4.6, F = [0.72, 0.86, 1], REST = 19;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [90, 0, 0], [90, 80, 0], [0, 80, 0], [0, 0, 50], [90, 0, 50], [0, 80, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const blob = (par, x, y, layers, cls = "") => mk("path", { class: cls, d: poly(hull([].concat(...layers.map(([r, z]) => ringAt(P, disc(x, y, r, 32), z))))) }, par);

  // the floor and two walls; a window in the back wall, a shelf on the side wall
  box(g, 0, 0, 90, 80, 0, 3, 3, 1.2);
  const wy = box(g, 0, 0, 90, 4, 3, 50, 1.5, 0.6);
  const win = [[50, 4, 20], [76, 4, 20], [76, 4, 42], [50, 4, 42]].map((p) => P(...p));
  mk("path", { class: "nf lo", d: poly(win) + seg(P(63, 4, 20), P(63, 4, 42)) + seg(P(50, 4, 31), P(76, 4, 31)) }, wy.g);
  box(g, 48, 4, 78, 7, 18, 19.5, 0.8, 0.3);
  box(g, 0, 4, 4, 80, 3, 50, 1.5, 0.6);
  box(g, 4, 40, 9, 64, 26, 27.5, 0.8, 0.3);
  blob(g, 6.5, 50, [[2, 27.5], [2.4, 31], [1.6, 33]]);
  // the plant in its pot, in the corner
  put(solid(g), prism(P, front, disc(16, 16, 6, 32), disc(16, 16, 5, 32), 3, 15));
  blob(g, 15, 15, [[4, 15], [8, 22], [7.5, 30], [3, 35]], "sil");
  // the mat
  box(g, 18, 18, 84, 76, 3, MZ, 3, 1.2);
  // the breath rings, under the cushion
  const rg = F.map((_, i) => mk("path", { class: i === 2 ? "nf" : "nf lo" }, g));
  // the cushion: a round, plump zafu
  const cush = blob(g, CX, CY, [[12.5, MZ], [14, MZ + 4], [13, MZ + 8], [9.5, MZ + 10]]);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(CX, CY, 13.6, 40), MZ + 4.8)) }, g);
  // the singing bowl beside it
  blob(g, 76, 66, [[2.6, MZ], [4.6, MZ + 3], [5, MZ + 4.6]]);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(76, 66, 4.2, 24), MZ + 4.6)) }, g);

  const sps = F.map((f) => spring(REST * f));
  const last = F.map(() => NaN);
  const B = register(stage, (dt) => {
    let m = false;
    sps.forEach((sp, i) => {
      if (stepS(sp, dt)) m = true;
      if (!(Math.abs(sp.x - last[i]) <= 1e-3)) { last[i] = sp.x; rg[i].setAttribute("d", poly(ringAt(P, disc(CX, CY, sp.x, 56), MZ + 0.1))); }
    });
    return m;
  });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > 94 || y < -4 || y > 84) return leave();
    const t = clamp((Math.hypot(x - CX, y - CY) - 12) / 34, 0, 1);
    const r = lerp(21 + 8 * wide, 16, t);
    sps.forEach((sp, i) => { sp.t = r * F[i]; });
    cush.classList.remove("hi");
    rg[2].classList.add("hi");
    read.textContent = Math.round(lerp(4, 12, t)) + "/min";
    B.wake();
  }
  function leave() {
    sps.forEach((sp, i) => { sp.t = REST * F[i]; });
    cush.classList.add("hi");
    rg[2].classList.remove("hi");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "meditationcorner",
  means: "A meditation corner: breath rings round the cushion swell wide as the pointer comes near and draw in as it moves away.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[199, 236], [160, 205], [120, 214], null],
  mount,
});
