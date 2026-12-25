/**
 * House valuation: a gabled house with its porch, chimney and hedge on a
 * round-cornered platform, the platform on a scissor lift, and a measuring
 * column beside it with a tick at every step and a slide that points at the
 * platform. The pointer's height is the price: the platform rises to it and
 * the slide climbs the column with it. At rest the house stands a third of
 * the way up, bright. The slider is how far the lift may travel.
 *
 * The pattern: a continuous follow (one spring) on the pointer's screen y,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 92, BY = 72, Z0 = 6, LOW = 9, RISE = 50, REST = 0.36, CX = 13, CY = 50;
const HX0 = 34, HX1 = 82, HY0 = 14, HY1 = 56, WALL = 19, GAB = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.15), TOPZ = Z0 + LOW + RISE + 4;
  fit(C, [[0, 0, 0], [BX, 0, 0], [0, BY, 0], [BX, BY, 0], [HX0, 35, TOPZ + WALL + GAB + 4], [CX, CY, 104]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, BX, BY, 8, 1.8); put(solid(g), prism(P, front, r, i, 0, Z0)); }

  // the measuring column, its ticks, long at every fifth
  const move = (ring) => ring.map((q) => ({ ...q, u: q.u + CX, v: q.v + CY }));
  put(solid(g), prism(P, front, move(circ(9, 32)), move(circ(7.8, 32)), Z0, Z0 + 3));
  { const [r, i] = rings(CX - 5.5, CY - 5, CX + 5.5, CY + 5, 1.6, 0.8); put(solid(g), prism(P, front, r, i, Z0 + 3, 102)); }
  let tk = "";
  for (let k = 0; k <= 20; k++) { const z = 13 + k * 4.2; tk += seg(P(CX - 4.4, CY + 5, z), P(CX + (k % 5 ? -0.6 : 4.2), CY + 5, z)); }
  mk("path", { class: "nf lo", d: tk }, g);
  const slide = solid(g);

  // the lift: two pairs of crossed legs, and the platform on them
  const legs = mk("g", {}, g), leg = [0, 1, 2, 3].map(() => mk("path", { class: "sil" }, legs));
  const rods = mk("path", { class: "sil" }, legs), leg2 = [0, 1, 2, 3].map(() => mk("path", { class: "sil" }, legs)), pins = mk("path", { class: "sil" }, legs), deck = solid(g);

  const path = (cls) => mk("path", { class: cls }, g);
  const chim = path("sil"), body = path("sil"), roof = path("sil"), marks = path("nf lo"), porch = solid(g), posts = path("sil"), proof = path("sil"), step = solid(g), hedge = solid(g);

  let last = NaN;
  function draw(t) {
    if (Math.abs(t - last) < 1e-4) return;
    last = t;
    const zd = Z0 + LOW + t * RISE, z = zd + 4;
    // legs cross in the platform's long face, and shorten their stance as they rise
    const a = lerp(28, 25, t), x0 = 58 - a, x1 = 58 + a, yf = 60, yb = 14, mid = (Z0 + zd) / 2;
    const bar = (xa, za, xb, zb, y) => { const dx = xb - xa, dz = zb - za, l = Math.hypot(dx, dz), nx = -dz / l * 1.5, nz = dx / l * 1.5; return poly([P(xa + nx, y, za + nz), P(xb + nx, y, zb + nz), P(xb - nx, y, zb - nz), P(xa - nx, y, za - nz)]); };
    const lo = Z0 + 1.5, hi = zd - 0.5;
    for (const [set, y] of [[leg, yb], [leg2, yf]]) {
      set[0].setAttribute("d", bar(x0, lo, x1, mid, y - 1)); set[2].setAttribute("d", bar(x0, mid, x1, hi, y - 1));
      set[1].setAttribute("d", bar(x1, lo, x0, mid, y)); set[3].setAttribute("d", bar(x1, mid, x0, hi, y));
    }
    rods.setAttribute("d", [[x0, lo], [x0, mid], [x1, mid], [x1, lo]].map(([x, q]) => poly(hull([yb, yf].flatMap((y) => Array.from({ length: 10 }, (_, i) => P(x + 1.1 * Math.cos(i * 0.628), y, q + 1.1 * Math.sin(i * 0.628))))))).join(""));
    const dot = (x, zz) => poly(Array.from({ length: 12 }, (_, i) => P(x + 1.7 * Math.cos(i * Math.PI / 6), yf + 0.5, zz + 1.7 * Math.sin(i * Math.PI / 6))));
    pins.setAttribute("d", [[x0, lo + 0.6], [x1, lo + 0.6], [x0, mid], [x1, mid], [58, (lo + mid) / 2], [58, (mid + hi) / 2]].map((q) => dot(...q)).join(""));
    { const [r, i] = rings(26, 6, 90, 68, 5, 1.4); put(deck, prism(P, front, r, i, zd, z)); }
    { const [r, i] = rings(CX - 8, CY - 7.5, CX + 13, CY + 7.5, 2, 0.9); put(slide, prism(P, front, r, i, zd - 3, zd + 6)); }

    // the house: its gable to the front left, the ridge running back
    const xm = (HX0 + HX1) / 2, e = 3, ap = z + WALL + GAB, ez = z + WALL - 2.2, sl = (xa) => ap - (Math.abs(xa - xm) / (HX1 - xm)) * GAB;
    const wall = []; for (const y of [HY0, HY1]) wall.push(P(HX0, y, z), P(HX1, y, z), P(HX0, y, z + WALL), P(HX1, y, z + WALL), P(xm, y, ap));
    body.setAttribute("d", poly(hull(wall)));
    const Y = HY1 + 3, Yb = HY0 - 2, T = 3;
    roof.setAttribute("d", poly([P(xm, Y, ap + T), P(HX1 + e, Y, ez + T), P(HX1 + e, Yb, ez + T), P(xm, Yb, ap + T)]) + poly([P(HX0 - e, Y, ez), P(xm, Y, ap), P(HX1 + e, Y, ez), P(HX1 + e, Y, ez + T), P(xm, Y, ap + T), P(HX0 - e, Y, ez + T)]));
    const c = []; for (const x of [42, 48]) for (const y of [22, 29]) for (const q of [sl(x) - 4, ap + 7]) c.push(P(x, y, q));
    chim.setAttribute("d", poly(hull(c)));
    const f = (xa, za, xb, zb) => poly([P(xa, HY1, z + za), P(xb, HY1, z + za), P(xb, HY1, z + zb), P(xa, HY1, z + zb)]) + seg(P((xa + xb) / 2, HY1, z + za), P((xa + xb) / 2, HY1, z + zb));
    const s = (ya, za, yb, zb) => poly([P(HX1, ya, z + za), P(HX1, yb, z + za), P(HX1, yb, z + zb), P(HX1, ya, z + zb)]) + seg(P(HX1, (ya + yb) / 2, z + za), P(HX1, (ya + yb) / 2, z + zb));
    marks.setAttribute("d", f(64, 5, 77, 14) + f(52, 20, 64, 28) + s(20, 5, 31, 13.5) + s(39, 5, 50, 13.5) + poly([P(40, HY1, z), P(49, HY1, z), P(49, HY1, z + 13), P(40, HY1, z + 13)]));
    // the porch over the door
    { const [r, i] = rings(37, HY1, 52, HY1 + 8, 1, 0.8); put(step, prism(P, front, r, i, z, z + 1.6)); }
    posts.setAttribute("d", [38.5, 50.5].map((x) => poly([P(x - 0.7, HY1 + 7, z + 1.6), P(x + 0.7, HY1 + 7, z + 1.6), P(x + 0.7, HY1 + 7, z + 14), P(x - 0.7, HY1 + 7, z + 14)])).join(""));
    proof.setAttribute("d", poly([P(36, HY1 + 9, z + 14), P(44.5, HY1 + 9, z + 19), P(53, HY1 + 9, z + 14)]) + poly([P(44.5, HY1 + 9, z + 19), P(53, HY1 + 9, z + 14), P(53, HY1, z + 14), P(44.5, HY1, z + 19)]));
    { const [r, i] = rings(57, HY1 + 3, 84, HY1 + 8, 2.4, 0.9); put(hedge, prism(P, front, r, i, z, z + 5)); }
  }
  g.appendChild(posts);

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    const t = over === null ? REST : clamp(0.5 + (over - 0.5) * amp, 0, 1);
    sp.t = t;
    roof.classList.add("hi");
    read.textContent = over === null ? "rest" : "+" + Math.round(t * 40) + "%";
    B.wake();
  }
  const yTop = 60, yLow = 250;
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < 40 || p[0] > 360 ? null : clamp((yLow - p[1]) / (yLow - yTop), 0, 1); aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim();
  return { set: (v) => { amp = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "housevaluation",
  means: "A house on a scissor lift beside a measuring column: the platform rises to the pointer's height, and the slide climbs with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.85, 1],
  tour: [[200, 80], [200, 230], [200, 130], null],
  mount,
});
