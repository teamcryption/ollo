/**
 * Street of terraces: five row houses sharing walls up a steep street, each a
 * step lower than the last, with a pitched roof, chimney stacks on the party
 * walls, a broad ground-floor window, two windows above, a front door with a
 * fanlight, shutters on the upper windows and steps down to the pavement.
 * The pointer picks a house: its front door and shutters swing wide, and
 * the doors beside it open less, one after another from it. At rest one
 * door stands ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the door whose resting
 * middle is nearest the pointer's screen x, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, proj, rad, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const N = 5, W = 26, X0 = 8, L = X0 * 2 + N * W, Y0 = 8, D = 38, PAVE = 54, DY = 66, TOP = 32, DROP = 6, WALL = 34, RISE = 13;
const DW = 10, DH = 19, REST = [0, 0, 40, 0, 0], FAV = 2, OPEN = [112, 84, 56, 30, 14];
const zs = (x) => TOP - ((x - X0) / W) * DROP; // the street's slope

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, -4], [L, 0, zs(L) - 6], [0, DY, -4], [L, DY, -4], [X0, (Y0 + D) / 2, TOP + 3 + WALL + RISE + 6]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);

  // the sloping street: a wedge with its kerb and the road's crown
  const top = (x, y) => P(x, y, zs(x));
  mk("path", { class: "sil", d: poly(hull([P(0, 0, -4), P(L, 0, -4), P(0, DY, -4), P(L, DY, -4), top(0, 0), top(L, 0), top(0, DY), top(L, DY)])) }, g);
  mk("path", { class: "nf lo", d: open([top(0.5, DY), top(L - 0.5, DY)]) + seg(top(1, PAVE), top(L - 1, PAVE)) + seg(top(1, PAVE + 1.4), top(L - 1, PAVE + 1.4)) + [0.15, 0.45, 0.75].map((t) => seg(top(L * t, 61), top(L * t + 12, 61))).join("") }, g);

  const houses = [];
  for (let k = 0; k < N; k++) {
    const x0 = X0 + k * W, x1 = x0 + W, zb = zs(x1) - 2, zf = zs(x0) + 2, ze = zf + WALL, ap = ze + RISE, ym = (Y0 + D) / 2, side = k % 2 ? 1 : -1;
    const grp = mk("g", {}, g), pts = [];
    for (const x of [x0, x1]) pts.push(P(x, Y0, zb), P(x, D, zb), P(x, Y0, ze), P(x, D + 2, ze), P(x, ym, ap));
    mk("path", { class: "sil", d: poly(hull(pts)) }, grp);
    // the eave, the ridge and the front slope's tiles
    mk("path", { class: "nf lo", d: seg(P(x0, D + 2, ze), P(x1, D + 2, ze)) + seg(P(x0, ym, ap), P(x1, ym, ap)) + seg(P(x1, ym, ap), P(x1, D + 2, ze)) + seg(P(x0 + 1, D - 5, ze + 3.6), P(x1, D - 5, ze + 3.6)) }, grp);
    const ch = []; for (const x of [x1 - 3, x1 + 3]) for (const y of [ym - 3, ym + 3]) for (const z of [ap - 2, ap + 7]) ch.push(P(x, y, z));
    if (k < N - 1) mk("path", { class: "sil", d: poly(hull(ch)) }, grp);
    const f = (a, za, b, zb2) => poly([P(x0 + a, D, za), P(x0 + b, D, za), P(x0 + b, D, zb2), P(x0 + a, D, zb2)]);
    const d0 = side > 0 ? W - DW - 3 : 3, w0 = side > 0 ? 3 : DW + 6;
    let m = f(d0, zf, d0 + DW, zf + DH) + f(d0, zf + DH + 1, d0 + DW, zf + DH + 4.5) + f(w0, zf + 4, w0 + 11, zf + 16) + f(4, zf + 23, 11, zf + 32) + f(15, zf + 23, 22, zf + 32);
    m += seg(P(x0 + w0 + 5.5, D, zf + 4), P(x0 + w0 + 5.5, D, zf + 16)) + seg(P(x0 + 7.5, D, zf + 23), P(x0 + 7.5, D, zf + 32)) + seg(P(x0 + 18.5, D, zf + 23), P(x0 + 18.5, D, zf + 32));
    mk("path", { class: "nf lo", d: m }, grp);
    // two steps down from the door to the pavement
    const st = (y1, z) => { const a = x0 + d0 - 1, b = x0 + d0 + DW + 1; return poly(hull([P(a, D, zb), P(b, D, zb), P(a, y1, zb), P(b, y1, zb), P(a, D, z), P(b, D, z), P(a, y1, z), P(b, y1, z)])); };
    mk("path", { class: "sil", d: st(D + 6, zf - 2.5) + st(D + 3, zf) }, grp);
    const leaf = (hx, dir, w, z0, z1, panes) => ({ hx, dir, w, z0, z1, panes, el: mk("path", { class: "sil" }, grp), lo: mk("path", { class: "nf lo" }, grp) });
    const leaves = [leaf(x0 + d0, 1, DW, zf + 0.3, zf + DH - 0.3, 1), leaf(x0 + 4, 1, 7, zf + 23, zf + 32, 0), leaf(x0 + 22, -1, 7, zf + 23, zf + 32, 0)];
    houses.push({ k, x0, zf, leaves, leaf: leaves[0].el, a: tween(REST[k]), last: NaN });
  }
  function draw(h, a) {
    if (Math.abs(a - h.last) < 0.05) return;
    h.last = a;
    for (const l of h.leaves) {
      const c = Math.cos(rad(a)) * l.dir, s = Math.sin(rad(a)), q = (t, n, z) => P(l.hx + t * c - n * s * l.dir, D + t * s + n * Math.cos(rad(a)), z);
      const pts = [], w = l.w;
      for (const t of [0.2, w - 0.2]) for (const n of [0, 0.9]) pts.push(q(t, n, l.z0), q(t, n, l.z1));
      l.el.setAttribute("d", poly(hull(pts)));
      const box = (z0, z1) => poly([q(1.4, 0.9, z0), q(w - 1.4, 0.9, z0), q(w - 1.4, 0.9, z1), q(1.4, 0.9, z1)]);
      l.lo.setAttribute("d", l.panes ? box(l.z0 + 2, l.z0 + 8) + box(l.z0 + 10, l.z1 - 2) : [0.25, 0.45, 0.65].map((t) => { const z = l.z0 + (l.z1 - l.z0) * t + 1; return seg(q(1.2, 0.9, z), q(w - 1.2, 0.9, z)); }).join(""));
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of houses) { draw(h, tval(h.a, now)); if (!tdone(h.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = houses.map((h) => P(h.x0 + W / 2, D, h.zf + 16));
  function hit([sx, sy]) {
    const d = mids.map((m) => Math.abs(sx - m[0])), i = d.indexOf(Math.min(...d));
    return d[i] < 36 && Math.abs(sy - mids[i][1]) < 80 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    houses.forEach((h, k) => {
      tset(h.a, a < 0 ? REST[k] : OPEN[Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      h.leaf.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "no. " + (2 * a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "homefacade",
  means: "Five row houses stepping down a steep street: the door and shutters under the pointer swing wide, and the neighbours open less.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[126, 129], [193, 178], [261, 238], null],
  mount,
});
