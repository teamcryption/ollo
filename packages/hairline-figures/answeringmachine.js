/**
 * Answering machine: a low rounded deck with a cassette well under a hinged
 * lid, a speaker grille, a row of message dots along its front and a message
 * lamp. When the pointer comes onto the deck the lid swings open on its far
 * hinge to show the tape, and the dots count up to the message under the
 * pointer, left to right, the lamp lit. At rest the lid is ajar and bright.
 * The slider is how far the lid opens.
 *
 * The pattern: a choice of one of many along a row (riffle); the hit is on
 * the fixed plane of the deck's top.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 66, D = 42, H = 12, HY = 4, LX0 = 5, LX1 = 36, LV = 20, T = 1.8, N = 6, REST = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [LX0, HY, H + LV + 2], [LX1, HY, H + LV + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the deck, with the well, the tape, the grille and the message row on its top
  const [o, i] = rings(0, 0, W, D, 7, 1.8);
  const deck = solid(g);
  put(deck, prism(P, front, o, i, 0, H));
  const tape = [poly(ringAt(P, rrect(LX0 + 1, HY + 1, LX1 - 1, HY + LV - 1, 2, 4), H)), poly(ringAt(P, rrect(LX0 + 5, HY + 4, LX1 - 5, HY + LV - 4, 1.5, 4), H))];
  for (const cx of [LX0 + 11, LX1 - 11]) tape.push(poly(ringAt(P, circ(2.6, 16).map((q) => ({ ...q, u: q.u + cx, v: q.v + HY + LV / 2 })), H)));
  for (let x = 44; x <= 60; x += 3.2) tape.push(seg(P(x, 7, H), P(x, 22, H)));
  tape.push(seg(P(5, D - 4, H * 0.45), P(W - 5, D - 4, H * 0.45)));
  mk("path", { class: "nf lo", d: tape.join("") }, deck.g);
  const dots = [];
  for (let k = 0; k < N; k++) { const d = flatDot(deck.g, C, 1.3, "dot off"); place(d, P(8 + k * 6.4, 33, H)); dots.push(d); }
  const lamp = flatDot(deck.g, C, 2.1, "dot m");
  place(lamp, P(56, 32, H));

  // the lid: a thin plate hinged along its far edge
  const lid = solid(g), ring = rrect(LX0, 0, LX1, LV, 2.5, 4), inner = rrect(LX0 + 1.2, 1.2, LX1 - 1.2, LV - 1.2, 1.5, 4);
  const at = (q, f, t) => P(q.u, HY + q.v * Math.cos(f) - t * Math.sin(f), H + 0.3 + q.v * Math.sin(f) + t * Math.cos(f));
  const ang = tween(REST);
  let drawn = NaN;
  function draw(deg) {
    if (deg === drawn) return;
    drawn = deg;
    const f = rad(deg);
    lid.sil.setAttribute("d", poly(hull(ring.map((q) => at(q, f, 0)).concat(ring.map((q) => at(q, f, T))))));
    lid.cr.setAttribute("d", poly(inner.map((q) => at(q, f, deg > 40 ? 0 : T))));
  }
  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(ang, a < 0 ? REST : open, performance.now(), 0);
    lid.sil.classList.toggle("hi", a < 0);
    dots.forEach((d, k) => d.setAttribute("class", a >= 0 && k <= a ? "dot m" : "dot off"));
    lamp.setAttribute("class", a < 0 ? "dot m" : "dot");
    read.textContent = a < 0 ? "rest" : "msg " + (a + 1);
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    if (x < -4 || x > W + 4 || y < -4 || y > D + 6) return -1;
    return clamp(Math.floor((x / W) * N), 0, N - 1);
  }
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { open = v; if (act >= 0) { tset(ang, open, performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "answeringmachine",
  means: "An answering machine: the cassette lid opens and the message dots count up to the one under the pointer, the lamp lit.",
  rules: [1, 4, 5, 8],
  range: [45, 70, 88],
  tour: [[124, 165], [190, 197], [230, 218], null],
  mount,
});
