/**
 * Kanban board: a standing board on two feet with three columns of task
 * cards, and one loose card between them. The pointer picks a column: the
 * loose card slides across the board into it, the cards there drop a place
 * to make room and stand proud of the board, staggered from the top. At rest
 * the loose card hangs over the edge between two columns, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many on a face, on tweens. The hit is read on the
 * board's face plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CW = 40, M = 5, W = 3 * CW + 2 * M, D = 6, Z0 = 16, SL = 19, CH = 16, HEAD = 9, H = Z0 + 4 * SL + HEAD + 2 * M;
const FILL = [3, 2, 1], PROUD = [1.6, 3.2, 1.6], OUT = 9;
const ZTOP = H - M - HEAD, colX = (c) => M + c * CW + 3.5;
const slotZ = (s) => ZTOP - (s + 1) * SL + 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, -16, 0], [W, -16, 0], [0, D + 18, 0], [W, D + 18, 0], [0, 0, H], [W, 0, H], [M, D + 22, H - 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const face = (ring, y) => poly(ring.map((q) => P(q.u, y, q.v)));

  // the two feet and their posts, then the board in front of the posts
  for (const x of [14, W - 14]) {
    const [fr, fi] = rings(x - 4, -16, x + 4, D + 18, 4, 1.3);
    put(solid(g), prism(P, front, fr, fi, 0, 4));
    const [pr, pi] = rings(x - 2.4, 0.6, x + 2.4, D - 0.6, 1.2, 0.5);
    put(solid(g), prism(P, front, pr, pi, 4, Z0 + 6));
  }
  const [wr, wi] = rings(0, 0, W, D, 2.4, 1.2);
  put(solid(g), prism(P, front, wr, wi, Z0, H));
  for (let c = 0; c < 3; c++) {
    const x = M + c * CW;
    mk("path", { d: face(rrect(x + 1.5, Z0 + M - 2, x + CW - 1.5, ZTOP + 1, 2.5, 4), D), class: "nf lo" }, g);
    // the column's heading: a short bar
    mk("path", { d: face(rrect(x + 4, ZTOP + 4, x + 18 + c * 4, ZTOP + 7.5, 1.6, 4), D), class: "nf" }, g);
  }

  const cards = [];
  for (let c = 0; c < 3; c++) for (let s = FILL[c] - 1; s >= 0; s--) cards.push({ c, s });
  const loose = { loose: true, c: 1, s: 0 };
  cards.push(loose);
  for (const k of cards) {
    k.el = solid(g);
    k.main = mk("path", { class: "nf" }, k.el.g);
    k.dim = mk("path", { class: "nf lo" }, k.el.g);
    // x, z and how far it stands proud, each its own tween
    k.rest = k.loose ? [colX(2) - 13, slotZ(0) + 3, 14] : [colX(k.c), slotZ(k.s + (k.c === 2 ? 1 : 0)), PROUD[k.c]];
    k.t = k.rest.map((v) => tween(v));
    k.last = "";
  }

  const pic = circ(3, 20);
  function draw(k, [x, z, out]) {
    const w = CW - 7, y = D + out, back = k.loose ? y - 2.6 : D;
    const [r, i] = rings(x, back, x + w, y, 1.3, 0.6);
    put(k.el, prism(P, front, r, i, z, z + CH));
    k.main.setAttribute("d", face(pic.map((q) => ({ u: x + w - 6 + q.u, v: z + 5.4 + q.v })), y));
    k.dim.setAttribute("d", seg(P(x + 4, y, z + CH - 4.5), P(x + w - 5, y, z + CH - 4.5)) + seg(P(x + 4, y, z + CH - 8.5), P(x + w * 0.55, y, z + CH - 8.5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const k of cards) {
      const v = k.t.map((t) => tval(t, now)), key = v.join();
      if (key !== k.last) { draw(k, v); k.last = key; }
      if (k.t.some((t) => !tdone(t, now))) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The column under the point, read on the board's face plane (y = D). */
  function hit([sx, sy]) {
    const a = P(0, D, 0), b = P(W, D, 0), u = (sx - a[0]) / (b[0] - a[0]);
    if (u < -0.03 || u > 1.03) return -1;
    const foot = lerp(a[1], b[1], u), rise = P(0, D, 0)[1] - P(0, D, H)[1];
    return sy > foot + 6 || sy < foot - rise - 6 ? -1 : clamp(Math.floor((u * W - M) / CW), 0, 2);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const k of cards) {
      const on = k.c === a, to = a < 0 ? k.rest : k.loose ? [colX(a), slotZ(0), OUT] : [colX(k.c), slotZ(k.s + (on ? 1 : 0)), on ? 4.5 : 1.6];
      const delay = k.loose || a < 0 ? 0 : (Math.abs(k.c - a) + k.s + 1) * stag;
      k.t.forEach((t, i) => tset(t, to[i], now, delay));
      k.el.sil.classList.toggle("hi", !!k.loose);
    }
    read.textContent = a < 0 ? "rest" : FILL[a] + 1 + " cards";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "kanbanboard",
  means: "A board with three columns of cards: the loose card slides into the column under the pointer, and the cards there move down for it.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[142, 127], [200, 160], [259, 185], null],
  mount,
});
