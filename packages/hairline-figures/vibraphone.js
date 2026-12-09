/**
 * Vibraphone: a row of tuned bars on their end frames, and under each bar a
 * resonator tube, longest at the bass end; across the tubes' mouths runs one
 * shaft with a round fan in each mouth, turned by a pulley at the end. The
 * pointer sets the motor along the row: the shaft spins up toward the speed
 * under it on a spring, every fan turning with it, the fan nearest it bright.
 * At rest the fans stand half open. The slider is the top speed.
 *
 * The pattern: a continuous setting (terrain's spring, on one shaft); the hit
 * is on the plane of the tube mouths, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 15, RT = 5.6, ZT = 58, GAP = 20, ZB = ZT + GAP, RF = 4.6, REST = 35;
const XS = Array.from({ length: N }, (_, k) => k * STEP), LEN = (k) => 52 - k * 6.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-14, -14, ZT - LEN(0)], [XS[N - 1] + 12, 14, ZT - LEN(0) - 2], [XS[N - 1] + 12, -14, ZB + 3], [-14, 14, ZB + 3], [-14, 0, ZT - LEN(0) - 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the far end frame, the tubes far to near, the shaft and its pulley
  block(-13, -3, -9, 3, 1.6, 0.6, ZT - LEN(0) - 2, ZB - 2);
  XS.forEach((x, k) => block(x - RT, -RT, x + RT, RT, RT, 1, ZT - LEN(k), ZT));
  const pul = solid(g);
  const disc = (x, r, z) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x, r * Math.cos(t), z + r * Math.sin(t)); });
  pul.sil.setAttribute("d", poly(hull(disc(-8, 3.6, ZT + 1).concat(disc(-5, 3.6, ZT + 1)))));
  pul.cr.setAttribute("d", poly(disc(-5, 3.6, ZT + 1)));
  mk("path", { class: "nf lo", d: seg(P(-5, 0, ZT + 1), P(XS[N - 1] + RT, 0, ZT + 1)) }, g);
  const fans = XS.map((x) => ({ x, el: mk("path", { class: "sil" }, g) }));

  // the bars over the tubes, and the near end frame
  XS.forEach((x, k) => { const h = 14 - k * 0.9; block(x - 5, -h, x + 5, h, 2, 0.8, ZB, ZB + 2.6); });
  block(XS[N - 1] + 9, -3, XS[N - 1] + 13, 3, 1.6, 0.6, ZT - LEN(0) - 2, ZB - 2);

  const ang = spring(REST);
  let last = NaN, near = 2;
  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    for (const f of fans) {
      const pts = [];
      for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; pts.push(P(f.x + RF * Math.cos(t), RF * Math.sin(t) * c, ZT + 1 + RF * Math.sin(t) * s)); }
      f.el.setAttribute("d", poly(pts));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      if (x > -22 && x < XS[N - 1] + 22 && Math.abs(y) < 34) t = clamp(x / XS[N - 1], 0, 1);
    }
    ang.t = t < 0 ? REST : REST + t * 720 * top;
    near = t < 0 ? 2 : Math.round(t * (N - 1));
    fans.forEach((f, k) => f.el.classList.toggle("hi", k === near));
    read.textContent = t < 0 ? "rest" : Math.round(30 + 150 * t * top) + " rpm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "vibraphone",
  means: "A vibraphone: the fans in its resonator tubes spin up on their shaft as the pointer moves along the row.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1.2],
  tour: [[118, 81], [214, 129], [265, 155], null],
  mount,
});
