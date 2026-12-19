/**
 * Fly reel: an open-frame fly reel standing on its foot, a wide round spool
 * with three ported holes in its face and a handle knob on the rim. The fly
 * line runs from the spool and lies out along the ground. The pointer is
 * where the line should reach: the line pays out to it on a spring and the
 * spool spins with it, ports and handle turning. At rest a little line is
 * out and the handle knob is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous reach (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, flatDot, hull, open, place, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 28, W = 7, ZC = 34, X0 = 44, X1 = 140, REST = 60, LS = [10, 0, ZC - 16];

/** A ring of world points round an axis along y, through c. */
function disc(c, r, n, a0 = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = a0 + (i / n) * Math.PI * 2; out.push([c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t)]); }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R, -W, 0], [-R, W + 9, 0], [-R, 0, ZC + R], [R, -W, ZC + R], [X1, 0, 0], [X1, 4, 0]], 200, 166);
  const P = proj(C), front = facing(C), pp = (a) => a.map((q) => P(...q));
  const g = mk("g", {}, svg);

  // the foot on the ground and the stem up to the frame
  const [fr, fi] = rings(-20, -6, 20, 6, 4, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [sr, si] = rings(-4, -3, 4, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, sr, si, 3, ZC - R + 4));
  // the line, behind the reel, and the fly at its end
  const lineEl = mk("path", { class: "nf" }, g), fly = flatDot(g, C, 2.2, "dot off");
  // the reel: one drum, its rim crease, the hub, the turning ports
  const reel = solid(g);
  reel.sil.setAttribute("d", poly(hull(pp(disc([0, -W, ZC], R, 48)).concat(pp(disc([0, W, ZC], R, 48))))));
  reel.cr.setAttribute("d", poly(pp(disc([0, W, ZC], R - 2.5, 48))));
  mk("path", { class: "nf lo", d: poly(pp(disc([0, W, ZC], 5, 20))) }, reel.g);
  const ports = mk("path", { class: "nf lo" }, reel.g);
  const knob = solid(g);

  const lx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const X = lx.x;
    if (X === last) return;
    last = X;
    const th = 0.5 - (X - X0) / 9;
    let d = "";
    for (let k = 0; k < 3; k++) { const a = th + k * 2.094; d += poly(pp(disc([15 * Math.cos(a), W, ZC + 15 * Math.sin(a)], 5, 18))); }
    ports.setAttribute("d", d);
    const ka = th + 1.047, kx = 20 * Math.cos(ka), kz = ZC + 20 * Math.sin(ka);
    knob.sil.setAttribute("d", poly(hull(pp(disc([kx, W, kz], 3.6, 18)).concat(pp(disc([kx, W + 9, kz], 3.6, 18))))));
    knob.cr.setAttribute("d", poly(pp(disc([kx, W + 9, kz], 2.2, 14))));
    const pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(P(LS[0] + (X - LS[0]) * t, 0, LS[2] * (1 - t) * (1 - t))); }
    lineEl.setAttribute("d", open(pts));
    place(fly, P(X, 0, 0));
  }

  const B = register(stage, (dt) => { const m = stepS(lx, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    lx.t = over ?? REST;
    const on = over != null;
    knob.sil.classList.toggle("hi", !on);
    lineEl.classList.toggle("hi", on);
    fly.setAttribute("class", on ? "dot" : "dot off");
    read.textContent = on ? ((lx.t - LS[0]) / 20).toFixed(1) + " m" : "rest";
    B.wake();
  }
  // the hit: the pointer on the ground, its x is how far the line reaches
  function aim([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    return x < -30 || x > X1 + 25 || Math.abs(y) > 45 ? null : clamp(x, X0, X1);
  }
  bag.add(pointer(stage, { move: (p) => { over = aim(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { lx.k = 100 * v; lx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "flyreel",
  means: "A fly reel on its foot: the line pays out along the ground to the pointer and the spool spins as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 250], [330, 292], [296, 274], null],
  mount,
});
