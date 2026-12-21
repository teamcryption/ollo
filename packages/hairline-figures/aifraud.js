/**
 * AI fraud check: cards ride a conveyor belt out of a scanner arch, and a
 * long reject tray runs beside the belt. The pointer picks a card by where it
 * is along the belt: that card is flagged and pushed off, arcing into the
 * tray, bright; its neighbours shuffle a little, staggered from it. At rest
 * one card already lies in the tray. The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by rest centre on screen x.
 */
const {
  Cam, facing, fit, lerp, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 132, BW = 14, BZ = 8, XS = [56, 73, 90, 107, 124], FAV = 2, TY = 24, TZ = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, -6, 0], [L + 4, -6, 0], [L + 4, 32, 0], [0, 32, 0], [24, -6, 34], [40, 21, 34]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(par); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // back pillar of the arch, the belt with its rollers' seams, the tray
  box(g, 24, -6, 34, -2, 0, 30, 2, 0.8);
  const belt = box(g, 0, 0, L, BW, 0, BZ, 5, 1.4);
  mk("path", { class: "nf lo", d: [20, 44, 68, 92, 116].map((x) => seg(P(x, BW, 1.5), P(x, BW, BZ - 1.5))).join("") }, belt.g);
  const tray = box(g, 46, 17, L + 2, 31, 0, TZ, 3, 1.4);
  mk("path", { class: "nf lo", d: seg(P(48, 17, TZ), P(48, 17, 0.6)) }, tray.g);
  // a card waiting to go in, then the front pillar and the beam with its scan line
  card(box(g, 4, 3, 16, 11, BZ, BZ + 1, 1.5, 0.6), 4, 3, BZ + 1);
  box(g, 24, 16, 34, 20, 0, 30, 2, 0.8);
  const beam = box(g, 22, -8, 36, 22, 30, 36, 3, 1.2);
  mk("path", { class: "nf dash", d: seg(P(29, -2, 29), P(29, 16, 29)) }, beam.g);

  function card(s, x0, y0, z) {
    mk("path", { class: "nf lo", d: seg(P(x0 + 1.5, y0 + 2, z), P(x0 + 10.5, y0 + 2, z)) + seg(P(x0 + 2, y0 + 4.5, z), P(x0 + 5, y0 + 4.5, z)) + seg(P(x0 + 5, y0 + 4.5, z), P(x0 + 5, y0 + 6.5, z)) + seg(P(x0 + 5, y0 + 6.5, z), P(x0 + 2, y0 + 6.5, z)) + seg(P(x0 + 2, y0 + 6.5, z), P(x0 + 2, y0 + 4.5, z)) }, s.g);
  }

  // the riding cards: each a thin plate with a stripe and a chip, pushed by one tween
  const cards = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    return { k, x, grp, s: null, t: tween(k === FAV ? 1 : 0), dx: tween(0), last: "" };
  });
  function draw(c, t, dx) {
    const key = t.toFixed(3) + dx.toFixed(3);
    if (key === c.last) return;
    c.last = key;
    const x0 = c.x - 6 + dx, y0 = 3 + (TY - 7) * t, z0 = lerp(BZ, TZ, t) + 9 * Math.sin(Math.PI * t);
    c.grp.replaceChildren();
    c.s = box(c.grp, x0, y0, x0 + 12, y0 + 8, z0, z0 + 1, 1.5, 0.6);
    card(c.s, x0, y0, z0 + 1);
    c.s.sil.classList.toggle("hi", c.hi);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    // cards in flight or in the tray are nearer: paint them last
    cards.slice().sort((a, b) => tval(a.t, now) - tval(b.t, now)).forEach((c) => g.appendChild(c.grp));
    cards.forEach((c) => { draw(c, tval(c.t, now), tval(c.dx, now)); if (!tdone(c.t, now) || !tdone(c.dx, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest card by its rest centre's screen x, inside the belt's band
  function hit([sx, sy]) {
    let best = -1, bd = 1e9;
    cards.forEach((c, k) => {
      const [cx, cy] = P(c.x, 7, BZ);
      const d = Math.abs(sx - cx);
      if (d < bd && Math.abs(sy - cy) < 34) { bd = d; best = k; }
    });
    return bd < 18 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, sel = a < 0 ? FAV : a;
    act = a;
    cards.forEach((c, k) => {
      const d = Math.abs(k - from), delay = from < 0 ? 0 : d * stag;
      tset(c.t, k === sel ? 1 : 0, now, delay);
      tset(c.dx, a < 0 || k === a ? 0 : Math.sign(k - a) * Math.max(0, 3 - d), now, delay);
      c.hi = k === sel; c.last = "";
    });
    read.textContent = a < 0 ? "rest" : "card " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aifraud",
  means: "AI fraud check: cards ride a belt out of a scanner arch; the card under the pointer is flagged and pushed off into the reject tray.",
  rules: [1, 2, 4, 6],
  range: [0, 45, 90],
  tour: [[220, 173], [281, 204], [312, 219], null],
  mount,
});
