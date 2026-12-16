/**
 * Tape perforator: a Wheatstone keyboard perforator, a cast base with three
 * round plunger keys in front and a punch housing behind, the paper tape
 * lying across its top under the punch head. The pointer chooses a key: it
 * presses down and the tape advances by one step per key, its holes sliding
 * along. At rest the left key is half down and bright. The slider is the step.
 *
 * The pattern: a discrete choice (bookshelf, pick by x) on the plane of the
 * deck, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, unproj, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const KX = [-24, 0, 24], KY = 15, KR = 7, DECK = 14, TOP = 30, TY0 = -21, TY1 = -9, PITCH = 6;
const NAME = ["dot", "space", "dash"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let STEP = value * 8, over = -1;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-52, -32, 0], [52, 32, 0], [52, -32, 0], [-52, 32, 0], [-52, -32, TOP + 1], [52, -32, TOP + 1], [0, -26, TOP + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  block(-52, -32, 52, 32, 5, 1.6, 0, DECK);
  block(-50, -30, 50, -3, 4, 1.4, DECK, TOP);
  // the tape: a thin strip with its thickness line, feed holes in the middle, code holes either side
  const tape = block(-50, TY0, 50, TY1, 0.8, 0.5, TOP, TOP + 0.8);
  const holes = [];
  for (let i = 0; i < 17; i++) {
    holes.push({ i, y: (TY0 + TY1) / 2, el: flatDot(tape.g, C, 0.7, "dot off") });
    if (i % 3 !== 1) holes.push({ i, y: TY0 + 2.4, el: flatDot(tape.g, C, 1.1, "dot m") });
    if (i % 2 === 0) holes.push({ i, y: TY1 - 2.4, el: flatDot(tape.g, C, 1.1, "dot m") });
  }
  // the punch head bridging the tape, and its guide pin
  block(-7, -27, 7, -5, 3, 1.2, TOP + 0.8, TOP + 8);
  put(solid(g), prism(P, front, circ(2.2, 20).map((q) => ({ ...q, v: q.v - 16 })), circ(1.3, 20).map((q) => ({ ...q, v: q.v - 16 })), TOP + 8, TOP + 10));
  const keys = KX.map((x, k) => {
    const collar = solid(g);
    put(collar, prism(P, front, circ(KR + 2.5, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + KY })), circ(KR + 1.3, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + KY })), DECK, DECK + 1.5));
    const el = solid(g), ring = circ(KR, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + KY })), inner = circ(KR - 1.2, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + KY }));
    const rest = k === 0 ? 2.5 : k === 2 ? 0.8 : 0;
    return { k, x, el, ring, inner, rest, tw: tween(rest), drawn: NaN };
  });
  const adv = tween(3);
  let lastAdv = NaN;

  function draw(now) {
    for (const key of keys) {
      const d = clamp(tval(key.tw, now), 0, 5);
      if (d === key.drawn) continue;
      key.drawn = d;
      put(key.el, prism(P, front, key.ring, key.inner, DECK + 1.5, DECK + 11 - d));
    }
    const a = tval(adv, now);
    if (a === lastAdv) return;
    lastAdv = a;
    for (const h of holes) {
      const span = 17 * PITCH, x = -48 + (((h.i * PITCH + a) % span) + span) % span * (96 / span);
      place(h.el, P(x, h.y, TOP + 0.8));
    }
  }
  const B = register(stage, (dt, now) => { draw(now); return keys.some((k) => !tdone(k.tw, now)) || !tdone(adv, now); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    keys.forEach((key) => {
      tset(key.tw, over < 0 ? key.rest : key.k === over ? 5 : 0, now, over < 0 ? 0 : Math.abs(key.k - over) * 40);
      key.el.sil.classList.toggle("hi", over < 0 ? key.k === 0 : key.k === over);
    });
    tset(adv, over < 0 ? 3 : 3 + (over + 1) * STEP, now, 60);
    read.textContent = over < 0 ? "rest" : `${NAME[over]} ${((over + 1) * STEP * 0.1).toFixed(1)} cm`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DECK);
      let k = -1;
      if (x > -56 && x < 56 && y > -36 && y < 40) { let bd = Infinity; KX.forEach((kx, i) => { const d = Math.abs(kx - x); if (d < bd) { bd = d; k = i; } }); }
      if (k !== over) { over = k; retarget(); }
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { STEP = v * 8; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "tapeperforator",
  means: "A Wheatstone tape perforator: the key under the pointer punches down and the paper tape advances.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[170, 168], [214, 178], [258, 196], null],
  mount,
});
