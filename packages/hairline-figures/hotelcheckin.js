/**
 * Hotel check-in: a front desk before a wall of key pigeonholes, a card
 * encoder on the desk holding four key cards, a bell, and a guest with a
 * rolling suitcase waiting in front. The pointer picks a card by where it
 * stands: it slides up out of the encoder, its neighbours rise a little,
 * staggered from it. At rest one card is half out, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, FAV = 2, LIFT = 13, CZ = 35, CH = 13, ROOMS = ["104", "211", "305", "412"];
const CX = (k) => 31 + k * 13;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, -4], [130, 0, -4], [0, 84, -4], [130, 84, -4], [8, 2, 62], [122, 2, 62]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const blob = (x, y, rr, z0, s) => { const pts = []; for (const [r, z] of rr) pts.push(...ringAt(P, disc(x, y, r), z0 + z)); return mk("path", { d: poly(hull(pts)), class: s || "" }, g); };
  const rect = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  box(0, 0, 130, 84, -4, 0, 6, 2);
  box(8, 2, 122, 7, 0, 62, 1.5, 0.7);
  let d = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) d += rect(7, 20 + c * 15, 31 + c * 15, 36 + r * 8, 42 + r * 8);
  mk("path", { d, class: "nf lo" }, g);
  box(14, 28, 104, 44, 0, 30, 2, 1);
  mk("path", { d: seg(P(14.5, 44, 7), P(103.5, 44, 7)) + seg(P(14.5, 44, 24), P(103.5, 44, 24)), class: "nf lo" }, g);
  box(11, 26, 107, 47, 30, 33, 2, 1);
  box(27, 30, 85, 33.5, 33, 39, 1, 0.5);

  const cards = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), stripe = mk("path", { class: "nf lo" }, s.g);
    cards.push({ k, s, stripe, z: tween(k === FAV ? 7 : 0), last: NaN });
  }
  box(27, 35.5, 85, 38, 33, 40, 1, 0.5);
  box(91, 33, 101, 41, 33, 34.5, 3, 1);
  blob(96, 37, [[4, 0], [3.6, 1.6], [2.6, 3], [1, 3.8]], 34.5, "nf");
  // the guest: a body and a head, then the suitcase beside them
  blob(66, 64, [[6.5, 0], [6.5, 4], [5.5, 30], [3, 33]], 0);
  blob(66, 64, [[2.2, 0], [4.5, 2.5], [4.6, 5], [3.6, 8], [1.2, 9.4]], 34);
  box(82, 58, 100, 67, 1.5, 27, 3, 1);
  mk("path", { d: open([P(87, 62.5, 27), P(87, 62.5, 37), P(95, 62.5, 37), P(95, 62.5, 27)]) + seg(P(88, 67, 8), P(88, 67, 22)) + seg(P(94, 67, 8), P(94, 67, 22)), class: "nf" }, g);
  for (const x of [85, 97]) blob(x, 66.5, [[1.6, 0], [1.6, 1.6]], 0);

  function draw(c, z) {
    if (z === c.last) return;
    c.last = z;
    const x0 = CX(c.k), [a, i] = rings(x0, 34, x0 + 10, 35.2, 0.5, 0.25);
    put(c.s, prism(P, front, a, i, CZ + z, CZ + z + CH));
    c.stripe.setAttribute("d", seg(P(x0 + 1, 35.2, CZ + z + CH - 3), P(x0 + 9, 35.2, CZ + z + CH - 3)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cards.map((c) => P(CX(c.k) + 5, 34.6, CZ + CH));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 10 && Math.abs(mids[best][1] - sy) < 30 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? 7 : 0) : dd === 0 ? LIFT : dd === 1 ? 3 : 0;
      tset(c.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "room " + ROOMS[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelcheckin",
  means: "A hotel front desk with a guest and suitcase: the key card under the pointer slides up out of the encoder.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[180, 108], [199, 118], [218, 127], null],
  mount,
});
