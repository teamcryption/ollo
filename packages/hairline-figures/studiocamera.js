/**
 * Studio camera: a broadcast camera on a pedestal, a round skirted base on
 * three casters, a telescoping column, and the camera body on its head with
 * a lens hood to the front and a pan bar to the back. The pointer's height
 * over the figure is the column's height: the inner column rises or sinks
 * after it on a spring and the camera rides on top. At rest the column is
 * half out, its lens bright. The slider is how far the column can travel.
 *
 * The pattern: one continuous value (a spring) read from the pointer's
 * height on screen, which never moves with the figure.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 26, ZB = 12, ZO = 46, RO = 7, RI = 5, HMAX = 34, REST = 12;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [26, 0, ZO + HMAX + 22], [-32, 0, ZO + HMAX + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // casters, then the skirted base, then the outer column
  const cast = [0, 1, 2].map((k) => ((k / 3) * 360 + 15) * (Math.PI / 180)).sort((a, b) => (Math.cos(a) + Math.sin(a)) - (Math.cos(b) + Math.sin(b)));
  for (const a of cast) {
    const x = (RB - 5) * Math.cos(a), y = (RB - 5) * Math.sin(a);
    put(solid(g), prism(P, front, disc(x, y, 4), disc(x, y, 3), 0, 5));
  }
  put(solid(g), prism(P, front, circ(RB, 48), circ(RB - 2, 48), 5, ZB));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RB - 8, 40), ZB)) }, g);
  put(solid(g), prism(P, front, circ(RO, 24), circ(RO - 1.2, 24), ZB, ZO));

  // the moving part: inner column, head, pan bar, body, lens
  const inner = solid(g), bar = mk("path", { class: "nf sil" }, g), body = solid(g), hood = solid(g);
  const lens = mk("path", { class: "nf" }, g);
  const h = spring(REST);
  let last = NaN;

  const tube = (x0, x1, yc, zc, r0, r1) => {
    const a = [], b = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; a.push(P(x0, yc + r0 * Math.cos(t), zc + r0 * Math.sin(t))); b.push(P(x1, yc + r1 * Math.cos(t), zc + r1 * Math.sin(t))); }
    return [a, b];
  };

  function draw(v) {
    if (v === last) return;
    last = v;
    const top = ZO + v;
    put(inner, prism(P, front, circ(RI, 24), circ(RI - 1, 24), ZO, top));
    const zb = top + 2;
    bar.setAttribute("d", seg(P(-12, 0, zb + 8), P(-32, 0, zb - 4)));
    const [br, bi] = rings(-14, -8, 14, 8, 4, 1.4);
    put(body, prism(P, front, br, bi, zb, zb + 18));
    const [a, b] = tube(14, 26, 0, zb + 9, 6.5, 8.5);
    hood.sil.setAttribute("d", poly(hull(a.concat(b))));
    hood.cr.setAttribute("d", "");
    lens.setAttribute("d", poly(b) + poly(tube(26, 26, 0, zb + 9, 5, 5)[0]));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  // the pointer's height over the figure, mapped onto the column's travel
  const yLo = P(0, 0, ZO)[1], yHi = P(0, 0, ZO + HMAX + 18)[1], xm = P(0, 0, 0)[0];
  function setOver(p) {
    const on = p && Math.abs(p[0] - xm) < 90 && p[1] > yHi - 40 && p[1] < P(0, 0, 0)[1] + 40;
    const t = on ? clamp((yLo - p[1]) / (yLo - yHi), 0, 1) : null;
    h.t = on ? 2 + t * (HMAX - 2) * reach : REST;
    lens.classList.toggle("hi", !on);
    inner.sil.classList.toggle("hi", !!on);
    read.textContent = on ? `${Math.round(110 + h.t * 2)} cm` : "rest";
    B.wake();
  }
  setOver(null);
  bag.add(pointer(stage, { move: (p) => setOver(p), leave: () => setOver(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "studiocamera",
  means: "A studio camera on a pedestal: the column rises and sinks with the pointer's height, carrying the camera on top.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 109], [200, 40], [205, 180], null],
  mount,
});
