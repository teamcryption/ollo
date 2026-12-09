/**
 * Duduk: the Armenian apricot-wood pipe, a long straight bore with eight
 * finger holes along its top, a collar at the head and the wide flat double
 * reed standing out of it with its bridle. Over each hole rests a fingertip.
 * The pointer picks a hole along the pipe: the fingers from there down to the
 * open end lift off one by one, staggered from it, and the pitch climbs. At
 * rest the two lowest holes are open. The slider is the stagger.
 *
 * The pattern: one of many in a single row (toaster); the hit is on the plane
 * of the pipe's top, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LEN = 140, R = 7.5, ZA = 9, TOP = ZA + R, N = 8, X0 = 42, STEP = 12, LIFT = 13, PAD = 3.4;
const REST = [0, 0, 0, 0, 0, 2.5, 8, LIFT], FAV = 6, SEMI = [0, 2, 3, 5, 7, 8, 10, 12, 14];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-32, -8, ZA - R], [LEN, R, ZA - R], [LEN, -R, TOP + LIFT + 3], [-32, 8, ZA + 4], [X0, 0, TOP + LIFT + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), ZA + r * Math.sin(t)); });

  // the reed and its bridle, far end first
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  block(-30, -6, -2, 6, 3, 1, ZA - 1.3, ZA + 1.3);
  block(-17, -7, -13, 7, 1.4, 0.6, ZA - 2.4, ZA + 2.4);

  // the pipe: a bore lying along x, its open end facing us, a collar at the head
  const pipe = solid(g);
  pipe.sil.setAttribute("d", poly(hull(disc(0, R).concat(disc(LEN, R)))));
  pipe.cr.setAttribute("d", poly(disc(LEN, R)) + poly(disc(LEN, R - 2.4)));
  const collar = solid(g);
  collar.sil.setAttribute("d", poly(hull(disc(-4, R + 1.6).concat(disc(5, R + 1.6)))));
  collar.cr.setAttribute("d", poly(disc(5, R + 1.6)));
  let holes = "";
  for (let k = 0; k < N; k++) holes += poly(rrect(X0 + k * STEP - 2.4, -2.4, X0 + k * STEP + 2.4, 2.4, 2.4, 4).map((q) => P(q.u, q.v, TOP)));
  mk("path", { class: "nf lo", d: holes }, g);

  // a fingertip over each hole, near end last
  const pads = [];
  for (let k = 0; k < N; k++) {
    const [o, i] = rings(X0 + k * STEP - PAD, -PAD - 0.6, X0 + k * STEP + PAD, PAD + 0.6, PAD, 0.9);
    pads.push({ k, o, i, el: solid(g), z: tween(REST[k]), last: NaN });
  }

  function draw(p, lift) {
    if (lift === p.last) return;
    p.last = lift;
    put(p.el, prism(P, front, p.o, p.i, TOP - 1.2 + lift, TOP + 2 + lift));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    pads.forEach((p) => { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < X0 - 30 || x > LEN + 6 || Math.abs(y) > 18) return -1;
    return clamp(Math.round((x - X0) / STEP), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pads.forEach((p) => {
      tset(p.z, a < 0 ? REST[p.k] : p.k >= a ? LIFT : 0, now, from < 0 ? 0 : Math.abs(p.k - from) * stag);
      p.el.sil.classList.toggle("hi", p.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(196 * Math.pow(2, SEMI[N - a] / 12)) + " Hz";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "duduk",
  means: "A duduk: the fingers over its holes lift off one by one, from the hole under the pointer down to the open end.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[290, 190], [234, 161], [175, 133], null],
  mount,
});
