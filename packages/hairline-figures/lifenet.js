/**
 * Life net: a firefighters' jumping net, a round tube rim held up off the
 * ground with handles all round, the fabric slung inside with springs and a
 * target ring at its middle. The pointer is where the jumper will land: the
 * rim dips toward it and the fabric sags there. At rest it hangs a little
 * off-centre, its target ring bright.
 * The slider is how deep the fabric gives.
 *
 * The pattern: a continuous lean (terrain's spring), hit on the rim's plane.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, proj, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const R = 52, RI = 47, Z0 = 26, TH = 4, N = 64, HN = 8;
const REST = { sx: 0.04, sy: -0.03, cx: -8, cy: 7, sag: 9 };
const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, circ(R + 8, 12).flatMap((q) => [[q.u, q.v, 0], [q.u, q.v, Z0 + 9]]), 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  mk("path", { d: poly(circ(R, N).map((q) => P(q.u, q.v, 0))), class: "nf dash" }, g);
  const hand = (k) => { const a = (k / HN) * Math.PI * 2 + 0.2; return { a, near: Math.cos(a) + Math.sin(a) > 0, el: null }; };
  const hands = Array.from({ length: HN }, (_, k) => hand(k));
  hands.filter((h) => !h.near).forEach((h) => { h.el = mk("path", { class: "nf" }, g); });
  const springsEl = mk("path", { class: "nf lo" }, g), ringsEl = mk("path", { class: "nf lo" }, g);
  const target = mk("path", { class: "nf hi" }, g);
  const band = mk("path", { class: "fo" }, g), sil = mk("path", { class: "nf sil" }, g), lip = mk("path", { class: "nf" }, g);
  hands.filter((h) => h.near).forEach((h) => { h.el = mk("path", { class: "nf" }, g); });
  const S = {};
  for (const k in REST) S[k] = spring(REST[k]);
  let last = "";

  function draw() {
    const key = Object.keys(S).map((k) => S[k].x.toFixed(3)).join();
    if (key === last) return;
    last = key;
    const sx = S.sx.x, sy = S.sy.x, cx = S.cx.x, cy = S.cy.x, sag = S.sag.x;
    const zr = (x, y) => Z0 + sx * x + sy * y;
    const ang = Array.from({ length: N }, (_, i) => (i / N) * Math.PI * 2);
    const at = (r, a, dz) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; return P(x, y, zr(x, y) + dz); };
    const outer = hull(ang.flatMap((a) => [at(R, a, TH / 2), at(R, a, -TH / 2)]));
    let hole = ang.map((a) => at(RI, a, TH / 2));
    if (Math.sign(area(hole)) === Math.sign(area(outer))) hole = hole.reverse();
    band.setAttribute("d", poly(outer) + poly(hole));
    sil.setAttribute("d", poly(outer));
    lip.setAttribute("d", poly(ang.map((a) => at(RI, a, TH / 2))));
    // the fabric: a point s of the way from the sag centre to the rim, hung below the rim's plane
    const fab = (s, a) => {
      const qx = Math.cos(a) * (RI - 1), qy = Math.sin(a) * (RI - 1);
      const x = cx + (qx - cx) * s, y = cy + (qy - cy) * s;
      return P(x, y, zr(x, y) + TH / 2 - sag * (1 - s * s));
    };
    ringsEl.setAttribute("d", [0.6, 0.85].map((s) => poly(ang.map((a) => fab(s, a)))).join(""));
    target.setAttribute("d", poly(ang.map((a) => fab(0.26, a))));
    springsEl.setAttribute("d", Array.from({ length: 16 }, (_, k) => open([0.26, 0.45, 0.65, 0.85, 1].map((s) => fab(s, (k / 16) * Math.PI * 2)))).join(""));
    hands.forEach((h) => {
      const d = 0.07;
      h.el.setAttribute("d", open([at(R, h.a - d, 0), at(R + 6, h.a - d, 0), at(R + 7, h.a, 0), at(R + 6, h.a + d, 0), at(R, h.a + d, 0)]));
    });
  }

  const B = register(stage, (dt) => { let m = false; for (const k in S) m = stepS(S[k], dt) || m; draw(); return m; });
  bag.add(B.unregister);

  function land(pt) {
    if (!pt) { for (const k in REST) S[k].t = REST[k]; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = pt, r = Math.hypot(x, y) || 1, a = clamp(r / R, 0, 1), k = Math.min(1, (R * 0.42) / r);
    S.sx.t = (-0.13 * a * x) / r; S.sy.t = (-0.13 * a * y) / r;
    S.cx.t = x * k; S.cy.t = y * k;
    S.sag.t = (7 + 5 * a) * give;
    read.textContent = Math.round(S.sag.t * 5) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const pt = unproj(C, p[0], p[1], Z0); land(Math.hypot(pt[0], pt[1]) > R + 36 ? null : pt); },
    leave: () => land(null),
  }));
  bag.add(() => svg.replaceChildren());
  land(null);
  draw();
  return { set: (v) => { give = v; }, destroy: bag.dispose };
}

hairline({
  name: "lifenet",
  means: "A firefighters' life net: the rim dips toward where the pointer will land and the fabric sags there.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1, 1.25],
  tour: [[215, 182], [123, 114], [277, 191], null],
  mount,
});
