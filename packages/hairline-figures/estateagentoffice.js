/**
 * Estate agent's office: a cutaway of two walls on one floor. The back wall's
 * big window carries a rail of four hanging listing cards, each a photo and
 * two lines; the side wall has a key board. In the room, a desk with a
 * drawer pedestal and a model house on it, an office chair behind and two
 * client chairs in front. The pointer picks a card along the window: it
 * swings out into the room on its wires, and the cards beside it sway,
 * staggered from it. At rest one card hangs half swung, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the card whose rest
 * centre is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 90, D = 70, HW = 50, CX = [16, 29, 42, 55], CWD = 10, CH = 14, TOP = 38, YC = 2.5, FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-4, -4, -3], [W, D, -3], [W, -4, -3], [-4, D, -3], [-4, -4, HW], [W, -4, HW], [-4, D, HW]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.5) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);

  box(-4, -4, W, D, -3, 0, 3, 1.4);
  box(0, -4, W, 0, 0, HW, 1.2, 0.6);
  box(-4, -4, 0, D, 0, HW, 1.2, 0.6);
  // the shop window, its sill and the card rail
  line(poly(rrect(12, 12, 69, 45, 1.2, 2).map((q) => P(q.u, 0, q.v))) + seg(P(12, 0, 12), P(12, 3, 12)) + seg(P(12, 3, 12), P(69, 3, 12)), "nf");
  line(seg(P(13, YC, 42), P(68, YC, 42)), "nf");
  const cards = CX.map((x0, k) => ({ k, x0, el: mk("path", { class: "sil" }, g), det: mk("path", { class: "nf lo" }, g), th: tween(k === FAV ? 38 : k === 3 ? 6 : 0), last: NaN }));
  // the key board on the side wall
  line(poly(rrect(22, 20, 44, 36, 1, 2).map((q) => P(0, q.u, q.v))), "nf");
  line([25, 30.5, 36, 41].map((y) => seg(P(0, y, 33), P(0, y, 29)) + seg(P(0, y, 27), P(0, y, 23))).join(""));
  // the office chair, the desk and its model house, the client chairs
  line(seg(P(49, 26, 0.5), P(49, 26, 11)) + seg(P(44, 26, 0.5), P(54, 26, 0.5)) + seg(P(49, 21, 0.5), P(49, 31, 0.5)), "nf");
  box(44, 20, 54, 21.6, 13, 27); box(44, 21, 54, 30, 11, 13);
  box(30, 35, 41, 49, 0, 18); line(seg(P(31, 49, 6), P(40, 49, 6)) + seg(P(31, 49, 12), P(40, 49, 12)));
  box(67, 35, 70, 49, 0, 18);
  box(28, 33, 72, 51, 18, 20.5, 1.2, 0.6);
  box(52, 38, 62, 46, 20.5, 27, 0.6, 0.4);
  { const s = solid(g), pts = [[51, 37, 27], [63, 37, 27], [63, 47, 27], [51, 47, 27], [51, 42, 32], [63, 42, 32]].map((q) => P(...q));
    put(s, { sil: poly(hull(pts)), crease: open([P(51, 42, 32), P(63, 42, 32), P(63, 47, 27)]) });
    line(poly(rrect(43, 20.5, 45, 24.5, 0.3, 2).map((q) => P(62, q.u, q.v)))); }
  for (const x of [34, 56]) {
    line(seg(P(x + 1, 57, 0), P(x + 1, 57, 10)) + seg(P(x + 7, 57, 0), P(x + 7, 57, 10)) + seg(P(x + 1, 63.5, 0), P(x + 1, 63.5, 10)) + seg(P(x + 7, 63.5, 0), P(x + 7, 63.5, 10)), "nf");
    box(x, 56, x + 8, 64, 10, 12); box(x, 63, x + 8, 64.6, 12, 24);
  }

  function draw(c, th) {
    const s = Math.sin(rad(th)), co = Math.cos(rad(th)), at = (u, t) => P(u, YC + t * s, TOP - t * co);
    const x0 = c.x0, x1 = x0 + CWD;
    c.el.setAttribute("d", poly(rrect(x0, 0, x1, CH, 0.6, 2).map((q) => at(q.u, q.v))));
    c.det.setAttribute("d", poly(rrect(x0 + 1.4, 1.4, x1 - 1.4, 8, 0.4, 2).map((q) => at(q.u, q.v))) + seg(at(x0 + 1.4, 10), at(x1 - 1.4, 10)) + seg(at(x0 + 1.4, 12), at(x1 - 3.5, 12)) +
      seg(P(x0 + 2, YC, 42), at(x0 + 2, 0)) + seg(P(x1 - 2, YC, 42), at(x1 - 2, 0)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) { const th = tval(c.th, now); if (th !== c.last) { draw(c, th); c.last = th; } if (!tdone(c.th, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cards.map((c) => P(c.x0 + CWD / 2, YC, TOP - CH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 15 && Math.abs(mids[best][1] - sy) < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, k) => {
      const d = Math.abs(k - a), t = a < 0 ? (k === FAV ? 38 : k === 3 ? 6 : 0) : d === 0 ? 66 : d === 1 ? 20 : 6;
      tset(c.th, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `home ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "estateagentoffice",
  means: "An estate agent's office with a window of hanging listing cards, a desk and a model house: the card under the pointer swings out.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[213, 113], [232, 123], [271, 142], null],
  mount,
});
