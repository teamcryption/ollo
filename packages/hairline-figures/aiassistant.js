/**
 * AI assistant: a small round robot on a round base, a screen for a face, a
 * puck over each ear, an aerial, and two arms. Its head turns to the pointer
 * from side to side, and its raised arm waves with the pointer's height, the
 * other arm answering less. At rest it looks a little aside with the arm half
 * up, its eyes bright. The slider is how quickly it follows (a stiffer or
 * softer spring).
 *
 * The pattern: a continuous aim; the hit is a fixed scale of the screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.75, HZ = 40, HH = 27, REST = [-22, 26], ARM = 19;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, HZ + HH + 17]], 200, 166);
  const P = proj(C), front = facing(C), q2 = Math.SQRT1_2;
  const g = mk("g", {}, svg);
  // a ball is a circle on the screen; (s, z) is a place in the plane across the view, s to the right
  const ball = ([x, y], r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * S * Math.cos((i / n) * 2 * Math.PI), y + r * S * Math.sin((i / n) * 2 * Math.PI)]);
  const at = (s, z) => P(s * q2, -s * q2, z);

  put(solid(g), prism(P, front, circ(29, 72), circ(27.4, 72), 0, 5));
  put(solid(g), prism(P, front, circ(19, 60), circ(17.8, 60), 5, 8));
  const limb = () => ({ arm: mk("path", { class: "sil" }, g), hand: mk("path", { class: "sil" }, g) }), left = limb(), right = limb();
  // the body: an egg, its belt, and a round hatch on its chest
  mk("path", { class: "sil", d: poly(hull(ball(P(0, 0, 21), 14.5, 64).concat(ball(P(0, 0, 31), 11, 64)))) }, g);
  mk("path", { class: "nf lo", d: open(run(circ(14.3, 64), front).map((q) => P(q.u, q.v, 18))) + poly(ball(at(0, 29), 3.6)) }, g);
  mk("path", { class: "dot m", d: poly(ball(at(0, 29), 1.3, 20)) }, g);
  put(solid(g), prism(P, front, circ(6, 32), null, HZ - 2, HZ + 1));

  const head = mk("g", {}, g);
  const ears = [-1, 1].map((s) => ({ s, el: mk("path", { class: "sil" }, head) }));
  const skull = solid(head);
  const visor = mk("path", { class: "" }, skull.g), eyes = mk("path", { class: "dot" }, skull.g), mouth = mk("path", { class: "nf hi" }, skull.g);
  const mast = mk("path", { class: "nf sil" }, skull.g), bulb = mk("path", { class: "sil" }, skull.g);
  const foot = rrect(-10, -15, 10, 15, 6, 8), full = rrect(-13, -18, 13, 18, 7, 8), top = rrect(-10, -15, 10, 15, 6, 8), crown = rrect(-9, -14, 9, 14, 5, 8);

  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const yaw = spring(REST[0], sp), wave = spring(REST[1], sp);
  let key = "";
  function draw() {
    const k = yaw.x.toFixed(2) + "," + wave.x.toFixed(2);
    if (k === key) return;
    key = k;
    const a = rad(45 - yaw.x), c = Math.cos(a), s = Math.sin(a);
    const W = (x, y, z) => P(x * c - y * s, x * s + y * c, z);
    const T = (ring) => ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const f = T(full);
    put(skull, {
      sil: poly(hull([...ringAt(P, T(foot), HZ), ...ringAt(P, f, HZ + 4), ...ringAt(P, f, HZ + HH - 4), ...ringAt(P, T(top), HZ + HH)])),
      crease: open(ringAt(P, run(T(crown), front), HZ + HH)),
    });
    visor.setAttribute("d", poly(fillet([[-13.5, HZ + 4.5], [13.5, HZ + 4.5], [13.5, HZ + 21.5], [-13.5, HZ + 21.5]], [5, 5, 5, 5], 6).map(([y, z]) => W(13, y, z))));
    const eye = (y) => poly(circ(1, 24).map((q) => W(13, y + q.u * 2, HZ + 14.5 + q.v * 3.1)));
    eyes.setAttribute("d", eye(-5.8) + eye(5.8));
    mouth.setAttribute("d", open(Array.from({ length: 11 }, (_, i) => { const t = rad(205 + i * 13); return W(13, 3.8 * Math.cos(t), HZ + 10 + 2.6 * Math.sin(t)); })));
    mast.setAttribute("d", seg(W(0, 0, HZ + HH), W(0, 0, HZ + HH + 8)));
    bulb.setAttribute("d", poly(ball(W(0, 0, HZ + HH + 10), 2.8)));
    for (const e of ears) {
      const puck = (y, r) => circ(r, 28).map((q) => W(q.u, e.s * y, HZ + 13 + q.v));
      e.el.setAttribute("d", poly(hull(puck(17.5, 6.2).concat(puck(21.5, 5)))));
      const near = e.s * (c - s) > 0;
      if (near !== e.near) { e.near = near; if (near) skull.g.after(e.el); else skull.g.before(e.el); }
    }
    const pose = (l, side, deg) => {
      const t = rad(deg), sh = at(side * 12, 30), hand = at(side * (13 + ARM * Math.cos(t)), 30 + ARM * Math.sin(t) * 1.1);
      l.arm.setAttribute("d", poly(hull(ball(sh, 2.8).concat(ball(hand, 2.4)))));
      l.hand.setAttribute("d", poly(ball(hand, 4.6)));
    };
    pose(right, 1, wave.x);
    pose(left, -1, -58 + (wave.x + 50) * 0.35);
  }
  const B = register(stage, (dt) => { const a = stepS(yaw, dt), b = stepS(wave, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    const over = !!p && p[0] > 40 && p[0] < 360 && p[1] > 10 && p[1] < 312;
    yaw.t = over ? clamp((p[0] - 200) / 2.1, -48, 48) : REST[0];
    wave.t = over ? clamp(46 - (p[1] - 70) / 1.7, -50, 46) : REST[1];
    visor.classList.toggle("hi", over);
    read.textContent = over ? Math.round(yaw.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { yaw.k = wave.k = 100 * v; yaw.c = wave.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "aiassistant",
  means: "A small round robot with a screen for a face: its head turns to the pointer, and its arm waves with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 80], [110, 110], [270, 220], null],
  mount,
});
