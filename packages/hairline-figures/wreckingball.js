/**
 * Wrecking ball: a steel ball on a chain under a gantry, two posts on a base
 * beam and a cross-beam over them. The pointer is a wall coming close: the
 * ball swings back away from it, the nearer the further, on a spring, and
 * falls back to a slight lean when it leaves. The ball is the bright mark.
 * The slider is how quickly the ball follows (a stiffer or softer spring).
 *
 * The pattern: one continuous angle (terrain's spring, with a falloff); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PZ = 96, LC = 50, R = 13, AMAX = 42, AREST = 10, XP = 62, REACH = 120;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ball = (a) => [(LC + R) * Math.sin(rad(a)), 0, PZ - (LC + R) * Math.cos(rad(a))];
  const bl = ball(-AMAX), br = ball(AMAX), b0 = ball(0);
  fit(C, [[-70, -16, 0], [70, 16, 0], [70, -16, 0], [-70, 16, 0], [-68, 0, PZ + 7], [68, 0, PZ + 7], [b0[0], 0, b0[2] - R], [bl[0] - R, 0, bl[2]], [br[0] + R, 0, br[2]]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const post = (x) => { box(x - 9, -14, x + 9, 14, 4, 1.2, 0, 4); box(x - 3, -3, x + 3, 3, 1.5, 0.6, 4, PZ); };
  box(-XP, -4, XP, 4, 2, 0.8, 0, 3);
  post(-XP);
  const chain = mk("path", { class: "nf sil" }, g);
  const links = Array.from({ length: 8 }, () => flatDot(g, C, 1.3, "dot off"));
  const lug = mk("path", { class: "nf sil" }, g);
  const body = mk("path", { class: "sil hi" }, g), seam = mk("path", { class: "nf lo" }, g);
  post(XP);
  box(-XP - 6, -4, XP + 6, 4, 2, 0.8, PZ, PZ + 7);

  const a = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(a.x - drawn) < 0.01) return;
    drawn = a.x;
    const s = Math.sin(rad(a.x)), c = Math.cos(rad(a.x)), [cx, , cz] = ball(a.x);
    const top = [cx - R * s, 0, cz + R * c];
    chain.setAttribute("d", open([P(0, 0, PZ), P(...top)]));
    links.forEach((d, i) => { const t = (i + 0.5) / links.length; place(d, P(top[0] * t, 0, PZ + (top[2] - PZ) * t)); });
    lug.setAttribute("d", open([P(cx - (R - 2) * s - 2 * c, 0, cz + (R - 2) * c - 2 * s), P(top[0], 0, top[2]), P(cx - (R - 2) * s + 2 * c, 0, cz + (R - 2) * c + 2 * s)]));
    const pts = [];
    for (let i = 1; i < 12; i++) for (let j = 0; j < 24; j++) {
      const th = (i / 12) * Math.PI, ph = (j / 24) * Math.PI * 2;
      pts.push(P(cx + R * Math.sin(th) * Math.cos(ph), R * Math.sin(th) * Math.sin(ph), cz + R * Math.cos(th)));
    }
    body.setAttribute("d", poly(hull(pts)));
    const eq = [];
    for (let i = 0; i <= 18; i++) { const t = -Math.PI / 4 + (i / 18) * Math.PI; eq.push(P(cx + (R - 0.6) * Math.cos(t), (R - 0.6) * Math.sin(t), cz)); }
    seam.setAttribute("d", open(eq));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  let side = 1;
  function aim(x) {
    if (x == null) a.t = AREST;
    else {
      if (Math.abs(x) > 3) side = Math.sign(x);
      a.t = -side * AMAX * clamp(1 - Math.abs(x) / 90, 0.3, 1);
    }
    read.textContent = x == null ? "rest" : `${Math.round(Math.abs(a.t))}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.hypot(x, y) > REACH ? null : x);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wreckingball",
  means: "A wrecking ball under a gantry: it swings back away from the pointer, the nearer the further, and settles when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 269], [160, 240], [290, 290], null],
  mount,
});
