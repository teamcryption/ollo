/**
 * Property listing: five listing cards held in a small stand, each with a
 * picture of a house over its price line and two rows of facts. The pointer
 * opens the hand: the cards fan out wide about the clamp, and the one under
 * the pointer comes to the front and stands out of the fan, the others
 * following it in turn. At rest the hand is half closed, the middle card in
 * front and bright. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, FAV = 2, W = 23, H = 66, R0 = 3, PZ = 22, WIDE = 25, SHUT = 14, OUT = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-78, 0, 78], [78, 0, 78], [0, 0, PZ + R0 + H + OUT], [-36, 18, 0], [36, 18, 0], [66, 0, 20], [-66, 0, 20]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  { const [r, i] = rings(-38, -24, 38, 22, 8, 1.6); put(solid(g), prism(P, front, r, i, 0, 4)); }
  { const [r, i] = rings(-13, -18, 13, 14, 4, 1.2); put(solid(g), prism(P, front, r, i, 4, 9)); }

  // one card in its own plane: u across, v up from its foot
  const EDGE = rrect(-W, 0, W, H, 4, 5).map((s) => [s.u, s.v]);
  const PIC = rrect(-W + 4, 28, W - 4, H - 4, 2, 4).map((s) => [s.u, s.v]);
  // each card shows a different house
  const HOUSES = [
    { w: 9, e: 43, a: 53, c: -1 }, { w: 12, e: 41, a: 50, c: 1 }, { w: 11, e: 43, a: 56, c: 1 }, { w: 8, e: 47, a: 57, c: 1 }, { w: 13, e: 40, a: 53, c: -1 },
  ];
  const cards = HOUSES.map((o, k) => {
    const el = solid(g), pic = mk("path", { class: "nf lo" }, el.g), house = mk("path", { class: "nf" }, el.g), rows = mk("path", { class: "nf lo" }, el.g);
    return { k, o, el, pic, house, rows, a: tween(0), l: tween(0), y: tween(0), last: "" };
  });
  function draw(c, a, l, y) {
    const key = [a, l, y].map((v) => v.toFixed(2)).join();
    if (key === c.last) return;
    c.last = key;
    const s = Math.sin(rad(a)), q = Math.cos(rad(a));
    const at = (dy) => ([u, v]) => { const r = R0 + l + v; return P(u * q + r * s, y + dy, PZ + r * q - u * s); };
    const f = at(0), { w, e, a: ap, c: ch } = c.o, b = 33;
    put(c.el, { sil: poly(hull(EDGE.map(f).concat(EDGE.map(at(-1.8))))), crease: "" });
    c.pic.setAttribute("d", poly(PIC.map(f)) + seg(f([-W + 4, b]), f([-w, b])) + seg(f([w, b]), f([W - 4, b])));
    const slope = (ap - e) / (w + 3), cx = ch * w * 0.55, cz = ap - Math.abs(cx) * slope;
    c.house.setAttribute("d", open([[-w, e], [-w, b], [w, b], [w, e]].map(f)) + poly([[-w - 3, e], [0, ap], [w + 3, e]].map(f))
      + open([[cx - 1.6, cz + 1.6 * slope * ch], [cx - 1.6, cz + 5], [cx + 1.6, cz + 5], [cx + 1.6, cz - 1.6 * slope * ch]].map(f))
      + open([[-2.2, b], [-2.2, b + 6.5], [2.2, b + 6.5], [2.2, b]].map(f)));
    c.rows.setAttribute("d", poly([[-W + 4, 19], [1, 19], [1, 23.5], [-W + 4, 23.5]].map(f)) + seg(f([-W + 4, 13]), f([W - 4, 13])) + seg(f([-W + 4, 8]), f([8, 8])));
  }

  // the clamp in front of the fan, where every card turns
  const knob = solid(g);
  { const [r, i] = rings(-9, 2.5, 9, 10, 3, 1); put(knob, prism(P, front, r, i, 4, PZ + 13)); }
  { const c = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; c.push(P(4 * Math.cos(t), 10, PZ + 4 + 4 * Math.sin(t))); } mk("path", { class: "nf lo", d: poly(c) }, knob.g); }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) {
      draw(c, tval(c.a, now), tval(c.l, now), tval(c.y, now));
      if (!tdone(c.a, now) || !tdone(c.l, now) || !tdone(c.y, now)) moving = true;
    }
    const order = cards.slice().sort((p, q) => tval(p.y, now) - tval(q.y, now)), key = order.map((c) => c.k).join();
    if (key !== painted) { painted = key; for (const c of order) knob.g.before(c.el.g); }
    return moving;
  });
  bag.add(B.unregister);

  /** The card by the pointer's bearing about the clamp, on the cards' own plane, as the open fan stands. */
  const O = P(0, 0, PZ), ux = P(1, 0, PZ), uz = P(0, 0, PZ + 1);
  function hit([sx, sy]) {
    const u = (sx - O[0]) / (ux[0] - O[0]), v = (sy - O[1] - u * (ux[1] - O[1])) / (uz[1] - O[1]);
    const r = Math.hypot(u, v);
    if (r > R0 + H + OUT + 8 || v < -14) return -1;
    return clamp(Math.round((Math.atan2(u, v) * 180) / Math.PI / WIDE) + 2, 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, top = a < 0 ? FAV : a;
    act = a;
    cards.forEach((c, k) => {
      const d = Math.abs(k - top), delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(c.a, (k - 2) * (a < 0 ? SHUT : WIDE) + (a < 0 ? 3 : 0), now, delay);
      tset(c.l, a < 0 ? (d ? 0 : 3) : d ? 0 : OUT, now, delay);
      tset(c.y, -d * 3 - (k > top ? 0.5 : 0), now, 0);
      c.el.sil.classList.toggle("hi", k === top);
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
  name: "propertycard",
  means: "Five property listings in a stand: they fan out, and the card under the pointer comes to the front and stands out.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[110, 115], [195, 95], [285, 190], null],
  mount,
});
