/**
 * Harvester head: a forestry harvester's head gripping a log, a body above
 * it, a tilt bracket on top and two feed rollers clamping the log from both
 * sides. The pointer, along the log, feeds it through the rollers on a
 * spring: the log slides out, its bark rings travelling with it. At rest a
 * short length sticks out, its sawn end the bright mark. The slider is how
 * quickly the log follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 10, ZL = 14, XA = -78, XB = 30, FEED = 34, REST = 0.3, RY = R + 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[XA, -R, 0], [XB + FEED, R, 0], [XB + FEED, 0, ZL + R], [XA, 0, ZL + R], [-14, -RY - 6, 0], [14, RY + 6, 0], [0, 0, 60]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const roller = (y) => put(solid(g), prism(P, front, circ(6, 24).map((q) => ({ ...q, v: q.v + y })), circ(5, 24).map((q) => ({ ...q, v: q.v + y })), 4, ZL + R + 2));
  roller(-RY);
  // the log: a cylinder along x, its bark rings and its sawn end
  const lg = mk("g", {}, g), body = mk("path", { class: "sil" }, lg), marks = mk("path", { class: "nf lo" }, lg);
  const end = mk("path", { class: "sil hi" }, lg), grain = mk("path", { class: "nf lo" }, lg);
  roller(RY);
  // the head's body, its saw box and the tilt bracket
  box(-16, -RY - 4, 16, RY + 4, 6, 1.6, ZL + R + 2, ZL + R + 22);
  box(16, -8, 24, 8, 2.5, 1, ZL + R + 4, ZL + R + 16);
  box(-7, -7, 7, 7, 3, 1, ZL + R + 22, ZL + R + 30);
  const ring = (x, r, a0 = 0, a1 = Math.PI * 2, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return P(x, r * Math.cos(t), ZL + r * Math.sin(t)); });

  const f = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(f.x - drawn) < 0.002) return;
    drawn = f.x;
    const o = f.x * FEED, x0 = XA + o, x1 = XB + o;
    body.setAttribute("d", poly(hull(ring(x0, R).concat(ring(x1, R)))));
    let m = "";
    for (let x = Math.ceil(x0 / 18) * 18 + (o % 18); x < x1 - 4; x += 18) if (x > x0 + 4 && Math.abs(x) > 20) m += open(ring(x, R, -0.88, 2.25, 16));
    marks.setAttribute("d", m);
    end.setAttribute("d", poly(ring(x1, R)));
    grain.setAttribute("d", poly(ring(x1, 6.5)) + poly(ring(x1, 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(v) {
    f.t = v == null ? REST : v;
    read.textContent = v == null ? "rest" : lerp(0, 4.8, v).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZL);
      set(x < XA - 10 || x > XB + FEED + 16 || Math.abs(y) > 40 ? null : clamp((x - XA) / (XB + FEED - XA), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(null);
  return { set: (v) => { f.k = 100 * v; f.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "harvesterhead",
  means: "A forestry harvester head: the pointer feeds the log through the rollers, and it slides out under the head.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 120], [200, 150], [300, 205], null],
  mount,
});
