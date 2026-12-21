/**
 * Car wash tunnel: a car on the conveyor under a gantry, a tall brush roller
 * standing either side and one across the top. The pointer's place along the
 * tunnel sets where the car stands, on a spring; the rollers turn as it moves
 * and splay out from it, the nearer the more. At rest the car waits at the
 * entrance, the top roller bright.
 *
 * The pattern: one part following a continuous input (spring), others giving way by distance.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 26, W = 12, GX = 0, REST = -52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-86, -34, 0], [86, 34, 0], [-86, 34, 0], [86, -34, 0], [GX, -32, 50], [GX, 32, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-86, -34, 86, 34, 8, 2);
  put(solid(g), prism(P, front, br, bi, -3, 0));
  for (const y of [-6, 6]) mk("path", { class: "lo nf", d: open([P(-80, y, 0), P(80, y, 0)]) }, g);
  const [pr, pi] = rings(GX - 3, -33, GX + 3, -27, 1.5, 0.7);
  put(solid(g), prism(P, front, pr, pi, 0, 46));
  const back = mk("g", {}, g), carG = mk("g", {}, g), fore = mk("g", {}, g);
  // a roller: a standing cylinder with bristle lines that turn with the car
  function roller(parent) { return { s: solid(parent), lines: [0, 1, 2].map(() => mk("path", { class: "lo nf" }, parent)) }; }
  const sides = [roller(back), roller(fore)];
  const [qr, qi] = rings(GX - 3, 27, GX + 3, 33, 1.5, 0.7);
  put(solid(fore), prism(P, front, qr, qi, 0, 46));
  const beam = solid(fore);
  const [mr, mi] = rings(GX - 4, -34, GX + 4, 34, 2, 1);
  put(beam, prism(P, front, mr, mi, 46, 51));
  const topR = mk("path", { class: "sil hi" }, fore), topLines = [0, 1, 2].map(() => mk("path", { class: "lo nf" }, fore));

  const fw = [0, 1].map(() => mk("path", {}, carG)), body = solid(carG), cab = solid(carG), nw = [0, 1].map(() => mk("path", {}, carG));
  const B0 = rings(-L, -W, L, W, 6, 2);
  const ft = rrect(-L * 0.55, -W + 1, L * 0.3, W - 1, 5, 4), tp = rrect(-L * 0.42, -W + 3, L * 0.12, W - 3, 4, 4), ti = rrect(-L * 0.42 + 1.2, -W + 4.2, L * 0.12 - 1.2, W - 4.2, 3, 4);
  const sh = (ring, dx) => ring.map((q) => ({ ...q, u: q.u + dx }));

  const sp = spring(REST);
  let last = NaN;
  function draw(cx) {
    if (cx === last) return;
    last = cx;
    put(body, prism(P, front, sh(B0[0], cx), sh(B0[1], cx), 4, 12));
    put(cab, { sil: poly(hull(ringAt(P, sh(ft, cx), 12).concat(ringAt(P, sh(tp, cx), 21)))), crease: open(ringAt(P, run(sh(ti, cx), front), 21)) });
    [-1, 1].forEach((side) => [-L * 0.6, L * 0.6].forEach((wx, j) => {
      const pts = [];
      for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; pts.push(P(cx + wx + 4.5 * Math.cos(t), side * (W + 0.3), 4.5 + 4.5 * Math.sin(t))); }
      (side > 0 ? nw : fw)[j].setAttribute("d", poly(pts));
    }));
    const near = Math.exp(-(((cx - GX) / 30) ** 2)), phase = cx * 0.12;
    sides.forEach((r, k) => {
      const sy = k ? 1 : -1, y = sy * (17 + 6 * near), [a, b] = rings(GX - 6, y - 6, GX + 6, y + 6, 6, 1.2);
      put(r.s, prism(P, front, a, b, 0, 40));
      r.lines.forEach((ln, i) => {
        const t = phase * sy + (i * Math.PI) / 1.5, u = Math.cos(t) * 6, v = Math.sin(t) * 6;
        const vis = Math.sin(t + Math.PI / 4) * sy > -0.2;
        ln.setAttribute("d", vis ? open([P(GX + u, y + v, 3), P(GX + u, y + v, 37)]) : "");
      });
    });
    const tz = 32 + 8 * near, pts = [];
    for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(GX + 6 * Math.cos(t), -26, tz + 6 * Math.sin(t))); }
    for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(GX + 6 * Math.cos(t), 26, tz + 6 * Math.sin(t))); }
    topR.setAttribute("d", poly(hull(pts)));
    topLines.forEach((ln, i) => {
      const t = -phase + (i * Math.PI) / 1.5, u = Math.cos(t) * 6, z = tz + Math.sin(t) * 6;
      ln.setAttribute("d", u + z - tz > -2 ? open([P(GX + u, -24, z), P(GX + u, 24, z)]) : "");
    });
    if (cx - L > GX + 6) fore.after(carG); else back.after(carG);
  }

  const T = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(T.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(x) > 86 || Math.abs(y) > 34) return leave();
    sp.t = clamp(x, -reach, reach);
    read.textContent = ((sp.t + 60) / 10).toFixed(1) + " m";
    T.wake();
  }
  function leave() { sp.t = Math.max(REST, -reach); read.textContent = "rest"; T.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "carwashtunnel",
  means: "A car wash tunnel with brush rollers: the car follows the pointer along the conveyor, the rollers turn and splay out as it passes.",
  rules: [3, 5, 8],
  range: [40, 58, 58],
  tour: [[140, 146], [200, 176], [260, 206], null],
  mount,
});
