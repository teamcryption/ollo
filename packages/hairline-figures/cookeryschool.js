/**
 * Cookery school: the teacher's counter along the wall, a big mirror hung over
 * it on two arms, and four cook stations in front, each with a pot, a pan and
 * a board. The pointer picks a station: the mirror tilts so that station can see
 * the counter, and the lids lift, staggered from it. At rest the mirror leans a
 * little and is bright. The slider is the stagger.
 *
 * The pattern: one of four; the hit is on the station tops' plane, which never
 * moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, H = 82, LEAN = 14, HY = 22, HZ = 60, MH = 17, MX = [16, 100], TOP = 18;
const ST = [[12, 50], [68, 50], [12, 88], [68, 88]], TILT = [24, 34, 2, -8], LIFT0 = [0, 5, 0, 0];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, W, -5], [W, 0, -5], [W, W, -5], [0, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, b = 0.8, p = g) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const line = (d, cls = "nf", p = g) => mk("path", { d, class: cls }, p);

  box(0, 0, W, W, 5, 2, -5, 0);
  line(poly(fillet([P(0, W - 3, 0), P(0, W - 3, H), P(0, 0, H), P(W - 3, 0, H), P(W - 3, 0, 0), P(W - 3, 3, 0), P(3, 3, 0), P(3, W - 3, 0)], [1, 4, 4, 4, 1, 1, 1, 1])), "sil");
  line(open([P(3, W - 4, H - 2), P(3, 3, H - 2), P(W - 4, 3, H - 2)]) + seg(P(3, 3, 0), P(3, 3, H - 2)), "nf lo");
  // a rail of hanging pans on the side wall
  line(seg(P(3, 38, 62), P(3, 106, 62)));
  [[48, 8], [67, 6.4], [84, 7.4], [99, 5]].forEach(([y, r]) => {
    const c = 62 - 12 - r;
    line(seg(P(4, y, 62), P(4, y, c + r)));
    line(poly(Array.from({ length: 32 }, (_, i) => P(4, y + r * Math.cos(i * Math.PI / 16), c + r * Math.sin(i * Math.PI / 16)))), "");
    line(poly(Array.from({ length: 32 }, (_, i) => P(4, y + (r - 1.6) * Math.cos(i * Math.PI / 16), c + (r - 1.6) * Math.sin(i * Math.PI / 16)))), "nf lo");
  });
  // the teacher's counter: hob, bowl and board
  box(14, 11, 102, 33, 2, 1, 0, 20); box(12, 9, 104, 35, 3, 1.3, 20, 23);
  for (const x of [36, 58, 80]) line(seg(P(x, 33, 2), P(x, 33, 18)), "nf lo");
  for (const [x, r] of [[34, 7], [52, 6]]) line(poly(ringAt(P, disc(x, 22, r), 23)), "nf lo");
  drum(34, 22, 5.5, 23, 29, 1);
  line(poly(hull(ringAt(P, disc(74, 22, 4), 23).concat(ringAt(P, disc(74, 22, 8), 30)))), "sil"); line(poly(ringAt(P, disc(74, 22, 6.6), 30)), "nf lo");
  box(86, 15, 99, 29, 1.6, 0.8, 23, 24.4);

  // the mirror on its arms
  for (const x of MX) line(poly(hull([P(x - 1, 3, HZ + 1), P(x - 1, 3, HZ - 1), P(x + 1, HY, HZ + 1), P(x + 1, HY, HZ - 1)])), "");
  const edge = line("", "sil"), glass = line("", "nf lo"), shows = line("", "nf");

  const stations = ST.map(([x, y], k) => {
    const body = box(x + 1.5, y + 1.5, x + 34.5, y + 18.5, 2, 1, 0, TOP - 3), top = box(x, y, x + 36, y + 20, 3, 1.2, TOP - 3, TOP);
    line(seg(P(x + 18, y + 18.5, 2), P(x + 18, y + 18.5, TOP - 5)), "nf lo");
    drum(x + 10, y + 10, 6, TOP, TOP + 8, 1);
    const lid = mk("g", {}, g);
    const s = drum(x + 10, y + 10, 6.6, TOP + 8, TOP + 9.6, 1.2, lid); drum(x + 10, y + 10, 1.5, TOP + 9.6, TOP + 12, 0.5, lid);
    box(x + 21, y + 4, x + 33, y + 16, 1.6, 0.8, TOP, TOP + 1.4);
    line(poly(hull([0, 1, 2].flatMap((i) => ringAt(P, disc(x + 25 + i * 2, y + 10, 2.4 - i * 0.5, 14), TOP + 1.4 + i)))), "");
    return { k, x: x + 18, y: y + 10, body, top, lid, s, lift: tween(LIFT0[k]), last: NaN };
  });

  const tilt = tween(LEAN);
  let drawn = NaN;
  function mirror(t) {
    if (t === drawn) return;
    drawn = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t)), q = (x, v, o = 0) => P(x, HY + v * s + o * c, HZ + v * c - o * s);
    const pane = (i, o) => fillet([q(MX[0] + 2 + i, -MH + i, o), q(MX[0] + 2 + i, MH - i, o), q(MX[1] - 2 - i, MH - i, o), q(MX[1] - 2 - i, -MH + i, o)], [4, 4, 4, 4]);
    edge.setAttribute("d", poly(hull(pane(0, 0).concat(pane(0, 2)))));
    glass.setAttribute("d", poly(pane(2, 2)));
    // what it shows: the hob, the pot and the bowl from above, riding up as it tips
    const v = (t - LEAN) * 0.16, ring = (x, r) => poly(Array.from({ length: 36 }, (_, i) => q(x + r * Math.cos(i * Math.PI / 18), v + r * Math.sin(i * Math.PI / 18), 2)));
    shows.setAttribute("d", ring(34, 8.5) + ring(34, 6) + ring(54, 6.5) + ring(77, 9.5) + ring(77, 7));
  }
  const B = register(stage, (_dt, now) => {
    let m = !tdone(tilt, now);
    mirror(tval(tilt, now));
    for (const s of stations) {
      const z = tval(s.lift, now);
      if (z !== s.last) { s.last = z; s.lid.setAttribute("transform", `translate(0 ${(P(0, 0, z)[1] - P(0, 0, 0)[1]).toFixed(2)})`); }
      if (!tdone(s.lift, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -14 || y < -50 || x > W + 14 || y > W + 14) return -1;
    let best = 0, bd = Infinity;
    for (const s of stations) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s.k; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = stations[a >= 0 ? a : act];
    act = a;
    for (const s of stations) {
      const d = from ? Math.hypot(s.x - from.x, s.y - from.y) : 0;
      tset(s.lift, a < 0 ? LIFT0[s.k] : s.k === a ? 26 : d < 45 ? 11 : 4, now, d / 40 * stag);
      for (const q of [s.body, s.top]) q.sil.classList.toggle("hi", s.k === a);
    }
    tset(tilt, a < 0 ? LEAN : TILT[a], now, 0);
    edge.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : TILT[a] + 20 + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cookeryschool",
  means: "A cookery school: the mirror over the teacher's counter tilts to the station under the pointer, and the pot lids lift out from it.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[164, 181], [236, 217], [180, 240], null],
  mount,
});
