/**
 * Ice cream parlour: a serving counter with eight tubs under curved glass, a
 * rack of empty cones on the back shelf and a giant two-scoop cone standing
 * at its end. The glass is in four sections hinged along the shelf. The
 * pointer picks a section: it swings up and the ice cream under it rises,
 * and the sections beside it lift less, staggered from it. At rest one
 * section stands ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * counter's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, rad, register, solid,
} = HL;

const N = 4, PITCH = 27, X0 = 6, X1 = X0 + N * PITCH, YB = 32, YF = 68, ZC = 28, ZH = 53;
const REST = [4, 0, 20, 2], FAV = 2, LIFTS = [100, 32, 12, 4], KX = -17, KY = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.8;
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-36, 12, -4], [X1 + 6, 12, -4], [-36, 78, -4], [X1 + 6, 78, -4], [KX, KY, 91], [20, 20, 78]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, par = g) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const at = (cx, cy, R, n = 36) => circ(R, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  /** A wafer cone, point down, with its lattice. */
  const cone = (cx, cy, r0, r1, z0, z1, bars) => {
    const s = solid(g), rim = run(at(cx, cy, r1), front);
    let d = "";
    for (let k = 1; k < bars; k++) {
      const t = k / bars, a = rim[Math.round(t * (rim.length - 1))], b = rim[Math.round((1 - t) * (rim.length - 1))];
      const low = (q, u) => P(cx + (q.u - cx) * u, cy + (q.v - cy) * u, z0 + (z1 - z0) * u);
      d += seg(low(a, 1), low(b, Math.abs(t - 0.5) < 0.1 ? 0.2 : 0.42));
    }
    put(s, { sil: poly(hull(ringAt(P, at(cx, cy, r0), z0).concat(ringAt(P, at(cx, cy, r1), z1)))), crease: d });
    return s;
  };
  /** A scoop: a ball whose lower edge drips. */
  const scoop = (x, y, z, r) => {
    const [cx, cy] = P(x, y, z), R = r * S, pts = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([cx + R * 1.1 * Math.cos(t * Math.PI), cy + R * (0.34 * Math.sin(t * Math.PI) + 0.17 * Math.abs(Math.sin(t * Math.PI * 4)))]); }
    const shine = [];
    for (let i = 0; i <= 8; i++) { const a = rad(200 + i * 7); shine.push([cx + R * 0.72 * Math.cos(a), cy + R * 0.72 * Math.sin(a)]); }
    mk("path", { class: "sil", d: poly(pts) }, g);
    mk("path", { class: "nf lo", d: open(shine) }, g);
  };

  // the floor, then the giant cone in its stand
  box(-36, 12, X1 + 6, 78, -4, 0, 4, 1.6);
  put(solid(g), { sil: poly(hull(ringAt(P, at(KX, KY, 13), 0).concat(ringAt(P, at(KX, KY, 11), 6)))), crease: open(ringAt(P, run(at(KX, KY, 9.6), front), 6)) });
  cone(KX, KY, 3, 13, 5, 49, 6);
  scoop(KX, KY, 54, 14.5);
  scoop(KX, KY, 71, 11.5);
  { const [x, y] = P(KX, KY, 86); mk("path", { class: "nf sil", d: open([[x, y], [x + 3, y - 8], [x + 8, y - 11]]) }, g); mk("ellipse", { class: "sil", cx: x, cy: y, rx: 6, ry: 6 }, g); }

  // the back shelf with its rack of cones, then the counter, its iced trim and its tubs
  box(X0, 17, X1, YB, 0, ZH, 2, 1);
  box(X0 + 8, 19, X0 + 68, 29, ZH, ZH + 6, 2, 0.8);
  for (let i = 0; i < 4; i++) cone(X0 + 16 + i * 14.6, 24, 2.4, 5.4, ZH + 5, ZH + 20, 3);
  box(X0, YB, X1, YF, 0, ZC, 2.4, 1.2);
  const trim = [];
  for (let i = 0; i <= 96; i++) trim.push(P(X0 + 2 + (i / 96) * (X1 - X0 - 4), YF, ZC - 5 - 4 * Math.abs(Math.sin((i / 96) * Math.PI * 12))));
  mk("path", { class: "nf lo", d: open(trim) + seg(P(X0 + 2, YF, 4), P(X1 - 2, YF, 4)) }, g);

  const tubs = [], lids = [];
  for (let c = 0; c < N; c++) for (let r = 0; r < 2; r++) {
    const x = X0 + (c + 0.5) * PITCH, y = YB + 10.5 + r * 15.5, grp = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(ringAt(P, rrect(x - 11, y - 6.6, x + 11, y + 6.6, 3, 5), ZC)) }, grp);
    tubs.push({ c, x, y, up: tween(0), last: NaN, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) });
  }
  // the glass: the fixed end panes, then four curved sections
  const curve = (x, deg, n = 12) => {
    const pts = [], co = Math.cos(rad(deg)), si = Math.sin(rad(deg));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2), dy = (YF - 1.5 - YB) * Math.sin(a), dz = (ZH - ZC) * (Math.cos(a) - 1);
      pts.push(P(x, YB + dy * co - dz * si, ZH + dy * si + dz * co));
    }
    return pts;
  };
  mk("path", { class: "nf lo", d: open(curve(X0 + 0.6, 0)) + open(curve(X1 - 0.6, 0)) }, g);
  for (let c = 0; c < N; c++) {
    const grp = mk("g", {}, g);
    lids.push({ c, a: tween(REST[c]), last: NaN, cr: mk("path", { class: "nf lo" }, grp), sil: mk("path", { class: "nf sil" }, grp) });
  }

  function drawLid(l, a) {
    if (a === l.last) return;
    l.last = a;
    const x0 = X0 + l.c * PITCH + 1.4, x1 = x0 + PITCH - 2.8, p = curve(x0, a), q = curve(x1, a);
    l.sil.setAttribute("d", poly(p.concat(q.slice().reverse())));
    const u = curve(x0 + 5, a), v = curve(x0 + 9, a);
    l.cr.setAttribute("d", open(u.slice(3, 8)) + open(v.slice(4, 7)));
  }
  function drawTub(t, up) {
    if (up === t.last) return;
    t.last = up;
    const h = 6 + up, ring = (a, b, z) => ringAt(P, rrect(t.x - a, t.y - b, t.x + a, t.y + b, b, 6), z);
    t.sil.setAttribute("d", poly(hull(ring(9.6, 5.4, ZC).concat(ring(9, 5, ZC + h * 0.5), ring(5, 2.6, ZC + h)))));
    t.cr.setAttribute("d", open(ringAt(P, run(rrect(t.x - 6.6, t.y - 3.6, t.x + 6.6, t.y + 3.6, 3.5, 6), front), ZC + h * 0.72)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of lids) { drawLid(l, tval(l.a, now)); if (!tdone(l.a, now)) moving = true; }
    for (const t of tubs) { drawTub(t, tval(t.up, now)); if (!tdone(t.up, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    if (x < X0 - 5 || x > X1 + 8 || y < YB - 30 || y > YF + 30) return -1;
    return clamp(Math.floor((x - X0) / PITCH), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const l of lids) {
      const d = Math.abs(l.c - a);
      tset(l.a, a < 0 ? REST[l.c] : LIFTS[d], now, a < 0 ? 0 : d * stag);
      l.sil.classList.toggle("hi", l.c === (a < 0 ? FAV : a));
    }
    for (const t of tubs) { const d = Math.abs(t.c - a); tset(t.up, a < 0 ? 0 : d === 0 ? 8 : d === 1 ? 3 : 0, now, a < 0 ? 0 : d * stag); }
    read.textContent = a < 0 ? "rest" : LIFTS[0] + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "icecreamshop",
  means: "An ice cream counter: the curved glass over the tubs under the pointer swings up, and the sections beside it lift less.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[157, 166], [191, 183], [266, 220], null],
  mount,
});
