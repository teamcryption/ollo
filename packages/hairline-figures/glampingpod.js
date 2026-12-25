/**
 * Safari tent lodge: a long canvas tent on hoops, its end wall with an arched
 * doorway, standing on a raised deck with a porch, steps, a fire bowl and two
 * lanterns on hooked posts; inside, a bed, a rug and a side table. The
 * pointer's height over the near side is how far the side canvas rolls up its
 * hoops, the roll bright, showing the room. At rest it is rolled a little way.
 * The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring; the hit is on the deck's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, WALL = 10, L = 80, TOP = WALL + R * Math.PI * 0.72, FULL = WALL * 2 + R * Math.PI, REST = 30;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** The tent's section, s from the near foot over the top to the far foot, at x; o pushes it out. */
const sec = (s, o = 0) => {
  if (s <= WALL) return [R + o, s];
  if (s >= FULL - WALL) return [-R - o, FULL - s];
  const a = (s - WALL) / R;
  return [(R + o) * Math.cos(a), WALL + (R + o) * Math.sin(a)];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, 40, -16], [118, -40, -16], [118, 40, -16], [-6, -40, -16], [0, 0, WALL + R + 2], [L, 0, WALL + R + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const Q = (x, s, o) => { const [y, z] = sec(s, o); return P(x, y, z); };
  const curve = (x, s0, s1, o = 0, n = 40) => Array.from({ length: n + 1 }, (_, i) => Q(x, lerp(s0, s1, i / n), o));
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const drum = (x, y, r, z0, z1, b = 0.8) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const line = (d, cls = "nf") => mk("path", { d, class: cls }, g);

  // ground, posts, deck and porch boards
  box(-8, -42, 120, 42, 8, 2.4, -16, -13);
  for (const x of [0, 40, 80, 112]) for (const y of [-34, 34]) drum(x, y, 1.8, -13, -4, 0.5);
  box(-6, -38, 116, 38, 3, 1.4, -4, 0);
  line([88, 96, 104].map((x) => seg(P(x, -37, 0), P(x, 37, 0))).join(""), "nf lo");

  // inside: the far canvas seen from within, the floor, the far end wall
  line(poly(curve(0, TOP, FULL, 0, 24).concat(curve(L, FULL, TOP, 0, 24))), "");
  line(poly(curve(0, 0, FULL, 0, 40)), "");
  line(poly([P(0, R, 0), P(L, R, 0), P(L, -R, 0), P(0, -R, 0)]), "nf lo");
  box(18, -18, 64, 16, 3, 1.4, 0.2, 0.8);
  box(10, -20, 13, 14, 1.2, 0.6, 0, 22);
  box(13, -18, 48, 12, 3, 1.2, 0, 8); box(13.4, -17.6, 47.6, 11.6, 3.4, 1.3, 8, 12);
  box(15, -15, 23, -3, 2.6, 1.2, 12, 15); box(15, 0, 23, 10, 2.6, 1.2, 12, 15);
  box(26, -18.4, 48.4, 12, 2.6, 1.2, 10, 13.4);
  drum(56, -14, 4, 0, 11, 0.8); drum(56, -14, 2.2, 11, 15.6, 0.5); drum(56, -14, 1.2, 15.6, 17, 0.4);

  // the hoops; the near canvas and its roll are drawn over them
  for (const x of [1, 27, 53, 79]) line(poly(curve(x - 0.7, 0, FULL, 0, 40).concat(curve(x + 0.7, FULL, 0, 0, 40))), "");
  const canvas = line("", "sil"), seams = line("", "nf lo"), roll = line("", "sil");

  // the near end wall, with its door left open as a notch
  const door = [[11, 0], [11, 20], [8, 25.4], [3.4, 28.4], [-3.4, 28.4], [-8, 25.4], [-11, 20], [-11, 0]].map(([y, z]) => P(L, y, z));
  line(poly([P(L, R, 0)].concat(door.reverse(), curve(L, FULL, 0, 0, 40).reverse().slice(1))), "sil");
  line(open(curve(L + 0.2, 1, FULL - 1, -1.6, 40)), "nf lo");
  for (const y of [-12, 12]) line(poly(hull([P(L, y, 1), P(L, y, 22), P(L, y + Math.sign(y) * 3, 22), P(L, y + Math.sign(y) * 3, 1)])), "");

  // the porch: fire bowl, steps and two lanterns on hooked posts
  drum(100, 4, 6, 0, 2, 1); line(poly(hull(ringAt(P, disc(100, 4, 7.4, 28), 6).concat(ringAt(P, disc(100, 4, 3.4, 20), 2)))), "");
  line(seg(P(97, 2, 6), P(103, 7, 9)) + seg(P(98, 7, 6), P(103, 1, 9)));
  box(116, -12, 121, 12, 1.2, 0.6, -9, -4); box(121, -12, 126, 12, 1.2, 0.6, -14, -9);
  for (const y of [-32, 32]) {
    drum(110, y, 0.9, 0, 30, 0.3);
    line(open([P(110, y, 30), P(110, y, 32), P(107, y, 32), P(106, y, 30)]));
    drum(106, y, 2.6, 22, 27, 0.6); drum(106, y, 1.2, 27, 28.6, 0.4);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s0 = sp.x;
    if (Math.abs(s0 - drawn) < 0.02) return;
    drawn = s0;
    canvas.setAttribute("d", poly(curve(0, s0, TOP, 0.2, 30).concat(curve(L, TOP, s0, 0.2, 30))));
    seams.setAttribute("d", [27, 53].map((x) => open(curve(x, s0 + 2, TOP, 0.2, 20))).join(""));
    const r = 1.8 + s0 * 0.04, o = r + 0.2, ends = [0, L].map((x) => { const c = Q(x, s0, o); return Array.from({ length: 16 }, (_, i) => [c[0] + r * 1.3 * Math.cos(i * Math.PI / 8), c[1] + r * 1.3 * Math.sin(i * Math.PI / 8)]); });
    roll.setAttribute("d", poly(hull(ends[0].concat(ends[1]))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(t) {
    sp.t = t ?? REST;
    roll.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(sp.t * 2.6) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(x < -20 || x > 135 || y > 70 || y < -75 ? null : clamp(lerp(4, WALL + R * 1.6, (60 - y) / 110), 4, WALL + R * 1.6));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "glampingpod",
  means: "A safari tent lodge on a deck: the side canvas rolls up its hoops with the pointer's height, showing the bed inside.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [205, 148], [239, 131], null],
  mount,
});
