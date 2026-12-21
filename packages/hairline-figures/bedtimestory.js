/**
 * Bedtime story: a bunk bed (four posts, two decks, a ladder and a guard
 * rail), an open book on the top bunk's pillow end, and a night light on a
 * bedside table. The pointer across the room is the dimmer: the lamp's rays
 * shorten and the book closes as the light goes down. At rest the light is
 * at sixty per cent and the book is bright.
 *
 * The pattern: a continuous level (terrain's spring, on one number); the hit
 * is the pointer's screen x, which no geometry moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BL = 64, BW = 30, Z1 = 12, Z2 = 44, PT = 62, REST = 0.6;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [BL, BW + 30, 0], [BL, 0, PT], [0, BW + 30, 0], [0, 0, PT], [BL + 4, BW + 30, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y) => put(solid(g), prism(P, front, disc(x, y, 2.2, 16), null, 0, PT));
  const deck = (z) => { const [r, i] = rings(1, 1, BL - 1, BW - 1, 3, 1.2); put(solid(g), prism(P, front, r, i, z, z + 6)); };
  post(0, 0);
  deck(Z1); deck(Z2);
  // the guard rail along the top deck's near side, and a pillow at the head
  const [pr, pi] = rings(4, 4, 16, BW - 4, 4, 1.2);
  put(solid(g), prism(P, front, pr, pi, Z2 + 6, Z2 + 10));
  mk("path", { class: "nf sil", d: seg(P(0, BW, Z2 + 15), P(BL - 20, BW, Z2 + 15)) + seg(P(BL - 20, BW, Z2 + 15), P(BL - 20, BW, Z2 + 6)) }, g);
  // the book: two pages hinged on a spine lying across the bed
  const bookL = mk("path", { class: "sil" }, g), bookR = mk("path", { class: "sil" }, g);
  post(BL, 0); post(0, BW); post(BL, BW);
  // the ladder at the foot
  const rungs = [];
  for (let z = 8; z < Z2 + 4; z += 9) rungs.push(seg(P(BL + 1, BW - 4, z), P(BL + 1, BW - 14, z)));
  mk("path", { class: "nf sil", d: seg(P(BL + 1, BW - 4, 0), P(BL + 1, BW - 4, Z2 + 6)) + seg(P(BL + 1, BW - 14, 0), P(BL + 1, BW - 14, Z2 + 6)) + rungs.join("") }, g);

  // the bedside table and the night light on it
  const TX = 10, TY = BW + 18;
  const [tr, ti] = rings(TX - 9, TY - 9, TX + 9, TY + 9, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, 0, 20));
  put(solid(g), prism(P, front, disc(TX, TY, 4), disc(TX, TY, 3.2), 20, 22));
  put(solid(g), prism(P, front, disc(TX, TY, 0.9, 10), null, 22, 28));
  const shade = solid(g);
  shade.sil.setAttribute("d", poly(hull(ringAt(P, disc(TX, TY, 7, 28), 28).concat(ringAt(P, disc(TX, TY, 3.5, 20), 36)))));
  shade.cr.setAttribute("d", open(ringAt(P, disc(TX, TY, 2.8, 20), 36).slice(3, 12)));
  const rays = mk("path", { class: "nf dash" }, g);
  shade.g.before(rays);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(p) {
    if (Math.abs(p - last) < 0.002) return;
    last = p;
    const d = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (-0.2 + 0.16 * i), r0 = 10, r1 = 10 + 30 * p;
      if (p > 0.03) d.push(seg(P(TX + r0 * Math.cos(a + 0.6), TY + r0 * Math.sin(a + 0.6), 30), P(TX + r1 * Math.cos(a + 0.6), TY + r1 * Math.sin(a + 0.6), 30 + 4 * p)));
    }
    rays.setAttribute("d", d.join(""));
    const phi = lerp(Math.PI * 0.47, 0.12, p), bx = 34, y0 = 8, y1 = 22, w = 10, z = Z2 + 6.4;
    const page = (s) => poly(fillet([P(bx, y0, z), P(bx, y1, z), P(bx + s * w * Math.cos(phi), y1, z + w * Math.sin(phi)), P(bx + s * w * Math.cos(phi), y0, z + w * Math.sin(phi))], [0.5, 0.5, 1.5, 1.5], 3));
    bookL.setAttribute("d", page(-1));
    bookR.setAttribute("d", page(1));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(p, on) {
    sp.t = p;
    bookL.classList.toggle("hi", !on); bookR.classList.toggle("hi", !on);
    shade.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round(p * 100) + "%" : "rest";
    B.wake();
  }
  set(REST, false);
  bag.add(pointer(stage, {
    move: ([sx]) => set(clamp((sx - 90) / 220, 0, 1), true),
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bedtimestory",
  means: "Bedtime story: the pointer across the room dims the night light, its rays shorten and the book on the top bunk closes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 160], [200, 160], [110, 170], null],
  mount,
});
