/**
 * Radome: a weather radar on a lattice tower, a geodesic dome on a round deck.
 * A panel in the dome's front hinges down to show the dish inside. The pointer
 * is where the radar should look: the panel drops open and the dish swings on
 * a spring to aim at it. At rest the panel stands ajar, the dish turned aside,
 * and the beacon on top is bright. The slider is how quickly the dish follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is a fixed
 * plane at the dish's height, which never moves.
 */
const {
  Cam, fit, hull, poly, open, prism, proj, rings, circ, seg, unproj, spring, stepS, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 50, FOOT = 24, TOPW = 12, R = 36, DECK = 3, ZC = H + DECK + 22, LAT0 = Math.asin(-22 / R);
const FACE = Math.PI / 4, LA = -0.3, LB = 0.42, LW = 0.55, RD = 12, EL = 0.22, REST = FACE - 0.75;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const sp = (lon, lat, r = R) => [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), ZC + r * Math.sin(lat)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[FOOT, FOOT, 0], [-FOOT, -FOOT, 0], [FOOT, -FOOT, 0], [-FOOT, FOOT, 0], [0, 0, ZC + R + 2]];
  for (let k = 0; k < 8; k++) ext.push(sp((k / 8) * Math.PI * 2, 0));
  fit(C, ext, 200, 164);
  const P = proj(C), PP = (p) => P(p[0], p[1], p[2]);
  const o = P(0, 0, 0), ax = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)];
  let V = unit(cross(ax.map((p) => p[0] - o[0]), ax.map((p) => p[1] - o[1])));
  if (V[2] < 0) V = V.map((x) => -x);
  const vis = (n) => dot(n, V) > 0.02;
  const g = mk("g", {}, svg);

  // the tower: four tapered legs and their X bracing, back faces first
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const at = (s, z) => { const w = FOOT + (TOPW - FOOT) * (z / H); return [s[0] * w, s[1] * w, z]; };
  let brace = "", legd = "";
  const faces = [[[-1, -1], [1, -1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]], [[-1, 1], [1, 1]]];
  for (const [a, b] of faces) for (let i = 0; i < 3; i++) {
    const z0 = (i * H) / 3, z1 = ((i + 1) * H) / 3;
    brace += seg(PP(at(a, z0)), PP(at(b, z1))) + seg(PP(at(b, z0)), PP(at(a, z1))) + seg(PP(at(a, z1)), PP(at(b, z1)));
  }
  for (const s of legs) legd += seg(PP(at(s, 0)), PP(at(s, H)));
  mk("path", { class: "nf lo", d: brace }, g);
  mk("path", { class: "nf sil", d: legd }, g);
  put(solid(g), prism(P, () => true, circ(24, 48), circ(22.5, 48), H, H + DECK));
  // the dome: a hull of the truncated sphere, a triangulated lattice on its near side
  const domePts = [];
  for (let i = 0; i <= 12; i++) for (let j = 0; j < 48; j++) domePts.push(PP(sp((j / 48) * Math.PI * 2, LAT0 + (i / 12) * (Math.PI / 2 - LAT0))));
  mk("path", { class: "sil", d: poly(hull(domePts)) }, g);
  const NR = 5, NL = 12, lat = (i) => LAT0 + (i / NR) * (Math.PI / 2 - LAT0 - 0.15), lon = (i, j) => ((j + (i % 2) * 0.5) / NL) * Math.PI * 2;
  let lat3 = "";
  const edge = (a, b) => { const m = unit([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - ZC]); if (vis(m)) lat3 += seg(PP(a), PP(b)); };
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NL; j++) {
    const p = sp(lon(i, j), lat(i));
    if (i > 0) edge(p, sp(lon(i, j + 1), lat(i)));
    if (i < NR) { edge(p, sp(lon(i + 1, j), lat(i + 1))); edge(p, sp(lon(i + 1, j + (i % 2 ? 1 : -1)), lat(i + 1))); }
    else edge(p, sp(0, Math.PI / 2));
  }
  mk("path", { class: "nf lo", d: lat3 }, g);
  // the opening, the dish inside it, then the panel hinged at its foot
  const patch = [];
  for (let i = 0; i <= 8; i++) patch.push(sp(FACE - LW + (i / 8) * 2 * LW, LA));
  for (let i = 0; i <= 6; i++) patch.push(sp(FACE + LW, LA + (i / 6) * (LB - LA)));
  for (let i = 0; i <= 8; i++) patch.push(sp(FACE + LW - (i / 8) * 2 * LW, LB));
  for (let i = 0; i <= 6; i++) patch.push(sp(FACE - LW, LB - (i / 6) * (LB - LA)));
  mk("path", { d: poly(patch.map(PP)) }, g);
  const body = mk("path", { class: "sil" }, g), dishRim = mk("path", { class: "nf lo" }, g), feed = mk("path", { class: "nf" }, g);
  const panel = mk("path", { class: "sil" }, g);
  const beacon = flatDot(g, C, 1.8, "dot");
  place(beacon, P(0, 0, ZC + R + 1.2));
  const piv = sp(FACE, 0.05, R * 0.62), hinge = sp(FACE, LA), axis = [-Math.sin(FACE), Math.cos(FACE), 0];
  const rot = (p, th) => {
    const v = [p[0] - hinge[0], p[1] - hinge[1], p[2] - hinge[2]], c = Math.cos(th), s = Math.sin(th), k = axis, kv = cross(k, v), kd = dot(k, v);
    return v.map((x, j) => hinge[j] + x * c + kv[j] * s + k[j] * kd * (1 - c));
  };
  const sgn = rot(sp(FACE, LB), 0.3)[0] > sp(FACE, LB)[0] ? 1 : -1;

  const aim = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), elev = spring(EL, { k: 100 * value, c: 18 * Math.sqrt(value) }), door = tween(0.3);
  const pivS = PP(piv);
  let lastA = NaN, lastD = NaN, over = null;
  function draw(now) {
    const a = aim.x, e = elev.x, dd = tval(door, now);
    if (a + 7 * e !== lastA) {
      lastA = a + 7 * e;
      const d = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], u = unit(cross(d, [0, 0, 1])), v = cross(u, d);
      const ring = (off, r) => Array.from({ length: 28 }, (_, i) => {
        const t = (i / 28) * Math.PI * 2;
        return P(...[0, 1, 2].map((j) => piv[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
      });
      const rim = ring(3, RD), back = ring(-3, 2.6), face = dot(d, V) > 0;
      body.setAttribute("d", poly(hull(rim.concat(back))));
      dishRim.setAttribute("d", face ? poly(ring(2.2, RD - 1.6)) : "");
      feed.setAttribute("d", face ? seg(PP(piv), P(...[0, 1, 2].map((j) => piv[j] + d[j] * 10))) : "");
    }
    if (dd !== lastD) { lastD = dd; panel.setAttribute("d", poly(patch.map((p) => PP(rot(p, sgn * dd * 1.7))))); }
  }
  const B = register(stage, (dt, now) => { const m = stepS(aim, dt), n = stepS(elev, dt); draw(now); return m || n || !tdone(door, now); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    tset(door, over ? 1 : 0.3, now, 0);
    if (over) { const t = Math.atan2(over[1] - piv[1], over[0] - piv[0]); aim.t = aim.t + wrap(t - aim.t); }
    else aim.t = aim.t + wrap(REST - aim.t);
    elev.t = over ? over[2] : EL;
    body.classList.toggle("hi", !!over);
    beacon.setAttribute("class", over ? "dot m" : "dot");
    const b = Math.round(((aim.t * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? String(b).padStart(3, "0") + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], piv[2]);
      const e = Math.max(-0.15, Math.min(0.85, (pivS[1] - p[1]) / 110));
      over = Math.hypot(x - piv[0], y - piv[1]) < 4 ? [...(over ?? [x + 5, y + 5]).slice(0, 2), e] : [x, y, e];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { aim.k = elev.k = 100 * v; aim.c = elev.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "radomes",
  means: "A weather radar dome on a lattice tower: a panel drops open and the dish inside swings to aim at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 120], [110, 130], [200, 290], null],
  mount,
});
