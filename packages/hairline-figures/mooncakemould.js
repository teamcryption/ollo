/**
 * Mooncake mould: a square plunger mould held over a board, a flange for the
 * fingers at its top, a shaft and a round cap. The pointer's height over the
 * mould is the push: the cap and shaft go down, and the cake is stamped out
 * of the mould's mouth until it sits on the board, its pattern showing. At
 * rest the cake is half out and the cap is bright; pushing, the cake is.
 */
const { Cam, circ, clamp, fit, hull, poly, proj, rrect, seg, spring, stepS, disposer, mk, pointer, register } = HL;
const R3 = (ring, z) => ring.map((q) => [q.u, q.v, z]);
const disc = (R, n = 40) => circ(R, n).map((q) => ({ u: q.u + CX, v: q.v + CY }));
const box = (x0, y0, x1, y1, r, z0, z1, b = 2) => { const a = rrect(x0, y0, x1, y1, r, 4); return { pts: R3(a, z0).concat(R3(a, z1)), cr: R3(rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.5), 4), z1) }; };
const cyl = (R, z0, z1, b) => ({ pts: R3(disc(R), z0).concat(R3(disc(R), z1)), cr: b ? R3(disc(R - b), z1) : null });
const part = (parent) => { const g = mk("g", {}, parent); return { g, s: mk("path", { class: "sil" }, g), c: mk("path", { class: "nf lo" }, g) }; };
const CX = 35, CY = 30, BZ = 4, MB = 22, MT = 42, CK = 9, CR = 13, PUSH = 18, REST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [70, 60, 0], [70, 0, 4], [0, 60, 4], [CX, CY, MT + 26], [10, CY, MT], [60, CY, MT]], 200, 166);
  const P = proj(C), pp = (p) => P(...p);
  const draw = (el, s) => { el.s.setAttribute("d", poly(hull(s.pts.map(pp)))); el.c.setAttribute("d", s.cr ? poly(s.cr.map(pp)) : ""); };
  const g = mk("g", {}, svg);

  draw(part(g), box(0, 0, 70, 60, 6, 0, BZ, 1.6));
  // the cake, painted before the mould that hides its upper part
  const cake = part(g), pat = mk("path", { class: "nf lo" }, cake.g);
  const body = part(g), flange = part(g), shaft = part(g), cap = part(g);
  draw(body, box(CX - 16, CY - 16, CX + 16, CY + 16, 6, MB, MT - 2, 2));
  draw(flange, box(CX - 26, CY - 10, CX + 26, CY + 10, 5, MT - 2, MT, 1.2));

  const sp = spring(REST);
  let last = NaN;
  function render(v) {
    if (v === last) return;
    last = v;
    const t = clamp(v * reach, 0, 1), zb = BZ + (1 - t) * (MB - BZ), zt = Math.min(zb + CK, MB);
    if (zt - zb > 0.3) draw(cake, cyl(CR, zb, zt, zb + CK <= MB ? 1.4 : 0)); else { cake.s.setAttribute("d", ""); cake.c.setAttribute("d", ""); }
    let d = "";
    if (zb + CK <= MB - 0.5) {
      const z = zb + CK;
      d = poly(R3(disc(7.5, 32), z).map(pp));
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; d += seg(P(CX + 7.5 * Math.cos(a), CY + 7.5 * Math.sin(a), z), P(CX + 10.5 * Math.cos(a), CY + 10.5 * Math.sin(a), z)); }
    }
    pat.setAttribute("d", d);
    const top = MT + 22 - t * PUSH;
    draw(shaft, cyl(3, MT, top, 0));
    draw(cap, cyl(10, top, top + 4, 1.6));
  }
  render(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); render(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(CX, CY, 30), hi = P(CX, CY, MT + 30)[1], lo = P(CX, CY, 0)[1];
  let on = null;
  function aim(v) {
    on = v;
    sp.t = v === null ? REST : v;
    cap.s.classList.toggle("hi", v === null);
    cake.s.classList.toggle("hi", v !== null);
    read.textContent = v === null ? "rest" : Math.round(v * reach * PUSH) + "mm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(Math.abs(sx - mid[0]) < 110 && sy > hi - 25 && sy < lo + 30 ? clamp((sy - hi) / (lo - hi), 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; render(sp.x); if (on !== null) aim(on); }, destroy: bag.dispose };
}

hairline({
  name: "mooncakemould",
  means: "A mooncake plunger mould: the lower the pointer, the further the cap pushes down and stamps the patterned cake out.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[200, 60], [205, 140], [200, 215], null],
  mount,
});
