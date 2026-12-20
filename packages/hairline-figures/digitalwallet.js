/**
 * Digital wallet: a thick phone that is also a wallet, a screen and its
 * speaker slit on the front, a strap with a snap folded over its edge, and a
 * pocket along the top with five bank cards fanned out of it. The pointer
 * picks a card by its angle in the fan: it slides up out of the pocket and
 * the cards beside it follow a little, staggered from it. At rest one card
 * stands taller, bright. The slider is the stagger.
 *
 * The pattern: one of many in a fan; the pick is the angle about the fan's
 * pivot on one fixed plane.
 */
const {
  Cam, circ, fillet, fit, hull, poly, proj, rad, rrect, seg, tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const N = 5, W = 74, D = 24, TOP = 84, PX = W / 2, PZ = 70, CW = 42, CL = 54, OUT = 28, FAV = 3;
const REST = [0, 3, 1, 9, 2], ang = (k) => rad(27 - 13.5 * k), yOf = (k) => 4.5 + k * 3.4;

/** The part of a polygon [u, z] above the pocket's lip. */
function above(pts) {
  const out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], ia = a[1] >= TOP, ib = b[1] >= TOP;
    if (ia) out.push(a);
    if (ia !== ib) out.push([a[0] + (b[0] - a[0]) * (TOP - a[1]) / (b[1] - a[1]), TOP]);
  });
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.88);
  const tip = (k, u, s) => { const c = Math.cos(ang(k)), n = Math.sin(ang(k)), v = CL + s; return [PX + u * c + v * n, yOf(k), PZ - u * n + v * c]; };
  const ext = [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0]];
  for (let k = 0; k < N; k++) ext.push(tip(k, -CW / 2, OUT), tip(k, CW / 2, OUT));
  fit(C, ext, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const on = (y) => (q) => P(q.u, y, q.v);

  // the phone: a rounded face with depth; the pocket's slot runs along its top
  const face = rrect(0, 0, W, TOP, 7, 8), body = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull([...face.map(on(0)), ...face.map(on(D))])) }, body);
  mk("path", { class: "nf lo", d: poly(rrect(1.2, 1.2, W - 1.2, TOP - 1.2, 6, 8).map(on(D))) + poly(rrect(5, 5, W - 5, TOP - 5, 4, 6).map(on(D))) + poly(rrect(W / 2 - 9, TOP - 11, W / 2 + 9, TOP - 8, 1.5, 4).map(on(D)))
    + seg(P(W / 2 - 9, D, 8.4), P(W / 2 + 9, D, 8.4)) + poly(rrect(5, 3, W - 5, D - 3, 3, 5).map((q) => P(q.u, q.v, TOP))) }, body);
  // the strap: over the right edge and onto the screen, with its snap
  const strap = rrect(W - 24, 34, W + 2.4, 52, 8, 8), sq = rrect(W - 6, 34, W + 2.4, 52, 1, 2);
  const sg = mk("g", {}, g);
  mk("path", { d: poly(hull([...sq.map(on(3)), ...sq.map(on(D + 2))])) }, sg);
  mk("path", { d: poly(strap.map(on(D + 2))) }, sg);
  mk("path", { class: "nf lo", d: poly(circ(4.4, 20).map((q) => P(W - 15 + q.u, D + 2, 43 + q.v))) + poly(circ(2, 14).map((q) => P(W - 15 + q.u, D + 2, 43 + q.v))) }, sg);

  const cards = [];
  for (let k = 0; k < N; k++) {
    const cg = mk("g", {}, g);
    cards.push({ k, sil: mk("path", { class: "sil" }, cg), cr: mk("path", { class: "nf lo" }, cg), s: tween(REST[k]), last: NaN });
  }
  const line = (r) => r.map((q) => [q.u, q.v]);
  const OUTER = line(rrect(-CW / 2, -OUT - 8, CW / 2, CL, 5, 6)), INNER = line(rrect(-CW / 2 + 1.2, -OUT - 7, CW / 2 - 1.2, CL - 1.2, 4, 6));
  const CHIP = fillet([[-17, CL - 27], [-7, CL - 27], [-7, CL - 19], [-17, CL - 19]], [1.6, 1.6, 1.6, 1.6], 3);
  function draw(o, s) {
    const c = Math.cos(ang(o.k)), n = Math.sin(ang(o.k)), y = yOf(o.k);
    const at = ([u, v]) => [PX + u * c + (v + s) * n, PZ - u * n + (v + s) * c], to = (yy) => ([x, z]) => P(x, yy, z);
    const a = above(OUTER.map(at));
    o.sil.setAttribute("d", poly(hull([...a.map(to(y)), ...a.map(to(y + 1.8))])));
    const f = to(y + 1.8), band = (v) => { const p = at([-CW / 2 + 1.2, v]), q = at([CW / 2 - 1.2, v]); return p[1] > TOP && q[1] > TOP ? seg(f(p), f(q)) : ""; };
    const chip = CHIP.map(at);
    o.cr.setAttribute("d", poly(above(INNER.map(at)).map(f)) + band(CL - 7) + band(CL - 13) + (chip.every((p) => p[1] > TOP) ? poly(chip.map(f)) : ""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const o of cards) { const s = tval(o.s, now); if (s !== o.last) { draw(o, s); o.last = s; } if (!tdone(o.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The card whose angle about the pivot is nearest the pointer's, on the pocket's middle plane. */
  function hit([sx, sy]) {
    const y = yOf(2), c = Math.cos(C.az), s = Math.sin(C.az), x = ((sx - C.ox) / C.S + y * s) / c, Y = x * s + y * c, z = (Y * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    const t = Math.atan2(x - PX, z - PZ), r = Math.hypot(x - PX, z - PZ);
    if (z < TOP - 14 || r > CL + OUT + 6 || Math.abs(t) > rad(58)) return -1;
    let best = 0;
    for (let k = 1; k < N; k++) if (Math.abs(ang(k) - t) < Math.abs(ang(best) - t)) best = k;
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const o of cards) {
      const d = Math.abs(o.k - a);
      tset(o.s, a < 0 ? REST[o.k] : d === 0 ? OUT : d === 1 ? 10 : d === 2 ? 3 : 0, now, from < 0 ? 0 : Math.abs(o.k - from) * stag);
      o.sil.classList.toggle("hi", o.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "card " + (N - a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "digitalwallet",
  means: "A phone that is a wallet, five cards fanned from its pocket: the card under the pointer slides out and its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[163, 90], [195, 106], [214, 115], null],
  mount,
});
