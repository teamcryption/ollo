/**
 * Stone lantern: a garden lantern, a square footing, a round pillar, a
 * platform, a fire box with a square window on one face and a moon window on
 * the other, a wide roof tapering to a jewel finial. The pointer is a hand
 * bringing a light: the nearer it comes, the taller the flame stands in the
 * window, the windows light and a dashed pool of light spreads on the ground,
 * all on one spring. At rest a small flame burns, bright. The slider is how
 * bright the lantern can burn.
 *
 * The pattern: a continuous value (terrain's spring, on a distance); the hit
 * is on the plane through the fire box, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ = 58, POOL = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-POOL, -POOL, 0], [POOL, POOL, 0], [POOL, -POOL, 0], [-POOL, POOL, 0], [0, 0, 102]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pool = mk("path", { class: "dash nf" }, g);

  const slab = (h, r, b, z0, z1) => { const [o, i] = rings(-h, -h, h, h, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  slab(22, 4, 1.8, 0, 6);
  put(solid(g), prism(P, front, circ(7, 32), circ(6, 32), 6, 40));
  slab(17, 4, 1.6, 40, 46);
  slab(13, 2, 1.2, 46, 74);
  // the windows: a square one on the +y face, a moon on the +x face
  const sq = fillet([[-7, 50], [7, 50], [7, 66], [-7, 66]].map(([x, z]) => P(x, 13.05, z)), [1, 1, 1, 1]);
  const win = mk("path", { d: poly(sq), class: "nf" }, g);
  const moon = mk("path", { d: poly(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(13.05, 6 * Math.cos(t), 58 + 6 * Math.sin(t)); })), class: "nf" }, g);
  const flame = mk("path", { class: "nf" }, g);
  slab(25, 6, 2, 74, 77);
  const foot = rrect(-23, -23, 23, 23, 6, 4), top = rrect(-4, -4, 4, 4, 2, 4);
  mk("path", { d: poly(hull(ringAt(P, foot, 77).concat(ringAt(P, top, 90)))), class: "sil" }, g);
  const jewel = [];
  for (const [r, z] of [[3, 90], [3, 92], [4.2, 94], [4.6, 96], [3.6, 98.5], [1.6, 100.5], [0.3, 102]]) jewel.push(...ringAt(P, circ(r, 20), z));
  mk("path", { d: poly(hull(jewel)), class: "sil" }, g);

  const glow = spring(0);
  let last = NaN, lit = null;
  function draw() {
    if (glow.x === last) return;
    last = glow.x;
    const q = clamp(glow.x, 0, 1), h = 4 + 10 * q, w = 2 + 1.6 * q;
    flame.setAttribute("d", poly(fillet([[-w, 51 + 0.3 * h], [-w * 0.5, 51], [w * 0.5, 51], [w, 51 + 0.3 * h], [0, 51 + h]].map(([x, z]) => P(x, 12.4, z)), [1.5, 1, 1, 1.5, 0.4])));
    pool.setAttribute("d", poly(ringAt(P, circ(20 + (POOL - 20) * q, 72), 0)));
  }
  const B = register(stage, (dt) => { const m = stepS(glow, dt); draw(); return m; });
  bag.add(B.unregister);

  function light(p) {
    let q = 0;
    if (p) q = clamp(1.15 - Math.hypot(p[0], p[1]) / 70, 0.15, 1) * amp;
    glow.t = q;
    const on = !!p;
    if (on !== lit) { lit = on; win.classList.toggle("hi", on); moon.classList.toggle("hi", on); }
    flame.classList.add("hi");
    read.textContent = p ? Math.round(q * 800) + " lm" : "rest";
    B.wake();
  }
  let over = null;
  light(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], FZ); over = Math.hypot(x, y) > 90 ? null : [x, y]; light(over); },
    leave: () => { over = null; light(null); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; light(over); }, destroy: bag.dispose };
}

hairline({
  name: "stonelantern",
  means: "A stone garden lantern: the nearer the pointer, the taller the flame, the windows light and a pool of light spreads.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[200, 121], [270, 170], [140, 90], null],
  mount,
});
