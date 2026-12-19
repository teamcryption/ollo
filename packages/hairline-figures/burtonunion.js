/**
 * Burton union: three oak casks lying in a rack, each with a swan neck rising
 * from its top and curling over into a long trough above and behind them.
 * The pointer picks a cask by where it stands: the foam climbs its swan neck
 * and spills into the trough, and the necks beside it climb less, staggered
 * from it. At rest the middle cask's foam stands highest, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest x.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const XS = [0, 38, 76], ZC = 17, L = 16, NZ = 74, NR = 15, FAV = 1, CM = 96;
const REST = [0.3, 0.6, 0.18];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-18, -40, 0], [94, 20, 0], [94, -40, 0], [-18, 20, 0], [0, -15, NZ + NR + 3], [76, -15, NZ + NR + 3]], 200, 168);
  const P = proj(C), all = () => true;
  const g = mk("g", {}, svg);
  for (const x of [-12, 88]) { const [r, i] = rings(x - 2, -36, x + 2, -32, 1.5, 0.5); put(solid(g), prism(P, all, r, i, 0, 64)); }
  const [tr, ti] = rings(-16, -40, 92, -26, 3, 1.4);
  put(solid(g), prism(P, all, tr, ti, 64, 72));
  const [rr, ri] = rings(-18, -20, 94, 20, 4, 1.5);
  put(solid(g), prism(P, all, rr, ri, 0, 3));

  // the neck's centre line, in world points, from the cask's top over into the trough
  const line = (x) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push([x, 0, ZC + 14 + (i / 8) * (NZ - ZC - 14)]);
    for (let i = 1; i <= 20; i++) { const a = (i / 20) * Math.PI; pts.push([x, -NR + NR * Math.cos(a), NZ + NR * Math.sin(a)]); }
    return pts.map((p) => P(...p));
  };
  const band = (pts, w) => {
    const l = [], r = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      l.push([p[0] - (dy / n) * w, p[1] + (dx / n) * w]); r.push([p[0] + (dy / n) * w, p[1] - (dx / n) * w]);
    });
    return poly(l.concat(r.reverse()));
  };
  const ring = (x, y, r, a0 = 0, a1 = 2 * Math.PI, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return P(x + r * Math.cos(t), y, ZC + r * Math.sin(t)); });
  const casks = XS.map((x, k) => {
    const pts = line(x);
    mk("path", { d: band(pts, 4), class: "sil" }, g);
    const foam = mk("path", { class: "nf lo" }, g), head = mk("circle", { r: 3, class: "dot off" }, g);
    mk("path", { d: poly(hull(ring(x, -L, 12).concat(ring(x, 0, 14), ring(x, L, 12)))), class: "sil" }, g);
    for (const y of [-9, 9]) mk("path", { d: open(ring(x, y, 13.6, -0.9, 2.25)), class: "nf lo" }, g);
    mk("path", { d: poly(ring(x, L, 12)), class: "" }, g);
    mk("path", { d: poly(ring(x, L, 9)), class: "nf lo" }, g);
    return { k, pts, foam, head, f: tween(REST[k]), last: NaN };
  });

  function draw(c, f) {
    if (f === c.last) return;
    c.last = f;
    const n = Math.max(2, Math.round(f * (c.pts.length - 1)) + 1);
    c.foam.setAttribute("d", open(c.pts.slice(0, n)));
    place(c.head, c.pts[n - 1]);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of casks) { draw(c, tval(c.f, now)); if (!tdone(c.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, 0, ZC));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 40 && sy > mids[best][1] - 150 && sy < mids[best][1] + 50 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    casks.forEach((c, k) => {
      const d = Math.abs(k - a), f = a < 0 ? REST[k] : d === 0 ? 1 : d === 1 ? 0.45 : 0.22;
      tset(c.f, f, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      c.foam.classList.toggle("hi", on); c.head.setAttribute("class", on ? "dot" : "dot off");
    });
    read.textContent = a < 0 ? "rest" : `${a + 1}·${CM}cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "burtonunion",
  means: "A Burton union: the pointer raises the foam up a cask's swan neck into the trough, its neighbours climbing less.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[142, 160], [188, 183], [234, 206], null],
  mount,
});
