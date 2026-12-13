/**
 * Taiyaki mould: a cast-iron clamshell, two plates on a hinge along the back,
 * each with a fish-shaped hollow and a long handle out to the side. The
 * pointer lifts the lid: the higher it rises over the mould, the wider the lid
 * flips open about the hinge, on a spring, the two handles spreading apart and
 * the lid's own fish turning to face the eye. At rest the lid sits a little
 * ajar and the fish in the base is bright. The slider is the widest opening.
 *
 * The pattern: a continuous press read along one axis, pick by screen y.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, prism, proj, rings, rrect, spring, stepS, facing,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const XP = 18, YP = 12, T = 5, HX = 46, REST = 14, AMAX = 130;
const V = [0.612, 0.612, 0.5];
// the fish: a body and a fanned tail, in plate coordinates (u along x, v across)
const FISH = (() => {
  const q = [];
  for (let i = 0; i <= 20; i++) { const t = 0.42 + (i / 20) * (Math.PI * 2 - 0.84); q.push([-3 + 11 * Math.cos(t), 6.5 * Math.sin(t)]); }
  q.push([9.6, -2.2], [15, -5.6], [13.4, 0], [15, 5.6], [9.6, 2.2]);
  return fillet(q, q.map((_, i) => (i > 20 ? 1 : 0)), 3);
})();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 4.2);
  // the lid's points, from local (u, v from the hinge, w up from the inner face) at angle a
  const L = (a, u, v, w) => { const c = Math.cos(a), s = Math.sin(a); return [u, -YP + v * c - w * s, T + v * s + w * c]; };
  const pts = [[-XP, -YP, 0], [XP, YP, 0], [HX, 0, 0], [-XP, YP, 0]];
  for (const d of [0, 45, 90, AMAX]) { const a = (d * Math.PI) / 180; pts.push(L(a, -XP, 2 * YP, T), L(a, HX, YP, T)); }
  fit(C, pts, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg), lg = mk("g", {}, svg);
  const tubeX = (y, z, x0, x1, r, ring = (x) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); })) => poly(hull(ring(x0).concat(ring(x1))));

  const [bo, bi] = rings(-XP, -YP, XP, YP, 4, 1.4);
  put(solid(g), prism(P, front, bo, bi, 0, T));
  mk("path", { class: "nf hi", d: poly(FISH.map(([u, v]) => P(u, v, T))) }, g);
  place(flatDot(g, C, 1, "dot m"), P(-9.5, -1.5, T));
  mk("path", { class: "sil", d: tubeX(0, T / 2, XP, HX, 1.6) }, g);
  const lid = solid(lg), lidFish = mk("path", { class: "nf" }, lg), lidHandle = mk("path", { class: "sil" }, lg);
  const outer = rrect(-XP, 0, XP, 2 * YP, 4, 4), inner = rrect(-XP + 1.4, 1.4, XP - 1.4, 2 * YP - 1.4, 2.6, 4);

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    const d = Math.round(deg * 10) / 10;
    if (d === last) return;
    last = d;
    // past upright the lid leans behind the hinge, so the base is painted over it
    if ((d > 90) !== (lg.nextSibling === g)) (d > 90 ? g.before(lg) : g.after(lg));
    const a = (d * Math.PI) / 180, at = (ring, w) => ring.map((q) => P(...L(a, q.u, q.v, w)));
    lid.sil.setAttribute("d", poly(hull(at(outer, 0).concat(at(outer, T)))));
    const innerShows = V[1] * Math.sin(a) - V[2] * Math.cos(a) > 0, ci = at(inner, innerShows ? 0 : T);
    lid.cr.setAttribute("d", open(ci.concat([ci[0]])));
    // the lid's fish mirrors the base's across the hinge, so it closes onto it
    lidFish.setAttribute("d", innerShows ? poly(FISH.map(([u, v]) => P(...L(a, u, YP - v, 0)))) : "");
    const ring = (x) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(...L(a, x, YP + 1.6 * Math.cos(t), T / 2 + 1.6 * Math.sin(t))); });
    lidHandle.setAttribute("d", poly(hull(ring(XP).concat(ring(HX)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((Y1 - 20 - sy) / (Y1 - Y0 - 40), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * (amax - REST);
    read.textContent = p < 0 ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amax = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "taiyakimould",
  means: "Taiyaki mould: the cast-iron clamshell flips open about its hinge toward the pointer, the lid's fish turning to face you.",
  rules: [1, 3, 5, 8],
  range: [60, 110, 130],
  tour: [[190, 200], [141, 105], [201, 76], null],
  mount,
});
