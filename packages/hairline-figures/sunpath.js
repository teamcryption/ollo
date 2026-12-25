/**
 * Sun path study: a gabled house with a chimney and a tree on a round site
 * base, under the arc the sun travels from sunrise to sunset, hours beaded
 * along it. The pointer's x is the hour: the sun rides the arc to it and the
 * shadows of house and tree swing round on the base, hatched. At rest it is
 * mid-morning and the sun is bright. The slider is the season: how high the
 * arc climbs at noon.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 80, AR = 76, REST_H = 9.5, H0 = 6.5, H1 = 17.5;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the house: x from -22 to 18, y from -22 to 0, walls 20 high, ridge along x at 36
const HX0 = -22, HX1 = 18, HY0 = -24, HY1 = -2, WZ = 20, RZ = 36, YM = (HY0 + HY1) / 2;
const TREE = [-46, 14, 20, 9]; // x, y, crown height, radius

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let peak = value;
  const C = Cam(45, 0.5, 1.6);
  const sunAt = (h, pk = peak) => { const t = ((h - 6) / 12) * Math.PI, tilt = rad(pk); const r = -Math.cos(t) * AR, up = Math.sin(t) * AR; return [r * 0.707 - up * Math.cos(tilt) * 0.707, -r * 0.707 - up * Math.cos(tilt) * 0.707, up * Math.sin(tilt)]; };
  fit(C, [[-R, -R, -6], [R, R, -6], [R, -R, -6], [-R, R, -6], sunAt(12, 72), sunAt(12, 72).map((v, i) => (i === 2 ? v + 12 : v)), sunAt(12, 30)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  put(solid(g), prism(P, front, disc(0, 0, R, 64), disc(0, 0, R - 2, 64), -6, 0));
  mk("path", { d: poly(ringAt(P, disc(0, 0, R - 6, 64), 0)), class: "nf lo" }, g);
  const shadow = mk("path", { class: "nf lo" }, g);

  // the arc: a slim band on two feet, painted behind the house, hours beaded along it
  const arcG = mk("g", {}, g), band = mk("path", { class: "nf" }, arcG), beads = [];
  for (let h = 7; h <= 17; h++) beads.push({ h, el: mk("circle", { r: 1.7, class: "dot off" }, arcG) });
  const feet = mk("path", { class: "nf" }, arcG);
  function drawArc() {
    const out = [], inn = [];
    for (let i = 0; i <= 48; i++) { const h = 6 + (i / 48) * 12, s = sunAt(h), k = (AR + 1.4) / AR, k2 = (AR - 1.4) / AR; out.push(P(s[0] * k, s[1] * k, s[2] * k)); inn.push(P(s[0] * k2, s[1] * k2, s[2] * k2)); }
    band.setAttribute("d", poly(out.concat(inn.reverse())));
    for (const b of beads) { const p = P(...sunAt(b.h)); b.el.setAttribute("cx", p[0].toFixed(2)); b.el.setAttribute("cy", p[1].toFixed(2)); }
    const f = (h) => { const s = sunAt(h); return poly(hull(ringAt(P, disc(s[0], s[1], 3, 12), 0).concat(ringAt(P, disc(s[0], s[1], 3, 12), 3)))); };
    feet.setAttribute("d", f(6) + f(18));
  }

  // the house: back roof slope, walls, chimney, front slope; door and windows on the long wall
  const roof = (y0, y1, z0, z1) => { const pts = []; for (const t of [0, 2]) pts.push(P(HX0 - 3, y0, z0 + t), P(HX1 + 3, y0, z0 + t), P(HX1 + 3, y1, z1 + t), P(HX0 - 3, y1, z1 + t)); return poly(hull(pts)); };
  mk("path", { d: roof(HY0 - 3, YM, WZ - 2, RZ), class: "sil" }, g);
  const wallPts = [];
  for (const x of [HX0, HX1]) wallPts.push(P(x, HY0, 0), P(x, HY1, 0), P(x, HY0, WZ), P(x, HY1, WZ), P(x, YM, RZ));
  mk("path", { d: poly(hull(wallPts)), class: "sil" }, g);
  const cx = 6;
  mk("path", { d: poly(hull([P(cx, YM - 6, 30), P(cx + 6, YM - 6, 30), P(cx + 6, YM, 30), P(cx, YM - 6, 44), P(cx + 6, YM - 6, 44), P(cx + 6, YM, 44), P(cx, YM, 44), P(cx, YM, 36)])), class: "sil" }, g);
  mk("path", { d: roof(HY1 + 3, YM, WZ - 2, RZ), class: "sil" }, g);
  const wy = HY1, rect = (x0, x1, z0, z1) => poly([P(x0, wy, z0), P(x1, wy, z0), P(x1, wy, z1), P(x0, wy, z1)]);
  mk("path", { d: rect(-6, 1, 0, 13) + rect(-17, -10, 7, 14) + rect(6, 13, 7, 14), class: "nf lo" }, g);
  mk("path", { d: poly([P(HX1, -19, 7), P(HX1, -7, 7), P(HX1, -7, 14), P(HX1, -19, 14)]) + poly([P(HX1, -16, 24), P(HX1, -10, 24), P(HX1, -10, 29), P(HX1, -16, 29)]), class: "nf lo" }, g);
  // the steps at the door
  { const [o, i] = rings(-8, HY1, 3, HY1 + 5, 1, 0.5); put(solid(g), prism(P, front, o, i, 0, 2)); }

  // the tree: a trunk and a round crown
  const [tx, ty, tz, tr] = TREE;
  put(solid(g), prism(P, front, disc(tx, ty, 1.6, 12), disc(tx, ty, 1, 12), 0, tz));
  const crown = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI - Math.PI / 2; crown.push(...ringAt(P, disc(tx, ty, tr * Math.cos(a), 24), tz + tr * Math.sin(a))); }
  mk("path", { d: poly(hull(crown)), class: "nf" }, g);

  // the sun: a ball with short rays, in front of everything
  const sunG = mk("g", {}, svg), ball = mk("path", { d: poly(circ(9, 28).map((q) => [q.u, q.v])), class: "sil hi" }, sunG), rays = mk("path", { class: "nf" }, sunG);
  let rayD = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rayD += seg([Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 17, Math.sin(a) * 17]); }
  rays.setAttribute("d", rayD);

  const LIM = R - 3, NORM = Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * 6.2832), Math.sin((i / 48) * 6.2832)]);
  function clip(poly2) {
    let pts = poly2;
    for (const [nx, ny] of NORM) {
      const out = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], da = a[0] * nx + a[1] * ny - LIM, db = b[0] * nx + b[1] * ny - LIM; if (da <= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } }
      pts = out; if (!pts.length) break;
    }
    return pts;
  }
  function shade(pts3, s) {
    const fl = pts3.map(([x, y, z]) => [x - (z * s[0]) / s[2], y - (z * s[1]) / s[2]]);
    const h = clip(hull(fl.map(([x, y]) => [x, y]).map((p) => [p[0], p[1]])));
    if (h.length < 3) return "";
    let d = poly(h.map(([x, y]) => P(x, y, 0)));
    // hatch with world lines x - y = c
    const cs = h.map(([x, y]) => x - y), c0 = Math.min(...cs), c1 = Math.max(...cs);
    for (let c = Math.ceil(c0 / 3.5) * 3.5; c < c1; c += 3.5) {
      const hits = [];
      for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], fa = a[0] - a[1] - c, fb = b[0] - b[1] - c; if (fa * fb < 0) { const t = fa / (fa - fb); hits.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } }
      if (hits.length === 2) d += seg(P(hits[0][0], hits[0][1], 0), P(hits[1][0], hits[1][1], 0));
    }
    return d;
  }
  const house3 = [];
  for (const x of [HX0, HX1]) house3.push([x, HY0, 0], [x, HY1, 0], [x, HY0 - 3, WZ - 2], [x, HY1 + 3, WZ - 2], [x, YM, RZ]);
  house3.push([cx, YM - 6, 44], [cx + 6, YM, 44]);
  const tree3 = [[tx, ty, 0]]; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; for (const z of [tz - tr * 0.7, tz, tz + tr * 0.7]) { const rr = tr * Math.sqrt(1 - ((z - tz) / tr) ** 2); tree3.push([tx + rr * Math.cos(a), ty + rr * Math.sin(a), z]); } }

  const hs = spring(REST_H);
  let last = "";
  function draw(h) {
    const key = h.toFixed(3) + "," + peak;
    if (key === last) return;
    last = key;
    const s = sunAt(h), sp = P(...s), sh = { ...s }, dir = [s[0], s[1], Math.max(s[2], 9)];
    void sh;
    sunG.setAttribute("transform", `translate(${sp[0].toFixed(2)} ${sp[1].toFixed(2)})`);
    shadow.setAttribute("d", shade(house3, dir) + shade(tree3, dir));
    for (const b of beads) b.el.setAttribute("class", b.h <= h + 0.01 ? "dot m" : "dot off");
  }
  drawArc();
  const B = register(stage, (dt) => { const m = stepS(hs, dt); draw(hs.x); return m; });
  bag.add(B.unregister);

  const c0 = P(0, 0, 0), span = P(AR * 0.707, -AR * 0.707, 0)[0] - c0[0];
  function move([sx, sy]) {
    if (Math.abs(sx - c0[0]) > span + 20 || sy < 20 || sy > 300) return leave();
    const u = clamp((sx - c0[0]) / span, -0.97, 0.97), h = 6 + (Math.acos(-u) / Math.PI) * 12;
    hs.t = clamp(h, H0 + 1, H1 - 1);
    read.textContent = hs.t.toFixed(1) + " h";
    B.wake();
  }
  function leave() { hs.t = REST_H; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { peak = v; drawArc(); last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "sunpath",
  means: "A house on a round site under the sun's arc: the pointer sets the hour, the sun rides the arc and the shadows swing round the base.",
  rules: [1, 3, 5, 8],
  range: [30, 52, 70],
  tour: [[110, 150], [200, 150], [300, 150], null],
  mount,
});
