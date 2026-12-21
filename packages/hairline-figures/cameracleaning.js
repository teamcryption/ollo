/**
 * Camera cleaning: a camera body with its lens off, standing on a cleaning
 * mat, the open mount and the sensor inside it facing a rocket blower whose
 * bulb sits on the mat and whose nozzle points into the mount. The pointer
 * picks how hard to squeeze by where it is across the mat: the bulb pinches
 * in and that many puffs of air fly from the nozzle into the mount, one after
 * another. At rest one puff is on its way, the mount bright. The slider is
 * the stagger.
 *
 * The pattern: one of a few levels (riffle's pick, on the ground plane, which
 * never moves); the puffs are staggered from the nozzle.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.35, MX = 30, MZ = 24, YF = 26, N = 4, TIP = [MX, 40, MZ], FR = [0.5, 0.25, 0.7, 0.92];

function tube(pts, r) {
  const n = pts.length, L = [], R = [], nr = [], dr = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dr.push(d); nr.push([-d[1], d[0]]);
    L.push([pts[i][0] + nr[i][0] * r, pts[i][1] + nr[i][1] * r]); R.push([pts[i][0] - nr[i][0] * r, pts[i][1] - nr[i][1] * r]);
  }
  const cap = (p, nn, d) => { const o = []; for (let k = 1; k < 8; k++) { const t = (k / 8) * Math.PI; o.push([p[0] + r * (Math.cos(t) * nn[0] + Math.sin(t) * d[0]), p[1] + r * (Math.cos(t) * nn[1] + Math.sin(t) * d[1])]); } return o; };
  const e = n - 1;
  return poly(L.concat(cap(pts[e], nr[e], dr[e]), R.reverse(), cap(pts[0], [-nr[0][0], -nr[0][1]], [-dr[0][0], -dr[0][1]])));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-14, -6, 0], [80, 76, 0], [80, -6, 0], [-14, 76, 0], [22, 4, 56], [64, 0, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const circle = (cx, y, cz, r) => { const o = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; o.push(P(cx + r * Math.cos(a), y, cz + r * Math.sin(a))); } return o; };

  box(-14, -6, 80, 76, 0, 3, 6, 1.6);
  box(0, 0, 60, YF, 3, 44, 5, 1.6);
  { const foot = rrect(20, 3, 42, 22, 3, 4), top = rrect(25, 6, 37, 19, 2.5, 4), inn = rrect(26, 7, 36, 18, 1.5, 4), hump = solid(g);
    put(hump, { sil: poly(hull(ringAt(P, foot, 43).concat(ringAt(P, top, 54)))), crease: open(ringAt(P, inn, 54)) }); }
  box(48, -1, 64, YF + 7, 3, 44, 6, 1.6);
  const dial = mk("path", { class: "nf lo" }, g);
  dial.setAttribute("d", poly(ringAt(P, rrect(8, 6, 18, 16, 5, 6), 44)) + seg(P(52, YF + 7, 20), P(52, YF + 7, 36)));
  const collar = mk("path", { class: "sil" }, g);
  collar.setAttribute("d", poly(hull(circle(MX, YF, MZ, 12).concat(circle(MX, YF + 3, MZ, 12)))));
  const inner = mk("path", { class: "nf lo" }, g);
  inner.setAttribute("d", poly(circle(MX, YF + 3, MZ, 9.5)) + poly([P(MX - 6, YF + 0.5, MZ - 4), P(MX + 6, YF + 0.5, MZ - 4), P(MX + 6, YF + 0.5, MZ + 4), P(MX - 6, YF + 0.5, MZ + 4)]));

  const puffs = [];
  for (let i = 0; i < N; i++) puffs.push({ el: mk("circle", { class: "dot", r: 0 }, g), p: tween(i === 0 ? FR[0] : 0), last: NaN });
  const bulb = solid(g), nozzle = mk("path", { class: "sil" }, g);
  const sq = tween(0.06);
  let sqLast = NaN;
  function drawBulb(s) {
    if (s === sqLast) return;
    sqLast = s;
    const w = 1 - s, by = 62;
    const ring = (r, z) => ringAt(P, rrect(MX - r * w, by - r * w, MX + r * w, by + r * w, r * w, 8), z);
    put(bulb, { sil: poly(hull(ring(7, 3).concat(ring(11, 9), ring(11, 14), ring(5, 21)))), crease: open(ringAt(P, rrect(MX - 3.5, by - 3.5, MX + 3.5, by + 3.5, 3.5, 8), 20).slice(0, 18)) });
    nozzle.setAttribute("d", tube([P(MX, by, 20), P(MX, by - 4, MZ + 1), P(MX, by - 12, MZ), P(...TIP)], 1.5 * S));
  }
  function drawPuff(q, p) {
    if (p === q.last) return;
    q.last = p;
    const y = TIP[1] - p * (TIP[1] - YF - 1), [sx, sy] = P(MX + (q === puffs[1] ? -2 : q === puffs[2] ? 2 : 0), y, MZ + (q === puffs[3] ? -1.5 : 0.5));
    q.el.setAttribute("cx", sx.toFixed(2)); q.el.setAttribute("cy", sy.toFixed(2)); q.el.setAttribute("r", p > 0.02 ? (1.8 + p * 2.6).toFixed(2) : 0);
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(sq, now);
    drawBulb(tval(sq, now));
    for (const q of puffs) { drawPuff(q, tval(q.p, now)); if (!tdone(q.p, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -14 || x > 80 || y < -6 || y > 76) return -1;
    return clamp(Math.floor(((x + 14) / 94) * N) + 1, 1, N);
  }
  let act = -2;
  function setActive(n) {
    if (n === act) return;
    act = n;
    const now = performance.now();
    puffs.forEach((q, i) => tset(q.p, n < 0 ? (i === 0 ? FR[0] : 0) : i < n ? FR[i] + (1 - FR[i]) * 0.0 : 0, now, i * stag));
    tset(sq, n < 0 ? 0.06 : 0.06 + n * 0.06, now, 0);
    collar.classList.toggle("hi", n < 0);
    bulb.sil.classList.toggle("hi", n > 0);
    read.textContent = n < 0 ? "rest" : n + (n === 1 ? " puff" : " puffs");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cameracleaning",
  means: "A lensless camera and a rocket blower: across the mat the bulb pinches harder and more puffs fly into the open mount.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[104, 191], [187, 232], [220, 249], null],
  mount,
});
