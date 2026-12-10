/**
 * Pit saw: a log laid across two trestles with a long two-man blade standing
 * through it, a tiller on top and a box handle below, a kerf already run
 * along the log's top to its sawn end. The pointer's height pulls the blade:
 * it rides up and down through the log on a spring, and lights. At rest the
 * blade stands a little high and the tiller is bright. The slider is the
 * spring.
 *
 * The pattern: a continuous stroke (terrain's spring, on one height); the hit
 * maps the pointer's screen y against the blade's fixed travel. The blade is
 * drawn in two pieces, under the log and over it, so the log hides its middle.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L0 = -50, L1 = 50, R = 12, ZC = 60, XB = 8, HALF = 40, TRAV = 15, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[L0, -16, 0], [L1, 16, 0], [L1, -16, 0], [L0, 16, 0], [XB, 0, ZC + HALF + TRAV + 3], [XB, 0, ZC - HALF - TRAV - 4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, r) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return P(x, r * Math.cos(a), ZC + r * Math.sin(a)); });
  const plate = (x0, x1, y, z0, z1) => poly(hull([x0, x1].flatMap((x) => [-y, y].flatMap((yy) => [P(x, yy, z0), P(x, yy, z1)]))));
  const box = (x0, y0, x1, y1, z0, z1) => { const [r, i] = rings(x0, y0, x1, y1, 1.2, 0.6); put(solid(g), prism(P, front, r, i, z0, z1)); };
  const trestle = (x) => { box(x - 2.5, -13.5, x + 2.5, -8.5, 0, ZC - R - 4); box(x - 2.5, 8.5, x + 2.5, 13.5, 0, ZC - R - 4); box(x - 4, -16, x + 4, 16, ZC - R - 4, ZC - R + 0.5); };

  trestle(-36);
  const lo = mk("g", {}, g), loBlade = mk("path", { class: "sil" }, lo), boxH = solid(lo);
  trestle(36);
  const log = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(disc(L0, R).concat(disc(L1, R)))) }, log);
  mk("path", { class: "nf lo", d: poly(disc(L1, R - 0.8)) + poly(disc(L1, 4.5)) + seg(P(XB, 0, ZC + R), P(L1, 0, ZC + R)) }, log);
  const up = mk("g", {}, g), upBlade = mk("path", { class: "sil" }, up), tiller = solid(up);

  const off = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(o) {
    const or = Math.round(o * 100) / 100;
    if (or === last) return;
    last = or;
    const zb = ZC - HALF + or, zt = ZC + HALF + or;
    loBlade.setAttribute("d", plate(XB - 5, XB + 5, 0.6, zb, ZC - R));
    upBlade.setAttribute("d", plate(XB - 5, XB + 5, 0.6, ZC + R, zt));
    const [tr, ti] = rings(XB - 2, -13, XB + 2, 13, 1.5, 0.6), [br, bi] = rings(XB - 2, -9, XB + 2, 9, 1.5, 0.6);
    put(tiller, prism(P, front, tr, ti, zt, zt + 3));
    put(boxH, prism(P, front, br, bi, zb - 4, zb));
  }
  const B = register(stage, (dt) => { const m = stepS(off, dt); draw(off.x); return m; });
  bag.add(B.unregister);

  const ya = P(XB, 0, ZC - HALF)[1], yb = P(XB, 0, ZC + HALF)[1], cx = P(XB, 0, ZC)[0];
  function set(t) {
    const on = t !== null;
    off.t = on ? -TRAV + t * 2 * TRAV : REST;
    loBlade.classList.toggle("hi", on); upBlade.classList.toggle("hi", on);
    tiller.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round((off.t + TRAV) * 3) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(Math.abs(sx - cx) > 110 || sy < yb - 30 || sy > ya + 30 ? null : clamp((sy - ya) / (yb - ya), 0, 1)),
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { off.k = 100 * v; off.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pitsaw",
  means: "A pit saw through a log on trestles: the pointer's height pulls the long blade up and down through the cut.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 95], [210, 230], [210, 160], null],
  mount,
});
