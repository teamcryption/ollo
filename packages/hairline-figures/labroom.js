/**
 * Laboratory room: a two-wall lab on one slab. A fume hood stands against
 * one wall, a cabinet with a duct and a glass sash across its mouth; a bench
 * runs along the other with a microscope and glassware under a shelf of
 * bottles, and two stools wait beside it. The pointer's height on the hood
 * sets how far the sash is raised, and once it is clear a tray carries the
 * flask out. At rest the sash is a hand's width up and a flask on the bench
 * is bright. The slider is the sash's reach.
 *
 * The pattern: one continuous part; a spring follows the pointer's height on
 * the hood's face plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 104, D = 84, H = 66, T = 4, F = 26, HX0 = 42, HX1 = 98, ZB = 24, ZO = 50, HT = 76, UP = 24, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T - 2, -T - 2, H], [W + 2, -T, 0], [-T, D + 2, 0], [W + 2, D + 2, -4], [60, 12, HT + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  // a rounded box, a line on it, and panels on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing (jar, flask, pot, stool): its outline from a profile of [radius, height]
  const turnedD = (x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 13 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 12), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return [poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), open(arc(e, 0, 180))];
  };
  const turned = (p, x, y, prof) => { const s = solid(p), [sil, crease] = turnedD(x, y, prof); put(s, { sil, crease }); return s; };
  // the room: a floor slab and two back walls with real thickness
  const g = mk("g", {}, svg);
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 3, 3, 3, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(W, 0, H), P(0, 0, H), P(0, D, H)]) + seg(P(0, 0, 0), P(0, 0, H)) + open([P(W, 0, 3), P(0, 0, 3), P(0, D, 3)]));
  // a wall clock in the corner the hood leaves free
  const dial = (q) => poly(Array.from({ length: 28 }, (_, k) => { const a = rad(k * 360 / 28); return P(10 + q * Math.cos(a), 0, 50 + q * Math.sin(a)); }));
  ln(g, dial(6.4), "sil");
  ln(g, dial(5.2) + open([P(10, 0, 53.6), P(10, 0, 50), P(12.6, 0, 48.6)]));

  // the bench on the left wall, the shelf over it, and what stands on them
  box(g, 0, 22, 18, 82, 0, 22, 1.5, 0.9);
  for (let k = 0; k < 4; k++) ln(g, qx(24 + k * 14.4, 3, 36 + k * 14.4, 14, 18) + qx(24 + k * 14.4, 15.5, 36 + k * 14.4, 20.5, 18) + seg(P(18, 28 + k * 14.4, 18), P(18, 32 + k * 14.4, 18)));
  box(g, 0, 20, 20, 84, 22, 25, 2, 1);
  box(g, 0, 30, 8, 78, 44, 46, 1, 0.6);
  [[35, 10], [44, 7], [53, 11], [62, 8], [71, 10]].forEach(([y, h], k) => turned(g, 4, y, k % 2 ? [[3.4, 46], [3.4, 46 + h]] : [[3.2, 46], [3.2, 43 + h], [1.5, 45 + h], [1.5, 47 + h]]));
  const flask = (x, y, z, r, h) => [[r, z], [r, z + 1.5], [r * 0.3, z + h * 0.6], [r * 0.3, z + h], [r * 0.42, z + h]];
  turned(g, 9, 29, [[2, 25], [2, 36], [2.5, 36], [2.5, 37]]);
  const star = turned(g, 10, 41, flask(0, 0, 25, 5.4, 15));
  ln(star.g, open([-1, -0.5, 0, 0.5, 1].map((t) => { const q = P(10, 41, 28.5 - 0.6 * (1 - t * t)); return [q[0] + t * 4.1 * C.S, q[1]]; })));
  // the microscope: foot, stage, arm, tube
  box(g, 4, 60, 17, 72, 25, 27, 2, 0.8);
  box(g, 5, 64, 8, 68, 27, 40, 1, 0.5);
  box(g, 6, 61.5, 16, 70.5, 31, 32.4, 1, 0.5);
  turned(g, 11, 66, [[1.4, 33.5], [1.4, 36], [2.4, 36], [2.4, 44], [1.7, 44], [1.7, 48]]);
  box(g, 5, 64, 10, 68, 38, 40.5, 1, 0.5);

  // the fume hood: base cabinet, the open mouth with its inside, the header and the duct
  turned(g, 70, 10, [[6, HT], [6, HT + 13]]);
  box(g, HX0, 0, HX1, F, 0, HT, 2, 1.2);
  ln(g, qy(HX0 + 3, 3, 69, 19, F) + qy(71, 3, HX1 - 3, 19, F) + seg(P(66, F, 9), P(66, F, 14)) + seg(P(74, F, 9), P(74, F, 14)) + open([P(HX0, F, 21.5), P(HX1, F, 21.5), P(HX1, 0, 21.5)]));
  ln(g, qy(HX0 + 4, ZB, HX1 - 4, ZO, F), "sil");
  const cx = HX0 + 4, k45 = Math.SQRT2 * C.k / Math.sqrt(1 - C.k * C.k), dp = 18;
  ln(g, open([P(cx, F, ZB), P(cx, F - dp, ZB), P(HX1 - 4 - dp, F - dp, ZB)]) + seg(P(cx, F - dp, ZB), P(cx, F - dp, ZO - dp * k45)));
  const tray = solid(g), fl = solid(g), sash = mk("g", {}, g);
  const pane = ln(sash, "", "sil"), bars = ln(sash, "");

  const REACH = () => lerp(0.75, 1, reach), sp = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const s = t * UP, out = Math.max(0, t - 0.5) * 2 * 30;
    const [r, i] = rings(54, 12, 76, 22 + out, 1.5, 0.8);
    put(tray, prism(P, front, r, i, ZB, ZB + 1.6));
    const [sil, crease] = turnedD(65, 16 + out, flask(0, 0, ZB + 1.6, 5.4, 14));
    put(fl, { sil, crease });
    const a = ZB + s, b = a + ZO - ZB;
    pane.setAttribute("d", qy(HX0 + 3, a, HX1 - 3, b, F + 1));
    bars.setAttribute("d", qy(HX0 + 5.5, a + 4, HX1 - 5.5, b - 2, F + 1) + seg(P(64, F + 1, a + 2), P(76, F + 1, a + 2)) + seg(P(54, F + 1, a + 8), P(62, F + 1, a + 19)) + seg(P(60, F + 1, a + 8), P(68, F + 1, a + 19)));
  }
  // two stools by the bench
  for (const [x, y] of [[36, 46], [40, 70]]) {
    turned(g, x, y, [[6, 0], [6, 1.4]]);
    turned(g, x, y, [[1.3, 1.4], [1.3, 15]]);
    turned(g, x, y, [[6, 15], [6.6, 16], [6.6, 18]]);
  }

  const mark = (o) => { star.sil.classList.toggle("hi", !o); pane.classList.toggle("hi", o); };
  const say = (p) => Math.round(p * 60) + " cm";
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function go(p) {
    sp.t = p === null ? REST : p;
    if ((p !== null) !== on) { on = p !== null; mark(on); }
    read.textContent = on ? say(p) : "rest";
    B.wake();
  }
  // the hit: the pointer's height on the hood's face plane, y = F
  function at([sx, sy]) {
    const c = Math.SQRT1_2, x = (sx - C.ox) / C.S / c + F, z = ((x + F) * c * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    return clamp((z - ZB) / (ZO + 4 - ZB), 0, 1) * REACH();
  }
  go(null);
  bag.add(pointer(stage, { move: (p) => go(at(p)), leave: () => go(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "labroom",
  means: "A laboratory with a fume hood: the sash rises to the pointer's height, and once it is clear a tray brings the flask out.",
  rules: [1, 3, 5, 8],
  range: [0, 0.8, 1],
  tour: [[249, 175], [249, 110], [249, 150], null],
  mount,
});
