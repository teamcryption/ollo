/**
 * Online course: an open laptop used as a stage, with five thick lesson cards
 * stacked on its keys and a graduate's cap on the top of them. The pointer
 * picks a card by its height in the stack: that card and every one above it
 * slide out like a stair, staggered from it, and the cap rides on the last.
 * At rest the stack is a little uneven and the cap is bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a stack; the hit is read on the resting
 * stack's two near faces, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 5, W = 104, D = 66, H = 70, A = 0.2, T = 6.4, Z0 = 5, X0 = 12, X1 = 56, Y0 = 18, Y1 = 68, OUT = 34, REST = [5, 1, 7, 2, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.22);
  const at = (u, v, w) => [w * Math.cos(A) - v * Math.sin(A), W - u, Z0 + v * Math.cos(A) + w * Math.sin(A)];
  fit(C, [[0, 0, 0], [D, 0, 0], [0, W, 0], [D, W, 0], at(0, H, 0), at(W, H, 0)], 200, 166);
  const P = proj(C), front = facing(C), F = (u, v) => P(...at(u, v, 0));
  const g = mk("g", {}, svg);

  // the deck, with its keys, then the lid with a lesson playing: a picture, its lines and the progress bar
  const [br, bi] = rings(-2, 0, D, W, 5, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, Z0));
  let keys = "";
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) keys += poly(ringAt(P, rrect(8 + r * 11, 8 + c * 11.2, 17 + r * 11, 17.4 + c * 11.2, 1.6, 2), Z0));
  mk("path", { class: "nf lo", d: keys }, g);
  const lid = rrect(0, 0, W, H, 4, 6), on = (q) => poly(q.map((s) => F(s.u, s.v)));
  mk("path", { class: "sil", d: poly(hull(lid.map((s) => F(s.u, s.v)).concat(lid.map((s) => P(...at(s.u, s.v, -3.5)))))) }, g);
  mk("path", { class: "nf lo", d: on(rrect(3, 3.5, W - 3, H - 3, 2.4, 4)) + on(rrect(9, 22, 48, 60, 2, 4)) + seg(F(56, 57), F(94, 57)) + seg(F(56, 49), F(88, 49)) + seg(F(56, 41), F(94, 41)) + seg(F(9, 13), F(95, 13)) }, g);
  mk("path", { class: "nf", d: seg(F(9, 13), F(30, 13)) }, g);

  // the cards, bottom to top, with two lines and a tab on the strip that slides into view
  const cards = REST.map((y, k) => {
    const s = solid(g);
    return { k, z: Z0 + k * T, s, mark: mk("path", { class: "nf lo" }, s.g), y: tween(y), last: NaN };
  });
  function draw(c, y) {
    if (y === c.last) return;
    c.last = y;
    const [r, i] = rings(X0, Y0 + y, X1, Y1 + y, 2.4, 1.1), zt = c.z + T - 0.5, f = Y1 + y;
    put(c.s, prism(P, front, r, i, c.z, zt));
    c.mark.setAttribute("d", seg(P(X0 + 6, f - 6, zt), P(X1 - 8, f - 6, zt)) + seg(P(X0 + 6, f - 12, zt), P(X1 - 18, f - 12, zt)) + seg(P(X0 + 4, f, c.z + 2.9), P(X0 + 6 + c.k * 5, f, c.z + 2.9)));
  }

  // the cap: the round part, the square board, its button and the tassel over the near edge
  const cap = mk("g", {}, g), skull = solid(cap), board = solid(cap), cord = mk("path", { class: "nf" }, cap);
  const btn = mk("circle", { class: "dot m", r: 2.4 }, cap);
  const CX = 34, ZC = Z0 + N * T - 0.5;
  let capLast = NaN;
  function drawCap(y) {
    if (y === capLast) return;
    capLast = y;
    const cy = 41 + y, sh = (q) => q.map((s) => ({ ...s, u: s.u + CX, v: s.v + cy }));
    put(skull, prism(P, front, sh(circ(13, 32)), sh(circ(12, 32)), ZC, ZC + 10));
    const [r, i] = rings(CX - 21, cy - 21, CX + 21, cy + 21, 1.4, 1.2), zt = ZC + 12.5;
    put(board, prism(P, front, r, i, ZC + 10, zt));
    const e = [CX + 21.4, cy + 9], t = (dy, z) => P(e[0], e[1] + dy, z);
    cord.setAttribute("d", open([P(CX, cy, zt), P(e[0], e[1], zt), t(0, zt - 8)]) + poly([t(-1, zt - 8), t(1, zt - 8), t(2.2, zt - 16), t(-2.2, zt - 16)]));
    place(btn, P(CX, cy, zt + 0.6));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) { draw(c, tval(c.y, now)); if (!tdone(c.y, now)) moving = true; }
    drawCap(tval(cards[N - 1].y, now));
    return moving;
  });
  bag.add(B.unregister);

  /** The card at the pointer's height on the resting stack's near faces; the cap counts as the top card. */
  const o = P(0, 0, 0), ux = P(1, 0, 0)[0] - o[0], uz = o[1] - P(0, 0, 1)[1];
  function hit([sx, sy]) {
    const d = (sx - o[0]) / ux, near = X1 - Y1;
    if (d < X0 - Y1 - 8 || d > X1 - Y0 + 4) return -1;
    const x = d < near ? d + Y1 : X1, z = (P(x, x - d, 0)[1] - sy) / uz;
    return z < Z0 - 5 || z > Z0 + N * T + 46 ? -1 : clamp(Math.floor((z - Z0) / T), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const c of cards) {
      const y = a < 0 ? REST[c.k] : c.k < a ? 0 : OUT * (N - c.k) / (N - a);
      tset(c.y, y, now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
      c.s.sil.classList.toggle("hi", c.k === a);
    }
    board.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : N - a + (a === N - 1 ? " lesson" : " lessons");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "elearning",
  means: "Lesson cards stacked on a laptop under a graduate's cap: the card under the pointer slides out, and those above it follow like a stair.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[230, 142], [250, 220], [250, 245], null],
  mount,
});
