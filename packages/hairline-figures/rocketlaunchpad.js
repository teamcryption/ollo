/**
 * Rocket launch pad: a rocket with two strap-on boosters on its launch table
 * over a flame trench, a lattice service tower beside it with three walkway
 * arms, and two fuel spheres on legs. The pointer picks an arm by its height:
 * it swings clear of the rocket, and the others follow part of the way,
 * staggered from it, and the rocket lifts off its table on its exhaust. At
 * rest the top arm is just swinging off, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single column (riffle), on hinged arms; the
 * hit is each arm's height on the tower, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 46, TX = -18, TY = 22, HW = 8, TH = 98, RX = 12, RY = -8, ARMS = [44, 62, 80], LEN = 24, FAV = 2, OPEN = 104, UP = 16;
const REST = [0, 0, 34];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-A, -A, 0], [A, A, -5], [A, -A, 0], [-A, A, 0], [TX, TY, TH + 16], [RX, RY, 108 + UP]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const arc = (x, y, r, z, a0 = 0, a1 = 180) => Array.from({ length: 17 }, (_, k) => { const a = rad(a0 + ((a1 - a0) * k) / 16), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
  // a body of revolution from [radius, height] pairs, foot first, closed by its nose
  const turned = (p, x, y, prof, cls = "sil") => {
    const side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return ln(p, poly([...arc(x, y, prof[0][0], prof[0][1], 180, 0), ...prof.slice(1).map(side(1)), ...prof.slice(1).reverse().map(side(-1))]), cls);
  };
  const nose = (r, z0, h, n = 10) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [r * Math.sqrt(Math.max(0, 1 - t * t * (0.6 + 0.4 * t))), z0 + h * t]; });

  // the pad, the flame trench running out from under the table
  box(g, -A, -A, A, A, -5, 0, 5, 1.6);
  ln(g, poly([P(RX - 7, RY, 0), P(RX + 7, RY, 0), P(RX + 7, A - 6, 0), P(RX - 7, A - 6, 0)]), "");
  ln(g, open([P(RX - 7, RY, 0), P(RX - 7, RY, -4)]) + open([P(RX - 4, RY + 10, 0), P(RX - 4, A - 9, 0), P(RX + 4, A - 9, 0), P(RX + 4, RY + 10, 0)]));

  // the fuel spheres, at the far right corner
  const tank = (x, y, r, z) => {
    ln(g, [[-0.8, 0], [0, 0.8], [0.8, 0], [0, -0.8]].map(([a, b]) => seg(P(x + a * r, y + b * r, 0), P(x + a * r, y + b * r, z))).join(""), "nf");
    const c = P(x, y, z), o = (k, a0, a1) => Array.from({ length: 41 }, (_, i) => { const t = rad(a0 + ((a1 - a0) * i) / 40); return [c[0] + r * C.S * Math.cos(t), c[1] + r * C.S * k * Math.sin(t)]; });
    ln(g, poly(o(1, 0, 360)), "sil");
    ln(g, open(o(0.5, 0, 180)));
  };

  // the service tower: four legs, floors and cross braces, a mast and a hoist
  const tw = mk("g", {}, g), x0 = TX - HW, x1 = TX + HW, y0 = TY - HW, y1 = TY + HW;
  box(tw, x0 - 3, y0 - 3, x1 + 3, y1 + 3, 0, 3, 1.5, 0.8);
  mk("path", { class: "sil", d: poly(hull([...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(([x, y]) => [P(x, y, 3), P(x, y, TH)])])) }, tw);
  let lat = "";
  for (let z = 3; z < TH - 1; z += 19) {
    const u = z + 19;
    lat += open([P(x0, y1, u), P(x1, y1, u), P(x1, y0, u)]) + seg(P(x0, y1, z), P(x1, y1, u)) + seg(P(x1, y1, z), P(x0, y1, u)) + seg(P(x1, y0, z), P(x1, y1, u)) + seg(P(x1, y1, z), P(x1, y0, u));
  }
  ln(tw, lat + seg(P(x1, y1, 3), P(x1, y1, TH)));
  box(tw, x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, TH, TH + 3, 1.2, 0.8);
  ln(tw, seg(P(TX, TY, TH + 3), P(TX, TY, TH + 16)), "nf sil");

  tank(34, -32, 9, 14);

  // the rocket on its table: far booster, core, near booster
  box(g, RX - 13, RY - 13, RX + 13, RY + 13, 0, 7, 3, 1.4);
  const plume = mk("g", {}, g), rk = mk("g", {}, g), lift = tween(0);
  const jets = [[-8.4, 3], [8.4, 3], [0, 5]].map(([s, w]) => ({ x: RX + s, y: RY - s, w, hot: ln(plume, "", ""), core: ln(plume, "") }));
  const jet = (j, w, z1, z0) => {
    const q = ([u, t]) => { const c = P(j.x, j.y, z0 + (z1 - z0) * t); return [c[0] + u * w * C.S, c[1]]; }, half = [[0.4, 0.15], [0.95, 0.45], [1.15, 0.75], [0.8, 1.1]];
    return poly([[0, 0], ...half, ...half.slice().reverse().map(([u, t]) => [-u, t])].map(q));
  };
  let up = NaN;
  function fly(h) {
    if (h === up) return;
    up = h;
    rk.setAttribute("transform", `translate(0 ${P(0, 0, h)[1] - P(0, 0, 0)[1]})`);
    for (const j of jets) { j.hot.setAttribute("d", h < 1 ? "" : jet(j, j.w, 9 + h, 8)); j.core.setAttribute("d", h < 4 ? "" : jet(j, j.w * 0.5, 9 + h, 8 + h * 0.4)); }
  }
  const boost = (s) => {
    const x = RX + s * 8.4, y = RY - s * 8.4;
    turned(rk, x, y, [[3.2, 8], [2.2, 12], [4.4, 14], [4.4, 40], ...nose(4.4, 40, 11)]);
    ln(rk, open(arc(x, y, 4.4, 39)) + open(arc(x, y, 4.4, 17)));
  };
  boost(-1); boost(1);
  turned(rk, RX, RY, [[5, 8], [3.6, 12], [8, 15], [8, 60], [8, 64], [7, 68], [7, 82], ...nose(7, 82, 24)]);
  ln(rk, open(arc(RX, RY, 8, 18)) + open(arc(RX, RY, 8, 34)) + open(arc(RX, RY, 8, 63)) + open(arc(RX, RY, 7, 69)) + open(arc(RX, RY, 7, 82)));
  tank(30, 34, 8, 13);

  // the arms: hinged on the tower's corner nearest the rocket
  const HXY = [x1, y0], base = Math.atan2(RY - HXY[1], RX - HXY[0]);
  const arms = ARMS.map((z, k) => ({ k, z, g: mk("g", {}, g), a: tween(REST[k]), last: NaN })).map((m) => ({ ...m, beam: solid(m.g), cab: solid(m.g) }));
  const reach = Math.hypot(RX - HXY[0], RY - HXY[1]) - 8;
  function draw(m, deg) {
    if (deg === m.last) return;
    m.last = deg;
    const a = base + rad(deg), c = Math.cos(a), s = Math.sin(a), L = Math.max(reach, LEN * 0.7);
    const T = (r) => r.map((q) => ({ u: HXY[0] + q.u * c - q.v * s, v: HXY[1] + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const [b, bi] = rings(-2, -2.6, L, 2.6, 1, 0.7), [q, qi] = rings(L - 6, -3.8, L, 3.8, 1.2, 0.8);
    put(m.beam, prism(P, front, T(b), T(bi), m.z, m.z + 4));
    put(m.cab, prism(P, front, T(q), T(qi), m.z - 1.5, m.z + 7));
  }
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(lift, now);
    fly(tval(lift, now));
    for (const m of arms) { draw(m, tval(m.a, now)); if (!tdone(m.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = ARMS.map((z) => P(HXY[0], HXY[1], z + 2)[1]), box0 = [P(-A, A, 0)[0], P(A, -A, 0)[0]];
  function hit([sx, sy]) {
    if (sx < box0[0] || sx > box0[1] || sy < P(TX, TY, TH + 10)[1] || sy > P(A, A, -5)[1]) return -1;
    return mids.reduce((b, m, k) => (Math.abs(m - sy) < Math.abs(mids[b] - sy) ? k : b), 0);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const m of arms) {
      const d = Math.abs(m.k - a);
      tset(m.a, a < 0 ? REST[m.k] : [OPEN, 66, 40][d], now, from < 0 ? 0 : Math.abs(m.k - from) * stag);
      const on = m.k === (a < 0 ? FAV : a);
      m.beam.sil.classList.toggle("hi", on); m.cab.sil.classList.toggle("hi", on);
    }
    tset(lift, a < 0 ? 0 : UP, now, a < 0 ? 0 : 240);
    read.textContent = a < 0 ? "rest" : OPEN + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rocketlaunchpad",
  means: "A rocket beside its service tower: the arm at the pointer's height swings clear, the others follow, and the rocket lifts off.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[167, 100], [167, 130], [167, 160], null],
  mount,
});
