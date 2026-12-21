/**
 * ID badge: a pair of security gate cabinets on one slab, a card reader on
 * the near cabinet's top and a badge on its lanyard lying beside it, with a
 * glass flap from each cabinet closing the lane. The pointer over the lane
 * slides the badge onto the reader and swings both flaps open, more the
 * nearer the pointer is to the reader. At rest the badge is bright and the
 * flaps stand just ajar. The slider is how far the flaps can swing.
 *
 * The pattern: one continuous value (a spring) from the pointer's distance.
 */
const {
  Cam, clamp, facing, fit, lerp, open, prism, proj, rad, rings, rrect, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const H = 28, FZ0 = 10, FZ1 = 44, L = 14.4, REST = 6;
const rot = (ring, hx, hy, a) => ring.map((q) => ({
  u: hx + q.u * Math.cos(a) - q.v * Math.sin(a), v: hy + q.u * Math.sin(a) + q.v * Math.cos(a),
  nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a),
}));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-6, -6, 0], [66, 64, 0], [66, -6, 0], [-6, 64, 0], [0, 0, FZ1 + 2], [60, 58, FZ1 + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, -6, -6, 66, 64, 0, 3, 5, 1.6);
  const far = box(g, 0, 0, 60, 14, 3, H, 4, 1.4);
  mk("path", { class: "nf lo", d: open([P(8, 14, 20), P(52, 14, 20)]) }, far.g);
  const flapF = solid(g), flapN = solid(g);
  const nearC = box(g, 0, 44, 60, 58, 3, H, 4, 1.4);
  mk("path", { class: "nf lo", d: open([P(8, 44, 20), P(52, 44, 20)]) }, nearC.g);
  const pad = box(g, 5, 46.5, 19, 55.5, H, H + 3, 2.5, 1.2);
  mk("path", { class: "nf lo", d: open([P(9, 51, H + 3), P(15, 51, H + 3)]) }, pad.g);
  const cord = mk("path", { class: "nf lo" }, g);
  const badge = solid(g);

  const plate = (s, hx, hy, a) => {
    const o = rot(rrect(0, -1.1, L, 1.1, 1.1, 4), hx, hy, a), i = rot(rrect(0.6, -0.5, L - 0.6, 0.5, 0.4, 4), hx, hy, a);
    put(s, prism(P, front, o, i, FZ0, FZ1));
  };
  const ang = spring(REST), slide = spring(0);
  let lastA = NaN, lastS = NaN;
  function draw() {
    const th = clamp(ang.x, 0, 90), t = clamp(slide.x, 0, 1);
    if (th !== lastA) {
      lastA = th;
      plate(flapF, 30, 15.4, rad(90 - th));
      plate(flapN, 30, 42.6, rad(-90 + th * 0.96));
    }
    if (t !== lastS) {
      lastS = t;
      const x = lerp(27, 7, t), z = lerp(H, H + 3, t);
      const [o, i] = rings(x, 47.5, x + 10, 54.5, 1.4, 0.7);
      put(badge, prism(P, front, o, i, z, z + 0.9));
      cord.setAttribute("d", open([P(x + 10, 51, z + 0.5), P(x + 16, 50, H), P(44, 47, H), P(52, 52, H), P(44, 56, H), P(x + 14, 53, H)]));
    }
  }
  const B = register(stage, (dt) => {
    const m = stepS(ang, dt) | stepS(slide, dt);
    draw();
    return !!m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, which never moves; closeness to the reader end of the lane
  function setTarget(p) {
    let t = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -6 && x < 66 && y > -6 && y < 64) t = clamp(1 - Math.hypot(x - 10, y - 29) / 90, 0.31, 1);
    }
    ang.t = t < 0 ? REST : max * t;
    slide.t = t < 0 ? 0 : 1;
    flapF.sil.classList.toggle("hi", t >= 0);
    flapN.sil.classList.toggle("hi", t >= 0);
    badge.sil.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : Math.round(ang.t) + "°";
    B.wake();
  }
  draw();
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "idbadge",
  means: "Security gate with a card reader: over the lane the badge slides onto the reader and the glass flaps swing open.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 90],
  tour: [[181, 209], [150, 190], [230, 245], null],
  mount,
});
