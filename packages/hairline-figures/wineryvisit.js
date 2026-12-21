/**
 * Winery visit: a tasting counter with four stemmed glasses and a bottle,
 * and behind it a rack of barrels lying end-on, hooped, stacked three and two.
 * The pointer picks a glass by where it stands along the counter: that glass
 * fills, the glasses beside it fill a little, later. At rest the glasses hold
 * uneven pours and one is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * glass's rest centre on screen, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, X = 96, ZC = 28, GY = 37, GX = [16, 36, 56, 74], REST = [0.2, 0.6, 0.35, 0], FAV = 1, ML = 175;
const PROF = [[0, 1.6], [3.5, 6.4], [8.5, 7.8], [14, 7.2], [17, 6.4]], SZ = 9;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rAt = (h) => { for (let i = 1; i < PROF.length; i++) if (h <= PROF[i][0]) { const [h0, r0] = PROF[i - 1], [h1, r1] = PROF[i]; return lerp(r0, r1, (h - h0) / (h1 - h0)); } return PROF[PROF.length - 1][1]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-6, -14, 0], [X + 6, -14, 0], [X + 6, 48, 0], [-6, 48, 0], [20, 0, 50], [70, 0, 50]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-6, -14, X + 6, 48, 0, 1.6, 6, 1.8);
  // the rack: two rails, barrels lying on them end-on (their round head faces the counter)
  box(4, -12, X - 4, -8, 1.6, 4.5, 1, 0.6);
  box(4, 6, X - 4, 10, 1.6, 4.5, 1, 0.6);
  const ring = (x, y, z, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push(P(x + r * Math.cos(a), y, z + r * Math.sin(a))); } return o; };
  const barrel = (x, z) => {
    const R = 10, pts = ring(x, -12, z, R - 1).concat(ring(x, -1, z, R + 0.6), ring(x, 10, z, R - 1));
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
    mk("path", { class: "nf lo", d: open(ring(x, 4, z, R + 0.2, 24).slice(0, 13)) + open(ring(x, -6, z, R + 0.2, 24).slice(0, 13)) }, g);
    mk("path", { d: poly(ring(x, 10, z, R - 1)) }, g);
    mk("path", { class: "nf lo", d: poly(ring(x, 10.1, z, R - 3.2)) }, g);
    mk("path", { class: "nf lo", d: seg(P(x, 10.1, z - 1.6), P(x, 10.1, z + 1.6)) }, g);
  };
  for (const x of [22, 48, 74]) barrel(x, 14.5);
  for (const x of [35, 61]) barrel(x, 33);
  // the counter, with its foot-rail line
  box(0, 28, X, 46, 0, ZC - 2, 2, 1.4);
  mk("path", { class: "nf lo", d: seg(P(2, 46, 7), P(X - 2, 46, 7)) }, g);
  box(-2, 26, X + 2, 48, ZC - 2, ZC, 2.5, 1.4);

  const items = GX.map((x, k) => {
    const grp = mk("g", {}, g), z0 = ZC + SZ;
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, GY, 4.4, 22), ZC)) }, grp);
    mk("path", { class: "nf sil", d: seg(P(x, GY, ZC), P(x, GY, z0)) }, grp);
    const bp = [];
    for (const [h, r] of PROF) bp.push(...ringAt(P, disc(x, GY, r), z0 + h));
    const bowl = mk("path", { class: "sil", d: poly(hull(bp)) }, grp);
    const wine = mk("path", { class: "nf" }, grp);
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, GY, 6.4), z0 + 17)) }, grp);
    return { k, x, z0, bowl, wine, f: tween(REST[k]), last: NaN };
  });
  // the bottle at the end of the counter
  const bx = 90, by = 36;
  put(solid(g), prism(P, front, disc(bx, by, 4.2), disc(bx, by, 3.4), ZC, ZC + 15));
  const sh = ringAt(P, disc(bx, by, 4.2), ZC + 15).concat(ringAt(P, disc(bx, by, 1.6, 16), ZC + 19));
  mk("path", { d: poly(hull(sh)) }, g);
  put(solid(g), prism(P, front, disc(bx, by, 1.6, 16), null, ZC + 19, ZC + 25));

  function draw(it, f) {
    if (f === it.last) return;
    it.last = f;
    const top = 0.8 + f * 13;
    if (f < 0.02) { it.wine.setAttribute("d", ""); return; }
    const pts = [];
    for (let h = 0.8; h < top; h += 1.5) pts.push(...ringAt(P, disc(it.x, GY, rAt(h) - 1, 20), it.z0 + h));
    pts.push(...ringAt(P, disc(it.x, GY, rAt(top) - 1, 20), it.z0 + top));
    it.wine.setAttribute("d", poly(hull(pts)) + poly(ringAt(P, disc(it.x, GY, rAt(top) - 1, 20), it.z0 + top)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.f, now)); if (!tdone(it.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, GY, it.z0 + 4));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), f = a < 0 ? REST[k] : dd === 0 ? 1 : dd === 1 ? 0.45 : 0;
      tset(it.f, f, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.bowl.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : ML + " ml";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wineryvisit",
  means: "A tasting counter before a rack of barrels: the glass under the pointer fills, its neighbours fill a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[115, 96], [180, 129], [209, 144], null],
  mount,
});
