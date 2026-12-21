/**
 * Home inspection: a house with its long front wall taken away, so its four
 * bays stand open under the roof, each with the hidden system of that bay on
 * its own panel: the water pipes and tank, the wires and fuse box, the boiler
 * with its flue and radiator, the air ducts. A ladder leans on the gable end
 * and a clipboard stands on the lawn with a dot for every check. The pointer
 * picks a bay: its panel slides out, the others follow less the farther they
 * stand, staggered from it. At rest the wiring is half out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the bay whose resting
 * middle is nearest the pointer's screen x, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, BW = 24, X0 = 12, T = 3, L = N * BW + T * 2, Y0 = 10, D = 46, H = 42, RISE = 22, OUT = 30, FAV = 1, REST = [3, 14, 5, 1];
const GX = X0 + L + 26, GY = D + 50, E = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.94);
  const ym = (Y0 + D) / 2;
  fit(C, [[0, 0, -5], [GX, 0, -5], [0, GY, -5], [GX, GY, -5], [X0, ym, H + RISE + 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, GX, GY, 8, 1.8); put(solid(g), prism(P, front, r, i, -5, 0)); }
  const box = (x0, y0, x1, y1, z0, z1, par = g, r = 0.8) => { const [a, b] = rings(x0, y0, x1, y1, r, 0.6), s = solid(par); put(s, prism(P, front, a, b, z0, z1)); return s; };

  // the shell: one solid, its open front drawn as four deep bays
  const X1 = X0 + L, pt = [[X0, Y0], [X1, Y0], [X0, D], [X1, D]];
  mk("path", { class: "sil", d: poly(hull([...pt.map((q) => P(...q, 0)), ...pt.map((q) => P(...q, H)), P(X0, ym, H + RISE), P(X1, ym, H + RISE)])) }, g);
  const f = (x0, z0, x1, z1) => poly([P(x0, D, z0), P(x1, D, z0), P(x1, D, z1), P(x0, D, z1)]);
  const bays = [0, 1, 2, 3].map((k) => ({ k, x0: X0 + T + k * BW + 1.2, x1: X0 + T + (k + 1) * BW - 1.2, y: tween(REST[k]), last: NaN }));
  const Z1 = H - 3, Z0 = 2.5;
  for (const b of bays) {
    // what is seen of the bay behind its panel: the floor and the far cheek
    mk("path", { d: f(b.x0, Z0, b.x1, Z1) }, g);
    mk("path", { class: "nf lo", d: open([P(b.x0, D, Z0), P(b.x0, D - 9, Z0), P(b.x1, D - 9, Z0)].slice(0, 2)) + seg(P(b.x0, D - 9, Z0), P(b.x1 - 9, D - 9, Z0)) + seg(P(b.x0, D - 9, Z0), P(b.x0, D - 9, Z1 - 9)) }, g);
  }

  // each bay's panel, with its system standing proud of it
  const at = (b, y) => ({
    q: (u, z) => P(b.x0 + 0.8 + u, y, z),
    tube: (pts, w) => { let a = "", c = ""; const n = pts.length; // a pipe: two parallel lines round its bends
      const off = (s) => pts.map(([u, z], i) => { const p = pts[Math.max(i - 1, 0)], q = pts[Math.min(i + 1, n - 1)]; const d1 = [Math.sign(u - p[0]), Math.sign(z - p[1])], d2 = [Math.sign(q[0] - u), Math.sign(q[1] - z)];
        const n1 = i ? d1 : d2, n2 = i < n - 1 ? d2 : d1; const nx = n1[1] === n2[1] && n1[0] === n2[0] ? -n1[1] : -(n1[1] + n2[1]), nz = n1[1] === n2[1] && n1[0] === n2[0] ? n1[0] : n1[0] + n2[0]; return [u + nx * w * s, z + nz * w * s]; });
      return [...off(1), ...off(-1).reverse()]; },
  });
  const round = (u, z, r, n = 20) => Array.from({ length: n }, (_, i) => [u + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  const W = BW - 4;
  // shapes: [closed outlines, then dim open marks], in the panel's own u and z
  const tb = at({ x0: 0 }, 0).tube;
  const KIT = [
    [[tb([[4, 3], [4, 25]], 1.3), tb([[15, 3], [15, 12], [9, 12], [9, 25]], 1.3), rect(2, 24, 18, 35), round(15, 17.5, 3)], [[[2, 31], [18, 31]], [[13, 17.5], [17, 17.5]], [[2.4, 8], [5.6, 8]], [[2.4, 17], [5.6, 17]]]],
    [[rect(5, 20, 15, 34), rect(2, 5, 7.5, 10.5), rect(12, 5, 17.5, 10.5)], [[[7, 20], [7, 14], [4.7, 14], [4.7, 10.5]], [[13, 20], [13, 16], [14.7, 16], [14.7, 10.5]], [[10, 20], [10, 3]], [[7.5, 24], [7.5, 30]], [[10, 24], [10, 30]], [[12.5, 24], [12.5, 30]], [[5, 37], [5, 34]], [[10, 37], [10, 34]], [[15, 37], [15, 34]]]],
    [[tb([[10, 32], [10, 38.4]], 2), rect(4, 17, 16, 32), round(10, 26, 3), rect(2, 4, 18, 13)], [[[6, 4], [6, 13]], [[10, 4], [10, 13]], [[14, 4], [14, 13]], [[6, 17], [6, 13]], [[14, 17], [14, 13]], [[7, 20], [13, 20]]]],
    [[tb([[6, 38.4], [6, 18], [17, 18]], 3.2), rect(3, 5, 17, 12)], [[[2.8, 32], [9.2, 32]], [[2.8, 25], [9.2, 25]], [[3, 7.4], [17, 7.4]], [[3, 9.7], [17, 9.7]], [[13, 14.8], [13, 21.2]]]],
  ];
  for (const b of bays) {
    const grp = mk("g", {}, g);
    b.rail = mk("path", { class: "nf lo" }, grp); b.el = solid(grp); b.kit = mk("path", { class: "sil" }, grp); b.lo = mk("path", { class: "nf lo" }, grp);
  }
  function draw(b, o) {
    if (Math.abs(o - b.last) < 0.005) return;
    b.last = o;
    const y = D - 5 + o, p = (u, z) => P(b.x0 + 0.6 + u, y + 3, z);
    const [r, i] = rings(b.x0, y, b.x1, y + 3, 0.8, 0.5);
    put(b.el, prism(P, front, r, i, Z0, Z1));
    b.kit.setAttribute("d", KIT[b.k][0].map((s) => poly(s.map((q) => p(...q)))).join(""));
    b.lo.setAttribute("d", KIT[b.k][1].map((s) => open(s.map((q) => p(...q)))).join(""));
    b.rail.setAttribute("d", o > 2 ? seg(P(b.x0 + 2, D, Z0), P(b.x0 + 2, y, Z0)) + seg(P(b.x1 - 1, D, Z1), P(b.x1 - 1, y, Z1)) : "");
  }

  // the roof over them all, with its chimney; the gable end, its door and window
  const roof = mk("g", {}, g), ez = H - 1.5, ap = H + RISE, RT = 3, sx0 = X0 - E, sx1 = X1 + E;
  const eave = D + 5, ez2 = ez - 3;
  mk("path", { class: "nf lo", d: poly([P(X1, 18, 0), P(X1, 29, 0), P(X1, 29, 21), P(X1, 18, 21)]) + poly(Array.from({ length: 20 }, (_, i) => P(X1, ym + 4.5 * Math.cos(i * 0.314), H + 5 + 4.5 * Math.sin(i * 0.314)))) }, g);
  const chim = []; for (const x of [34, 43]) for (const y of [17, 25]) for (const z of [H + 8, ap + 9]) chim.push(P(x, y, z));
  mk("path", { class: "sil", d: poly(hull(chim)) }, roof);
  mk("path", { class: "sil", d: poly([P(sx0, ym, ap + RT), P(sx1, ym, ap + RT), P(sx1, eave, ez2 + RT), P(sx0, eave, ez2 + RT)]) + poly([P(sx0, eave, ez2 + RT), P(sx1, eave, ez2 + RT), P(sx1, eave, ez2), P(sx0, eave, ez2)]) }, roof);
  const gb = [[Y0 - 5, ez2], [ym, ap], [eave, ez2]];
  mk("path", { class: "sil", d: poly([...gb.map(([y, z]) => P(sx1, y, z)), ...gb.slice().reverse().map(([y, z]) => P(sx1, y, z + RT))]) }, roof);
  let cs = ""; for (const t of [0.27, 0.52, 0.77]) { const y = ym + (eave - ym) * t, z = ap + RT - (ap - ez2) * t; cs += seg(P(sx0 + 2, y, z), P(sx1 - 2, y, z)); }
  mk("path", { class: "nf lo", d: cs }, roof);

  // the ladder on the gable end, and the clipboard on its stand
  const lad = (t, y) => P(X1 + 20 - 14 * t, y, 52 * t);
  let d = ""; for (let k = 1; k < 8; k++) d += seg(lad(k / 8, 36), lad(k / 8, 45));
  mk("path", { class: "nf", d }, g);
  const rail = (y) => poly([lad(0, y - 0.8), lad(0, y + 0.8), lad(1, y + 0.8), lad(1, y - 0.8)]);
  mk("path", { class: "sil", d: rail(36) + rail(45) }, g);
  const cb = (x, z) => P(GX - 24 + x, GY - 12 - z * 0.3, z);
  mk("path", { class: "nf", d: seg(cb(9, 20), P(GX - 15, GY - 30, 0)) }, g);
  mk("path", { class: "sil", d: poly([cb(0, 1), cb(18, 1), cb(18, 26), cb(0, 26)]) + poly([cb(5.5, 24), cb(12.5, 24), cb(12.5, 28.5), cb(5.5, 28.5)]) }, g);
  mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((k) => seg(cb(7, 20 - k * 5), cb(15.5, 20 - k * 5))).join("") }, g);
  const dots = [0, 1, 2, 3].map((k) => { const e = flatDot(g, C, 1, "dot off"); place(e, cb(3.6, 20 - k * 5)); return e; });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bays) { draw(b, tval(b.y, now)); if (!tdone(b.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bays.map((b) => P((b.x0 + b.x1) / 2, D + 5, H / 2));
  function hit([sx, sy]) {
    const d = mids.map((m) => Math.abs(sx - m[0])), i = d.indexOf(Math.min(...d));
    return d[i] < 32 && Math.abs(sy - mids[i][1]) < 75 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const on = a < 0 ? FAV : a;
    bays.forEach((b, k) => {
      tset(b.y, a < 0 ? REST[k] : [OUT, 12, 5, 2][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === on);
      b.kit.classList.toggle("hi", k === on);
      dots[k].setAttribute("class", k <= on ? "dot m" : "dot off");
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " checks" : " check");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "homeinspection",
  means: "A house with its front wall off: the pipes, wires, boiler or ducts under the pointer slide out on their panel, the others less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[134, 146], [203, 180], [236, 197], null],
  mount,
});
