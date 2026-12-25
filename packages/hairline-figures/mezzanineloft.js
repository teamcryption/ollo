/**
 * Mezzanine studio: a tall open-top room, two walls high with a two-storey
 * window, a kitchenette with fridge, sink and hob tucked under a raised bed
 * deck on posts, a ladder up to it and a café table in the open half. The
 * pointer near the deck raises it on its posts, highest close by, the ladder
 * stretching with it. At rest the pillow is bright. The slider is the reach.
 *
 * The pattern: one part answering distance (terrain), a spring on its
 * height, measured on the ground plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, open, poly, prism, proj, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 100, Y = 80, WH = 58, DX = 44, DY = 60, Z0 = 26, ZR = 28, LIFT = 18, DC = [24, 32];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, -4], [X, Y, -4], [X, 0, -4], [0, Y, -4], [0, 0, WH], [X, 0, WH], [0, Y, WH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const set = (s, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (...a) => set(solid(g), ...a);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const rect = (pts) => poly(pts.map((q) => P(...q)));

  // slab, two tall walls, the two-storey window on the back wall
  box(0, 0, X, Y, -4, 0, 3, 1.4);
  box(0, 0, X, 4, 0, WH, 1, 0.8);
  box(0, 4, 4, Y, 0, WH, 1, 0.8);
  line(rect([[56, 4, 6], [88, 4, 6], [88, 4, 52], [56, 4, 52]]) + seg(P(72, 4, 6), P(72, 4, 52)) + seg(P(56, 4, 29), P(88, 4, 29)), "nf");
  // the kitchenette along the side wall: cabinets, counter with sink and hob, the fridge
  box(4, 6, 16, 48, 0, 11, 0.8, 0.6);
  box(3.5, 5.5, 17, 48.5, 11, 12.5, 0.8, 0.6);
  line(poly(ringAt(P, rings(7, 12, 13, 20, 2.5, 1)[0], 12.5)) + poly(ringAt(P, circ(1.6, 12).map((q) => ({ ...q, u: q.u + 10, v: q.v + 34 })), 12.5)) + poly(ringAt(P, circ(1.6, 12).map((q) => ({ ...q, u: q.u + 10, v: q.v + 41 })), 12.5)));
  line(seg(P(16, 14, 6), P(16, 20, 6)) + seg(P(16, 30, 6), P(16, 36, 6)));
  box(4, 50, 16, 60, 0, 23, 1.2, 0.7);
  line(seg(P(16, 52, 13), P(16, 52, 19)));

  // the deck: two posts, slab, mattress, pillow, guard, ladder, all following one height
  const postA = solid(g), postB = solid(g), deck = solid(g), bed = solid(g), pillow = solid(g), guardA = solid(g), guardB = solid(g), ladder = mk("path", { class: "nf" }, g);
  const sp = spring(ZR);
  let last = -1;
  function draw() {
    const z = sp.x;
    if (Math.abs(z - last) < 0.01) return; last = z;
    set(postA, DX - 3, 4, DX, 7, 0, z, 0.6, 0.4);
    set(postB, DX - 3, DY - 3, DX, DY, 0, z, 0.6, 0.4);
    set(deck, 4, 4, DX, DY, z, z + 3, 1, 0.8);
    set(bed, 7, 7, 38, 34, z + 3, z + 7, 3, 1);
    set(pillow, 9, 9, 22, 15, z + 7, z + 9, 2.5, 0.8);
    set(guardA, 4, DY - 1.5, DX, DY, z + 3, z + 10, 0.6, 0.5);
    set(guardB, DX - 1.5, 4, DX, 36, z + 3, z + 10, 0.6, 0.5);
    const at = (t, y) => P(lerpX(t), y, t * (z + 3));
    let d = seg(at(0, 40), at(1, 40)) + seg(at(0, 52), at(1, 52));
    for (let k = 1; k < 7; k++) d += seg(at(k / 7, 40), at(k / 7, 52));
    ladder.setAttribute("d", d);
  }
  const lerpX = (t) => DX + 10 * (1 - t);

  // the café table and two stools in the open half
  const disk = (cx, cy, R, z0, z1) => { const s = solid(g), ring = circ(R, 14).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })), inner = circ(R - 0.8, 14).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })); put(s, prism(P, front, ring, inner, z0, z1)); };
  for (const [cx, cy] of [[70, 44], [86, 60]]) { disk(cx, cy, 1, 0, 8); disk(cx, cy, 4, 8, 9.5); }
  disk(80, 50, 1.2, 0, 14); disk(80, 50, 8, 14, 15.5);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let was = null;
  function aim(p) {
    let on = false, f = 0;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      if (wx > -4 && wx < X + 4 && wy > -4 && wy < Y + 4) { on = true; const d = Math.hypot(wx - DC[0], wy - DC[1]) / (45 * (0.6 + reach)); f = Math.max(0.12, Math.exp(-d * d)); }
    }
    sp.t = on ? Z0 + LIFT * f : ZR;
    deck.sil.classList.toggle("hi", on); pillow.sil.classList.toggle("hi", !on);
    const txt = on ? Math.round(sp.t * 8) + "cm" : "rest";
    if (txt !== was) { was = txt; read.textContent = txt; }
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mezzanineloft",
  means: "A tall studio with a bed deck over the kitchenette: the deck rises on its posts as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [0, 0.6, 1.4],
  tour: [[178, 186], [213, 213], [240, 190], null],
  mount,
});
