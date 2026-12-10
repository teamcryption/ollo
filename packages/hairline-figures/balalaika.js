/**
 * Balalaika: the three-stringed lute lying on its back, a triangular body
 * with a sound hole and bridge, a long neck and a peg head. The pointer
 * strums across the strings: the string under it swells into a vibrating
 * envelope and is bright, its neighbours shiver less, staggered out from it.
 * At rest the middle string hums a little and is bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle), picked on the plane of
 * the strings, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BRIDGE = -38.5, NUT = 89, YB = [-7, 0, 7], YN = [-3.6, 0, 3.6], REST = [0.4, 1.4, 0], AMP = [3, 1.1, 0.3], HZ = [330, 330, 440], FAV = 1;
const TRI = [[-50, -40], [20, 0], [-50, 40]], BZ = 12;

/** A convex counter-clockwise polygon with its corners rounded to r, as a ring; inset shrinks it by that much. */
function roundPoly(pts, r, inset = 0, n = 8) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const [px, py] = pts[(i + N - 1) % N], [vx, vy] = pts[i], [nx, ny] = pts[(i + 1) % N];
    const l1 = Math.hypot(vx - px, vy - py), l2 = Math.hypot(nx - vx, ny - vy);
    const n1 = [(vy - py) / l1, -(vx - px) / l1], n2 = [(ny - vy) / l2, -(nx - vx) / l2];
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1], cx = vx - (r * (n1[0] + n2[0])) / k, cy = vy - (r * (n1[1] + n2[1])) / k;
    let a1 = Math.atan2(n1[1], n1[0]), a2 = Math.atan2(n2[1], n2[0]);
    if (a2 < a1) a2 += Math.PI * 2;
    for (let j = 0; j <= n; j++) {
      const a = a1 + ((a2 - a1) * j) / n;
      out.push({ u: cx + (r - inset) * Math.cos(a), v: cy + (r - inset) * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) });
    }
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-50, -40, 0], [-50, 40, 0], [20, 0, 0], [106, -8, 0], [106, 8, 0], [-50, -40, BZ], [106, -8, 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const body = roundPoly(TRI, 8), crease = roundPoly(TRI, 8, 2);
  mk("path", { d: poly(hull(ringAt(P, body, 0).concat(ringAt(P, body, BZ)))), class: "sil" }, g);
  mk("path", { d: open(ringAt(P, run(crease, front), BZ)), class: "nf lo" }, g);
  mk("path", { d: poly(circ(7, 40).map((q) => P(q.u - 24, q.v, BZ))), class: "nf lo" }, g);
  for (const [x0, y0, x1, y1, r, b, z0, z1] of [[11, -6, 90, 6, 2.5, 1, 3, 10], [88, -8, 106, 8, 3, 1.2, 3, 9], [-40, -9, -37, 9, 0.8, 0.4, BZ, 14]]) {
    const [o, i] = rings(x0, y0, x1, y1, r, b);
    put(solid(g), prism(P, front, o, i, z0, z1));
  }
  const strings = YB.map((yb, i) => ({ i, yb, yn: YN[i], el: mk("path", { class: "nf" }, g), a: tween(REST[i]), last: NaN }));

  function draw(s, A) {
    if (A === s.last) return;
    s.last = A;
    const tail = P(-47, s.yb * 0.6, BZ + 0.6), up = [], dn = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, x = BRIDGE + t * (NUT - BRIDGE), y = s.yb + t * (s.yn - s.yb), z = 14.2 + t * (10.8 - 14.2), w = A * Math.sin(Math.PI * t);
      up.push(P(x, y - w, z)); dn.push(P(x, y + w, z));
    }
    s.el.setAttribute("d", open([tail, up[0]]) + open(up) + (A > 0.05 ? open(dn) : ""));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of strings) { draw(s, tval(s.a, now)); if (!tdone(s.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    strings.forEach((s, i) => {
      tset(s.a, a < 0 ? REST[i] : AMP[Math.abs(i - a)], now, from < 0 ? 0 : Math.abs(i - from) * stag);
      s.el.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${HZ[a]} Hz`;
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 12.5);
    if (x < -48 || x > 92) return -1;
    const t = Math.max(0, Math.min(1, (x - BRIDGE) / (NUT - BRIDGE)));
    let best = -1, bd = 8;
    YB.forEach((yb, i) => { const d = Math.abs(yb + t * (YN[i] - yb) - y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "balalaika",
  means: "A balalaika on its back: the string under the pointer swells into a vibrating blur, its neighbours shiver less.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[172, 140], [212, 160], [252, 180], null],
  mount,
});
