/**
 * Double-end bag: a leather ball strung between a ceiling plate and a floor
 * anchor on two cords, a seam round its middle and a loop at each pole. The
 * pointer is where the punch lands: the ball swings on its cords toward it,
 * on a spring, as far as the cords allow. At rest the ball hangs a little
 * off plumb and its top loop is bright.
 * The slider is how quickly the ball follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (two springs, x and y); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, seg, solid,
} = HL;

const R = 12, ZC = 50, H = 100, REACH = 17, REST = [-6, 4], UP = H - ZC - R;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-22, -22, 0], [22, 22, 0], [-14, -14, H + 3], [14, 14, H + 3], [-REACH - R, REACH + R, ZC], [REACH + R, -REACH - R, ZC]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 20, 48), disc(0, 0, 18.4, 48), 0, 3));
  put(solid(g), prism(P, front, disc(0, 0, 3.4, 20), null, 3, 7));
  const lower = mk("path", { class: "nf sil" }, g), loopB = mk("path", { class: "nf sil" }, g);
  const ball = solid(g), loopT = mk("path", { class: "nf sil" }, g), upper = mk("path", { class: "nf sil" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 3, 20), null, H - 5, H));
  put(solid(g), prism(P, front, disc(0, 0, 13, 40), disc(0, 0, 11.6, 40), H, H + 3));
  const dot = flatDot(g, C, 1.5, "dot");
  const sx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), sy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  const SPH = [];
  for (let i = 1; i < 12; i++) for (let j = 0; j < 20; j++) {
    const a = (i / 12) * Math.PI, b = (j / 20) * Math.PI * 2;
    SPH.push([Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]);
  }
  let lastKey = "", over = false;

  function draw() {
    const key = sx.x.toFixed(2) + "," + sy.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const x = sx.x, y = sy.x, dz = UP - Math.sqrt(Math.max(0, UP * UP - x * x - y * y)), z = ZC + dz;
    const pts = SPH.map((q) => P(x + R * q[0], y + R * q[1], z + R * q[2] * 1.08));
    pts.push(P(x, y, z + R * 1.08), P(x, y, z - R * 1.08));
    ball.sil.setAttribute("d", poly(hull(pts)));
    ball.cr.setAttribute("d", open(ringAt(P, run(disc(x, y, R, 40), front), z)));
    const top = P(x, y, z + R * 1.08), bot = P(x, y, z - R * 1.08);
    loopT.setAttribute("d", poly(disc(x, y, 1.6, 12).map((q) => P(q.u, q.v, z + R * 1.08 + 1.4))));
    loopB.setAttribute("d", poly(disc(x, y, 1.6, 12).map((q) => P(q.u, q.v, z - R * 1.08 - 1.4))));
    upper.setAttribute("d", seg(P(x, y, z + R * 1.08 + 3), P(0, 0, H - 5)));
    lower.setAttribute("d", seg(P(x, y, z - R * 1.08 - 3), P(0, 0, 7)));
    place(dot, top);
    void bot;
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget(q) {
    over = !!q;
    const [x, y] = q ?? REST;
    sx.t = x; sy.t = y;
    ball.sil.classList.toggle("hi", over);
    dot.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round((Math.atan2(Math.hypot(x, y), UP) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      // the pointer on the plane through the ball's rest centre, which never moves
      const [x, y] = unproj(C, p[0], p[1], ZC), r = Math.hypot(x, y), k = Math.min(1, REACH / (r || 1));
      retarget(r > 75 ? null : [x * k, y * k]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "doubleendbag",
  means: "A double-end bag: the ball swings on its cords toward the pointer, as far as the cords allow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[244, 164], [126, 160], [205, 205], null],
  mount,
});
