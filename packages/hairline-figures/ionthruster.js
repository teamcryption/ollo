/**
 * Ion thruster: a drum-shaped thruster with a gridded face, held on a
 * gimbal over a square mounting plate, and its plume. The pointer is where
 * to push: the drum gimbals to face it, on a spring, and the plume grows the
 * nearer the pointer comes. At rest the drum faces down-right with a short
 * plume, its grid rim bright. The slider is how long the plume can grow.
 *
 * The pattern: a continuous aim (spotlights' can, on two angles); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 50, LEN = 30, RD = 22, REST = [-25, 8, 40];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-28, -28, 0], [28, 28, 0], [28, -28, 0], [-28, 28, 0], [0, 0, ZC + 30], [90, -60, 40], [-40, 80, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-28, -28, 28, 28, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  put(solid(g), prism(P, front, circ(7, 24), circ(6, 24), 7, 22));
  put(solid(g), prism(P, front, circ(15, 40), circ(13.5, 40), 22, 26));
  const yoke = mk("path", { class: "nf sil" }, g);
  const body = mk("path", { class: "sil" }, g);
  const grid = mk("path", { class: "nf lo" }, g);
  const rim = mk("path", { class: "nf hi" }, g);
  const plume = mk("path", { class: "nf dash" }, g);

  const th = spring(REST[0]), ph = spring(REST[1]), pl = spring(REST[2]);
  let last = "";
  function ringAt(c, d, r, n = 32) {
    let u = [d[1], -d[0], 0];
    const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  function draw() {
    const key = th.x.toFixed(2) + "," + ph.x.toFixed(2) + "," + pl.x.toFixed(1);
    if (key === last) return;
    last = key;
    const a = rad(th.x), e = rad(ph.x), d = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
    const at = (o) => [d[0] * o, d[1] * o, ZC + d[2] * o];
    const back = ringAt(at(-LEN / 2), d, RD), face = ringAt(at(LEN / 2), d, RD);
    body.setAttribute("d", poly(hull(back.concat(face, ringAt(at(-LEN / 2 - 4), d, RD * 0.6)))));
    rim.setAttribute("d", poly(face));
    const f = at(LEN / 2 + 0.2);
    grid.setAttribute("d", [15, 8].map((r) => poly(ringAt(f, d, r))).join("") + seg(...ringAt(f, d, RD - 2, 4).filter((_, i) => i % 2 === 0)) + seg(...ringAt(f, d, RD - 2, 4).filter((_, i) => i % 2 === 1)));
    const end = ringAt(at(LEN / 2 + pl.x), d, RD + pl.x * 0.25);
    plume.setAttribute("d", poly(hull(ringAt(at(LEN / 2 + 1), d, RD - 3).concat(end))));
    yoke.setAttribute("d", seg(P(0, 0, 26), P(0, 0, ZC)));
  }
  const B = register(stage, (dt) => { const m = [stepS(th, dt), stepS(ph, dt), stepS(pl, dt)]; draw(); return m.some(Boolean); });
  bag.add(B.unregister);
  function retarget(o) {
    if (!o) { th.t = REST[0]; ph.t = REST[1]; pl.t = REST[2] * amp; read.textContent = "rest"; return B.wake(); }
    const [x, y] = o, r = Math.hypot(x, y), c = clamp(1 - (r - 30) / 110, 0, 1);
    th.t = clamp((Math.atan2(y, x) * 180) / Math.PI, -40, 95);
    ph.t = lerp(-12, 24, clamp((r - 20) / 120, 0, 1));
    pl.t = lerp(20, 60, c) * amp;
    read.textContent = `${Math.round(pl.t * 3)} mN`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0); retarget(Math.hypot(...w) > 170 ? null : w); },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "ionthruster",
  means: "An ion thruster on a gimbal mount: the drum turns to face the pointer and its plume lengthens as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[284, 242], [160, 250], [330, 190], null],
  mount,
});
