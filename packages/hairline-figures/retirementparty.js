/**
 * Retirement send-off: an office desk on a drawer pedestal and two legs,
 * a two-tier cake with candles on a plate, and a big greeting card standing
 * folded beside it. The nearer the pointer comes to the card, the wider it
 * swings open on its spine, falling off with distance. At rest it stands a
 * little open, bright. The slider is how wide it may open.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 37, SX = 76, SY = 12, W = 30, H = 40, BACK = -12, REST = 18;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PANEL = fillet([[0, 0], [W, 0], [W, H], [0, H]], [0.5, 2, 2, 0.5], 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, 0, 0], [112, 52, 0], [112, 0, 0], [0, 52, 0], [SX, SY, TZ + H], [SX + W, SY, TZ + H], [SX, SY + W, TZ + H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  const ped = box(3, 4, 32, 48, 0, TZ - 3, 2, 1);
  mk("path", { class: "nf lo", d: [12, 23].map((z) => seg(P(4, 48, z), P(31, 48, z))).join("") + [6, 17, 28].map((z) => seg(P(15, 48, z), P(20, 48, z))).join("") }, ped.g);
  box(104, 5, 108, 9, 0, TZ - 3, 1, 0.5);
  box(104, 43, 108, 47, 0, TZ - 3, 1, 0.5);
  box(0, 0, 112, 52, TZ - 3, TZ, 3, 1.4);

  // the card's panels, painted far to near
  const pg = mk("g", {}, g), pa = mk("path", {}, pg), pb = mk("path", { class: "sil hi" }, pg), inner = mk("path", { class: "nf lo" }, pg);
  // the cake on its plate, nearer than the card
  const CX = 40, CY = 30;
  put(solid(g), prism(P, front, disc(CX, CY, 17, 40), disc(CX, CY, 15, 40), TZ, TZ + 1.4));
  put(solid(g), prism(P, front, disc(CX, CY, 13, 36), disc(CX, CY, 11.5, 36), TZ + 1.4, TZ + 12));
  put(solid(g), prism(P, front, disc(CX, CY, 8.5, 28), disc(CX, CY, 7, 28), TZ + 12, TZ + 19));
  for (const [dx, dy] of [[-4, -2], [3, -4], [0, 3], [4, 2]]) {
    mk("path", { class: "nf", d: seg(P(CX + dx, CY + dy, TZ + 19), P(CX + dx, CY + dy, TZ + 25)) + poly([P(CX + dx, CY + dy, TZ + 26), P(CX + dx + 0.9, CY + dy, TZ + 27.5), P(CX + dx, CY + dy, TZ + 29.5), P(CX + dx - 0.9, CY + dy, TZ + 27.5)]) }, g);
  }

  const at = (a, w, z) => { const r = (a * Math.PI) / 180; return [SX + w * Math.cos(r), SY + w * Math.sin(r), TZ + z]; };
  const panel = (a) => poly(PANEL.map(([w, z]) => P(...at(a, w, z))));
  const sp = spring(REST);
  let last = NaN;
  function draw(open) {
    if (open === last) return;
    last = open;
    const fa = BACK + open, mid = (a) => { const q = at(a, W / 2, 0); return q[0] + q[1]; };
    const farFirst = mid(BACK) <= mid(fa);
    pa.setAttribute("d", panel(farFirst ? BACK : fa));
    pb.setAttribute("d", panel(farFirst ? fa : BACK));
    const ia = farFirst ? BACK : fa;
    inner.setAttribute("d", [10, 15, 20].map((z) => seg(P(...at(ia, 6, z + 4)), P(...at(ia, W - 6, z + 4)))).join("") + poly([[11, 8], [14, 11], [17, 8], [14, 5]].map(([w, z]) => P(...at(ia, w, z + 20)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let act;
  function set(t) {
    const key = t === null ? null : Math.round(t * 20);
    if (key === act) return;
    act = key;
    sp.t = t === null ? REST : REST + (maxA - REST) * t;
    read.textContent = t === null ? "rest" : Math.round(10 + 30 * t) + " yrs";
    B.wake();
  }
  set(null);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -6 || x > 118 || y < -6 || y > 58) return set(null);
    const d = Math.hypot(x - SX - 10, y - SY - 10);
    set(d < 20 ? 1 : d < 45 ? 1 - ((d - 20) / 25) * 0.69 : 0.31 - clamp((d - 45) / 60, 0, 1) * 0.22);
  }
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; act = undefined; }, destroy: bag.dispose };
}

hairline({
  name: "retirementparty",
  means: "A desk set for a send-off, cake and a big card: the card swings open on its spine as the pointer nears it, less from farther off.",
  rules: [1, 3, 5, 8],
  range: [100, 160, 170],
  tour: [[255, 118], [200, 140], [150, 150], null],
  mount,
});
