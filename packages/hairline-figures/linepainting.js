/**
 * Line painting: a road with a kerb and three cones, a chalked guide down its
 * middle, and a push cart with a paint tank and two wheels. The pointer picks
 * a dash by where it stands on screen: the cart rolls to it and each dash up
 * to it is laid down along the guide, staggered from the cart. At rest three
 * dashes are laid and the cart stands bright. The slider is the stagger.
 */
const {
  Cam, fit, proj, facing, rings, prism, put, solid, mk, poly, hull, seg, circ, ringAt,
  tween, tset, tval, tdone, register, pointer, disposer,
} = HL;

const N = 7, X0 = 10, STEP = 22, DL = 13, LX = 172, LY = 50, CY = 25, REST = 2;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, -6, -6], [LX, LY, -6], [LX, -6, -6], [0, LY, -6], [X0, CY, 44], [LX, CY, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, LX, LY, 5, 2); put(solid(g), prism(P, front, r, i, -6, 0)); }
  { const [r, i] = rings(0, -6, LX, 0, 1.5, 0.8); put(solid(g), prism(P, front, r, i, -6, 3)); }
  // three cones on the far side, each a tapered hull on a square foot
  for (const cx of [30, 85, 140]) {
    const [fr, fi] = rings(cx - 4, 2, cx + 4, 10, 1, 0.5); put(solid(g), prism(P, front, fr, fi, 0, 1));
    const pts = ringAt(P, disc(cx, 6, 3.2), 1).concat(ringAt(P, disc(cx, 6, 0.8), 13));
    const s = solid(g); s.sil.setAttribute("d", poly(hull(pts))); s.cr.setAttribute("d", poly(ringAt(P, disc(cx, 6, 2), 6)));
  }
  const dashes = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, gg = mk("g", {}, g);
    mk("path", { d: poly([P(x, CY - 1.5, 0), P(x + DL, CY - 1.5, 0), P(x + DL, CY + 1.5, 0), P(x, CY + 1.5, 0)]), class: "dash nf" }, gg);
    dashes.push({ k, x, el: solid(gg), p: tween(k <= REST ? 1 : 0), last: NaN });
  }
  const cart = mk("g", {}, g);
  const wFar = mk("path", {}, cart), handle = mk("path", { class: "nf" }, cart), body = solid(cart), tank = solid(cart), wNear = mk("path", {}, cart);
  const cx = tween(X0 + REST * STEP + DL + 4);

  function drawDash(d, p) {
    if (p === d.last) return;
    d.last = p;
    if (p < 0.02) { d.el.sil.setAttribute("d", ""); d.el.cr.setAttribute("d", ""); return; }
    const [r, i] = rings(d.x, CY - 1.5, d.x + DL * p, CY + 1.5, 0.8, 0.4);
    put(d.el, prism(P, front, r, i, 0, 0.8));
  }
  const wheel = (x, y0, y1) => {
    const pts = [], end = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, px = x + 5 * Math.cos(a), pz = 5 + 5 * Math.sin(a); pts.push(P(px, y0, pz), P(px, y1, pz)); end.push(P(px, y1, pz)); }
    return poly(hull(pts)) + poly(end);
  };
  let lastX = NaN;
  function drawCart(x) {
    if (x === lastX) return;
    lastX = x;
    wFar.setAttribute("d", wheel(x - 3, CY - 15, CY - 12));
    const gx = x - 30;
    handle.setAttribute("d", seg(P(x - 9, CY - 8, 16), P(gx, CY - 8, 38)) + seg(P(x - 9, CY + 8, 16), P(gx, CY + 8, 38)) + seg(P(gx, CY - 10, 38), P(gx, CY + 10, 38)));
    const [br, bi] = rings(x - 10, CY - 11, x + 8, CY + 11, 3, 1.2);
    put(body, prism(P, front, br, bi, 6, 17));
    put(tank, prism(P, front, disc(x - 1, CY, 7, 28), disc(x - 1, CY, 5.6, 28), 17, 29));
    wNear.setAttribute("d", wheel(x - 3, CY + 12, CY + 15));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of dashes) { drawDash(d, tval(d.p, now)); if (!tdone(d.p, now)) moving = true; }
    drawCart(tval(cx, now)); if (!tdone(cx, now)) moving = true;
    return moving;
  });
  bag.add(B.unregister);

  const mids = dashes.map((d) => P(d.x + DL / 2, CY, 0));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    tset(cx, X0 + to * STEP + DL + 4, now, 0);
    dashes.forEach((d, k) => {
      tset(d.p, k <= to ? 1 : 0, now, Math.abs(k - to) * stag);
      d.el.sil.classList.toggle("hi", k === a);
    });
    tank.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : (a + 1) * 3 + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "linepainting",
  means: "A paint cart lays a dashed centre line along a chalk guide: it rolls to the pointer, dash by dash, past three cones.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[160, 160], [224, 198], [260, 215], null],
  mount,
});
