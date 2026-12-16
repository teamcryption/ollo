/**
 * Glass elevator: a shaft of four posts and crossed braces under a machine
 * cap, with a railed landing at each floor above the ground. The glazed cabin
 * hangs on its cables. The pointer picks a floor by height: the cabin rises or
 * sinks to it, its counterweight runs the other way, and that floor's landing
 * runs out to full length while the others draw back with distance. At rest
 * the cabin waits at the second floor, bright. The slider is the stagger.
 *
 * The pattern: one of many by height; a tween for the cabin. The hit reads
 * the landings, which never move.
 */
const {
  Cam, clamp, facing, fit, lerp, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, FH = 33, W = 50, LX = -72, Z0 = 6, TOP = Z0 + N * FH + 7, REST = 1, CH = 25;
const reach = (d) => [72, 46, 32, 24][d];
const zOf = (k) => Z0 + k * FH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.52);
  fit(C, [[LX - 4, -4, 0], [W + 4, W + 4, 0], [LX - 4, W + 4, 0], [W + 4, -4, 0], [0, 0, TOP + 9], [W, 0, TOP + 9], [W / 2, W / 2, TOP + 24]], 200, 165);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, parent = g) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), el = solid(parent);
    put(el, prism(P, front, o, i, z0, z1));
    return el;
  };
  const line = (d, cls) => mk("path", { d, class: cls }, g);
  box(LX - 4, -4, W + 4, W + 4, 0, Z0, 4, 2);

  // the landings stand behind the shaft, the lowest painted first
  const decks = [];
  for (let k = 1; k < N; k++) decks.push({ k, el: solid(g), rail: mk("path", { class: "nf" }, g), o: tween(reach(Math.abs(k - REST))), last: NaN });
  function deck(q, o) {
    const z = zOf(q.k), [r, i] = rings(-o, 0, -1, W, 1.5, 1.4), a = -o + 1.5, t = z + 12;
    put(q.el, prism(P, front, r, i, z - 4, z));
    q.rail.setAttribute("d", seg(P(a, W - 1.5, t), P(-3, W - 1.5, t)) + seg(P(a, 1.5, t), P(a, W - 1.5, t))
      + [a, a / 2 - 1.5, -3].map((x) => seg(P(x, W - 1.5, z), P(x, W - 1.5, t))).join("") + seg(P(a, 1.5, z), P(a, 1.5, t)));
  }

  // the shaft's far side: three posts, the rings of beams and the crossed braces
  box(0, 0, 3, 3, Z0, TOP, 0.8, 0.5);
  let far = "", near = "", brace = "";
  for (let k = 0; k <= N; k++) {
    const z = k < N ? zOf(k) : TOP - 1;
    far += seg(P(2, 2, z), P(W - 2, 2, z));
    near += seg(P(2, W, z), P(W - 2, W, z)) + seg(P(W, 2, z), P(W, W - 2, z));
    if (k < N) {
      brace += seg(P(W, 3, z), P(W, W - 3, z + FH)) + seg(P(W, W - 3, z), P(W, 3, z + FH));
    }
  }
  line(far, "nf lo");
  const weight = solid(g);
  const rope = mk("path", { class: "nf lo" }, g);
  const cab = mk("g", {}, g), body = solid(cab), sole = solid(cab), glass = mk("path", { class: "nf lo" }, cab), roof = solid(cab);
  box(0, W - 3, 3, W, Z0, TOP, 0.8, 0.5);
  box(W - 3, 0, W, 3, Z0, TOP, 0.8, 0.5);
  line(near, "nf");
  line(brace, "nf lo");
  box(W - 3, W - 3, W, W, Z0, TOP, 0.8, 0.5);
  box(-3, -3, W + 3, W + 3, TOP, TOP + 5, 2.5, 1.6);
  box(12, 12, 32, 32, TOP + 5, TOP + 12, 3, 1.4);

  const [cr, ci] = rings(7, 7, W - 6, W - 6, 3, 1.4), [er, ei] = rings(5.5, 5.5, W - 4.5, W - 4.5, 3, 1.4);
  const [kr, ki] = rings(W - 14, 3, W - 5, 6, 1, 0.6);
  function draw(f) {
    const z = Z0 + f * FH, a = 7, b = W - 6, up = zOf(N - 1) - f * FH;
    put(weight, prism(P, front, kr, ki, up, up + 16));
    put(body, prism(P, front, cr, ci, z + 3, z + CH));
    put(sole, prism(P, front, er, ei, z, z + 3));
    put(roof, prism(P, front, er, ei, z + CH, z + CH + 3.5));
    // the door's meeting line, the hand rail inside, and a glint on each pane
    glass.setAttribute("d", seg(P((a + b) / 2, b, z + 3), P((a + b) / 2, b, z + CH)) + seg(P(a + 2, b, z + 11), P(b - 2, b, z + 11)) + seg(P(b, a + 2, z + 11), P(b, b - 2, z + 11))
      + seg(P(b, 17, z + 15), P(b, 11, z + 22)) + seg(P(b, 22, z + 14), P(b, 14, z + 23)));
    const c = (a + b) / 2, hi = TOP;
    rope.setAttribute("d", seg(P(c - 2, c, z + CH + 3), P(c - 2, c, hi)) + seg(P(c + 2, c, z + CH + 3), P(c + 2, c, hi)) + seg(P(W - 9, 4.5, up + 16), P(W - 9, 4.5, hi)));
  }

  const pos = tween(REST);
  let last = NaN, act = -2;
  const L = register(stage, (_dt, now) => {
    const f = tval(pos, now);
    if (f !== last) { draw(f); last = f; }
    let moving = !tdone(pos, now);
    for (const q of decks) {
      const o = tval(q.o, now);
      if (o !== q.last) { deck(q, o); q.last = o; }
      if (!tdone(q.o, now)) moving = true;
    }
    return moving;
  });
  bag.add(L.unregister);

  const mid = P(W / 2, W / 2, zOf(0) + FH / 2), step = mid[1] - P(W / 2, W / 2, zOf(1) + FH / 2)[1];
  /** The floor at the pointer's height, the landings running up and back to the left. */
  function hit([sx, sy]) {
    const base = mid[1] + clamp((sx - mid[0]) * 0.35, -40, 0);
    const f = (base - sy) / step;
    return Math.abs(sx - 200) > 130 || f < -0.9 || f > N + 0.2 ? -1 : clamp(Math.round(f), 0, N - 1);
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    tset(pos, to, now, 0);
    decks.forEach((q) => tset(q.o, reach(Math.abs(q.k - to)), now, Math.abs(q.k - to) * stag));
    for (const el of [body, roof, sole]) el.sil.classList.toggle("hi", true);
    read.textContent = a < 0 ? "rest" : `floor ${a + 1}`;
    L.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "glasslift",
  means: "A glass elevator in a lattice shaft: the cabin travels to the floor at the pointer's height, and that landing runs out to meet it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[215, 70], [215, 240], [215, 125], null],
  mount,
});
