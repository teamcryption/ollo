/**
 * Air freight: a four-engined jet freighter with its nose swung up, and a
 * scissor loader at the open mouth with three netted pallets queued on its
 * bed. The pointer picks a pallet: the queue rolls into the hold until that
 * one is in the mouth, the ones before it gone inside. At rest the first
 * pallet waits at the sill, bright, and the nose
 * swings wider as the loading starts. The slider is the stagger.
 *
 * The pattern: a row sliding as a queue (riffle); the pick is the pallet
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XM = 106, R = 16, ZC = 31, FZ = 22, N = 3, LEN = 19, STEP = 23, OUT = 4, IN = -9, NL = 36, UP = 82, WIDE = 112;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  const ring = (x, r, zc, n = 32, y = 0) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; return [x, y + r * Math.cos(a), zc + r * Math.sin(a)]; });
  const hinge = ([x, y, z], up = UP) => { const a = rad(up), dx = x - XM, dz = z - (ZC + R); return [XM + dx * Math.cos(a) - dz * Math.sin(a), y, ZC + R + dx * Math.sin(a) + dz * Math.cos(a)]; };
  const body = [[0, 3, 41], [14, 8, 37.5], [30, 13, 34], [46, R, ZC], [XM, R, ZC]].flatMap((q) => ring(...q));
  const nose = [0, 0.2, 0.4, 0.6, 0.75, 0.88, 0.96, 1].flatMap((t) => ring(XM + t * NL, R * Math.sqrt(1 - t ** 2.4) + 0.4, ZC - 3 * t));
  const plate = (q, th) => q.flatMap(([x, y, z]) => [[x, y, z], [x, y, z + th]]);
  const wing = (s) => plate([[48, 10 * s, 20], [82, 10 * s, 20], [46, 84 * s, 25], [34, 84 * s, 25]], 1.6);
  const tail = (s) => plate([[4, 3 * s, 41], [20, 5 * s, 41], [8, 30 * s, 44], [0, 30 * s, 44]], 1.2);
  const fin = [[2, 44], [26, 46], [6, 76], [-4, 76]].flatMap(([x, z]) => [[x, -1, z], [x, 1, z]]);
  const XE = XM + OUT + N * STEP + 1;
  fit(C, [...body, ...nose.map((q) => hinge(q)), ...nose.map((q) => hinge(q, WIDE)), ...wing(1), ...wing(-1), ...tail(1), ...fin, [XE, 12, 0]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const S = (pts, cls, par = g) => mk("path", { class: cls, d: poly(hull(pts.map((q) => P(...q)))) }, par);
  const L = (list, par = g, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const box = (x0, y0, x1, y1, z0, z1, par = g) => { const [r, i] = rings(x0, y0, x1, y1, 1.2, 0.7), e = solid(par); put(e, prism(P, front, r, i, z0, z1)); return e; };
  const engine = (x, y) => { S([...ring(x - 15, 3, 15, 32, y), ...ring(x - 5, 5.2, 14.5, 32, y), ...ring(x, 5, 14.5, 32, y)], "sil"); S([[x - 14, y, 21], [x - 1, y, 21], [x - 2, y, 18], [x - 14, y, 17]], "sil"); mk("path", { class: "lo", d: poly(ring(x, 3.7, 14.5, 32, y).map((q) => P(...q))) }, g); };
  const wheel = (x, y) => S([...ring2(x, y - 1.5), ...ring2(x, y + 1.5)], "sil");
  const ring2 = (x, y, r = 4) => Array.from({ length: 28 }, (_, j) => { const a = (j / 28) * Math.PI * 2; return [x + r * Math.cos(a), y, r + r * Math.sin(a)]; });

  // far side, then what shows through the mouth, then the fuselage with the mouth cut out of it
  engine(62, -60); engine(75, -36); S(wing(-1), "sil"); S(tail(-1), "sil");
  wheel(58, -6); wheel(94, -3);
  const mouth = ring(XM, R - 1.8, ZC, 40).map((q) => P(...q));
  mk("path", { class: "lo", d: poly(mouth) }, g);
  const hold = mk("g", {}, g);
  const area = (q) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  const skin = hull(body.map((q) => P(...q)));
  wheel(52, 8); wheel(62, 8); wheel(94, 4);
  mk("path", { class: "sil", d: poly(skin) + poly(area(skin) * area(mouth) > 0 ? mouth.slice().reverse() : mouth) }, g);
  L([40, 50, 60, 70, 80, 90].map((x) => [[x, R * 0.86, ZC + R * 0.5], [x + 4, R * 0.86, ZC + R * 0.5]]));
  S(fin, "sil"); S(tail(1), "sil");
  engine(75, 36); engine(62, 60); S(wing(1), "sil");

  // the loader: chassis on wheels, scissor legs, a roller bed at the sill
  const B0 = XM + 3;
  wheel(B0 + 10, -9); wheel(XE - 10, -9);
  box(B0 + 2, -10, XE - 2, 10, 3, 7); wheel(B0 + 10, 11); wheel(XE - 10, 11);
  L([[[B0 + 8, 10, 7], [XE - 8, 10, 17]], [[B0 + 8, 10, 17], [XE - 8, 10, 7]]], g, "nf sil");
  box(B0, -11, XE, 11, 17, FZ - 0.5);
  const bed = mk("g", {}, g);
  const pals = Array.from({ length: N }, (_, k) => {
    const part = (par) => { const e = solid(par); return { e, net: mk("path", { class: "nf lo" }, e.g) }; };
    return { k, a: part(hold), b: part(bed), x: tween(XM + OUT + k * STEP), last: NaN };
  });
  const cone = mk("path", { class: "sil" }, g), up = tween(UP);
  let lastUp = NaN;

  function span(q, x0, x1) {
    q.e.g.setAttribute("display", x1 - x0 < 1 ? "none" : "inline");
    if (x1 - x0 < 1) return;
    const [r, i] = rings(x0, -8, x1, 8, Math.min(2, (x1 - x0) / 2.2), Math.min(0.9, (x1 - x0) / 3));
    put(q.e, prism(P, front, r, i, FZ, FZ + 16));
    const w = x1 - x0;
    q.net.setAttribute("d", w < 8 ? "" : [seg(P(x0 + 1, 8, FZ + 3), P(x1 - 1, 8, FZ + 3)), seg(P(x0 + 1, 8, FZ + 9), P(x1 - 1, 8, FZ + 9)), seg(P(x0 + w / 3, 8, FZ + 3), P(x0 + w / 3, 8, FZ + 15)), seg(P(x0 + (2 * w) / 3, 8, FZ + 3), P(x0 + (2 * w) / 3, 8, FZ + 15))].join(""));
  }
  const B = register(stage, (_dt, now) => {
    const u = tval(up, now);
    let moving = !tdone(up, now);
    if (u !== lastUp) { lastUp = u; cone.setAttribute("d", poly(hull(nose.map((q) => P(...hinge(q, u)))))); }
    for (const p of pals) {
      const x = tval(p.x, now);
      if (x !== p.last) { p.last = x; span(p.a, Math.min(x, XM), Math.min(x + LEN, XM)); span(p.b, Math.max(x, XM), Math.max(x + LEN, XM)); }
      if (!tdone(p.x, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = pals.map((p) => P(XM + OUT + p.k * STEP + LEN / 2, 0, FZ + 8));
  const tl = P(0, 0, 60), br = P(XE, 12, 0);
  function hit([sx, sy]) {
    if (sx < tl[0] - 20 || sx > br[0] + 24 || sy < tl[1] - 20 || sy > br[1] + 14) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), inward = a > act;
    act = a;
    pals.forEach((p, k) => {
      const x = XM + (a < 0 ? OUT + k * STEP : IN + (k - a) * STEP);
      tset(p.x, x, now, (inward ? k : N - 1 - k) * stag); // the leading pallet clears the way
      const on = k === Math.max(a, 0);
      p.a.e.sil.classList.toggle("hi", on); p.b.e.sil.classList.toggle("hi", on);
    });
    tset(up, a < 0 ? UP : WIDE, now, 0);
    read.textContent = a < 0 ? "rest" : (a + 1) * 6 + " t";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "airfreight",
  means: "A jet freighter with its nose up: pallets on the loader roll into the hold, up to the one under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 35, 70],
  tour: [[300, 215], [325, 215], [346, 213], null],
  mount,
});
