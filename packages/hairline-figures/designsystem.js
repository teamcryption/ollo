/**
 * Design system: a drawer of interface parts, each in a slot cut to its
 * shape: a card, buttons, a toggle, a slider, a field, a menu, an avatar and
 * the small controls. The pointer picks a part: it lifts clear of its slot
 * and the parts round it rise after it, by distance. At rest the parts sit
 * at uneven heights, the toggle bright. The slider is the stagger.
 *
 * The pattern: one of many (riffle) on a plane; the hit is on the drawer's
 * top, where the slots are, which never moves.
 */
const {
  Cam, clamp, extremes, facing, fit, poly, prism, proj, ringAt, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 128, Y1 = 94, H = 16, TH = 6, UP = 32, FAV = 2;
// x0, y0, x1, y1, corner, rest height, name, raised bits [x0, y0, x1, y1, r, h], lines [x0, y0, x1, y1]
const PARTS = [
  [7, 7, 43, 55, 4, 4, "card", [[11, 11, 39, 32, 2.5, 2]], [[12, 38, 38, 38], [12, 43, 38, 43], [12, 48, 27, 48]]],
  [50, 7, 90, 23, 8, 4, "button", [], [[61, 15, 79, 15]]],
  [97, 7, 121, 21, 7, 6, "toggle", [[108, 8.5, 119.5, 19.5, 5.5, 3]], []],
  [50, 30, 90, 37, 3.5, 3, "slider", [[70, 28.5, 80, 38.5, 5, 3]], [[54, 33.5, 69, 33.5]]],
  [98, 28, 120, 50, 11, 4, "avatar", [[104, 34, 114, 44, 5, 3]], []],
  [50, 44, 90, 56, 3, 5, "field", [], [[55, 47, 55, 53], [59, 50, 74, 50]]],
  [7, 62, 22, 77, 3, 5, "checkbox", [[11, 66, 18, 73, 1.5, 2]], []],
  [28, 62, 43, 77, 7.5, 3, "radio", [[32, 66, 39, 73, 3.5, 2]], []],
  [7, 82, 43, 89, 3.5, 3, "progress", [[8.5, 83.5, 30, 87.5, 2, 1.5]], []],
  [50, 63, 90, 89, 4, 4, "menu", [[53, 66, 87, 73, 2, 1.5]], [[56, 78, 80, 78], [56, 84, 74, 84]]],
  [97, 57, 121, 89, 4, 5, "tabs", [[100, 60, 108, 67, 2, 2]], [[111, 63, 118, 63], [101, 73, 117, 73], [101, 78, 117, 78], [101, 83, 111, 83]]],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, 0], [X1, Y1 + 5, 0], [X1, 0, 0], [0, Y1 + 5, 0], [10, 10, H + UP]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (el, b, r, i, z0, z1) => { const [o, n] = rings(b[0], b[1], b[2], b[3], r, i); put(el, prism(P, front, o, n, z0, z1)); };

  // the drawer: its body, a front board with a pull, and the slots
  const body = solid(g);
  block(body, [0, 0, X1, Y1], 4, 1.6, 0, H);
  block(solid(g), [44, Y1, 84, Y1 + 5], 2, 0.8, 5, 10);
  const parts = PARTS.map((q, k) => ({ k, b: q, cx: (q[0] + q[2]) / 2, cy: (q[1] + q[3]) / 2, z: tween(q[5]), last: NaN }));
  for (const p of parts) {
    const [x0, y0, x1, y1, r] = p.b;
    mk("path", { class: "nf", d: poly(ringAt(P, rrect(x0 - 1, y0 - 1, x1 + 1, y1 + 1, r + 0.8, 5), H)) }, g);
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x0 + 0.8, y0 + 0.8, x1 - 0.8, y1 - 0.8, Math.max(1, r - 0.8), 5), H)) }, g);
  }
  for (const p of parts) {
    const [x0, y0, x1, y1, r, , , bits] = p.b, q = mk("g", {}, g);
    p.ring = rrect(x0, y0, x1, y1, r, 8); p.inner = rrect(x0 + 1.1, y0 + 1.1, x1 - 1.1, y1 - 1.1, Math.max(0.8, r - 1.1), 8);
    p.ends = extremes(P, p.ring);
    p.drop = mk("path", { class: "nf dash" }, q);
    p.el = solid(q);
    p.lines = mk("path", { class: "nf lo" }, q);
    p.bits = bits.map((b) => ({ b, el: solid(q) }));
  }
  function draw(p, lift) {
    if (lift === p.last) return;
    p.last = lift;
    const z = H + lift, z0 = Math.max(H, z - TH);
    put(p.el, prism(P, front, p.ring, p.inner, z0, z));
    p.drop.setAttribute("d", z0 > H + 2 ? p.ends.map((e) => seg(P(e.u, e.v, H), P(e.u, e.v, z0))).join("") : "");
    p.lines.setAttribute("d", p.b[8].map((l) => seg(P(l[0], l[1], z), P(l[2], l[3], z))).join(""));
    for (const t of p.bits) block(t.el, t.b, t.b[4], 0.8, z, z + t.b[5]);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of parts) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  /** The part whose slot is nearest the pointer on the drawer's top. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H + 4);
    if (x < -4 || x > X1 + 4 || y < -4 || y > Y1 + 4) return -1;
    let best = -1, bd = Infinity;
    for (const p of parts) { const d = Math.hypot(x - clamp(x, p.b[0], p.b[2]), y - clamp(y, p.b[1], p.b[3])); if (d < bd) { bd = d; best = p.k; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const p of parts) {
      const d = from < 0 ? 0 : Math.hypot(p.cx - parts[from].cx, p.cy - parts[from].cy);
      tset(p.z, a < 0 ? p.b[5] : p.k === a ? UP : clamp(17 - d * 0.22, 2, 12), now, (d / 30) * stag);
      p.el.sil.classList.toggle("hi", p.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : parts[a].b[6];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "designsystem",
  means: "A drawer of interface parts, each in its slot: the one under the pointer lifts out and those round it rise after.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[207, 172], [181, 108], [224, 225], null],
  mount,
});
