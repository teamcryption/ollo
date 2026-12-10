/**
 * Glass circle cutter: a suction cup holds the pivot to a sheet of glass, an
 * arm runs out from it to a cutting wheel. The pointer is where the wheel
 * should go: the arm sweeps round the pivot after it, on a spring, and the
 * score it leaves on the glass grows with it. At rest a short arc is scored,
 * bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the glass plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, prism, proj, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 62, R = 46, START = -110, REST = -55, ZA = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-W, -W, 0], [W, W, 0], [W, -W, 0], [-W, W, 0], [0, 0, ZA + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the sheet, the circle to be cut as a guide, and the score so far
  put(solid(g), prism(P, front, rrect(-W, -W, W, W, 5, 4), rrect(-W + 1.6, -W + 1.6, W - 1.6, W - 1.6, 3.4, 4), 0, 2));
  const guide = [];
  for (let i = 0; i <= 72; i++) { const a = (i / 72) * Math.PI * 2; guide.push(P(R * Math.cos(a), R * Math.sin(a), 2)); }
  mk("path", { class: "nf dash", d: open(guide) }, g);
  const arc = mk("path", { class: "nf" }, g);
  const back = mk("g", {}, g);
  // the suction cup and the pivot post
  put(solid(g), prism(P, front, circ(13, 40), circ(11.4, 40), 2, 7));
  put(solid(g), prism(P, front, circ(4, 24), circ(2.8, 24), 7, ZA));
  const fore = mk("g", {}, g);
  const head = solid(back), arm = solid(g);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, side = null, over = false;

  const turn = (ring, a, dx, dy) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: dx + q.u * c - q.v * s, v: dy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  function draw(t) {
    if (t === last) return;
    last = t;
    const a = (t * Math.PI) / 180, hx = R * Math.cos(a), hy = R * Math.sin(a);
    put(arm, prism(P, front, turn(rrect(-6, -3, R + 5, 3, 3, 4), a, 0, 0), turn(rrect(-5, -2, R + 4, 2, 2, 4), a, 0, 0), ZA, ZA + 3));
    put(head, prism(P, front, turn(circ(3.6, 20), 0, hx, hy), turn(circ(2.6, 20), 0, hx, hy), 2, ZA));
    const s = hx + hy > 0 ? fore : back;
    if (s !== side) { s.appendChild(head.g); side = s; }
    const pts = [];
    for (let d = START; d < t; d += 3) pts.push(P(R * Math.cos((d * Math.PI) / 180), R * Math.sin((d * Math.PI) / 180), 2));
    pts.push(P(hx, hy, 2));
    arc.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  function aim(deg) {
    over = deg !== null;
    th.t = over ? deg : REST;
    arc.classList.toggle("hi", !over);
    head.sil.classList.toggle("hi", over);
    read.textContent = over ? `${Math.round(th.t - START)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 2), r = Math.hypot(x, y);
      if (r > W + 24 || r < 6) return aim(null);
      const d = (Math.atan2(y, x) * 180) / Math.PI;
      aim(START + 20 + clamp((((d - START - 20) % 360) + 360) % 360, 0, 320));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw(th.x);
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "circlecutter",
  means: "A glass circle cutter: the arm sweeps round its suction pivot toward the pointer, scoring an arc on the glass.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.6],
  tour: [[223, 218], [140, 200], [260, 150], null],
  mount,
});
