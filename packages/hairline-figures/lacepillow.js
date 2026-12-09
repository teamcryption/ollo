/**
 * Lace pillow: a round domed cushion with a row of pins near its front edge
 * and a strip of worked lace below them, and six bobbins hanging over the
 * edge on their threads, in three pairs. The pointer picks a bobbin by
 * where it lies: its pair swings and crosses, one bobbin lifting over the
 * other, and the pairs beside it swing a little, staggered from it. At rest
 * the middle pair is crossed, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, proj, rad, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const N = 6, R0 = 46, HD = 15, PIN = 26, H0 = 38, T0 = 64, FAV = 2;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const ANG = Array.from({ length: N }, (_, k) => rad(45 + (k - 2.5) * 9));
const domeZ = (r) => 2 + HD * Math.sqrt(Math.max(0, 1 - (r / R0) ** 2));
const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  const ext = [[-R0, -R0, 0], [R0, -R0, 0], [-R0, R0, 0], [0, 0, HD + 3]];
  for (const a of ANG) ext.push(at(T0 + 3, a, 0));
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); pts.push(...ringAt(P, disc(0, 0, R0 * Math.cos(t), 64), 2 + HD * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(0, 0, R0 - 1.5, 64), front), 3)) }, g);
  // the worked lace: a zigzag strip between the pins and the edge
  const lace = [];
  for (let i = 0; i <= 20; i++) { const a = ANG[0] - rad(4) + (i / 20) * (ANG[N - 1] - ANG[0] + rad(8)), r = i % 2 ? 31 : 35; lace.push(P(...at(r, a, domeZ(r) + 0.3))); }
  mk("path", { class: "nf lo", d: open(lace) }, g);
  const pins = ANG.map((a) => P(...at(PIN, a, domeZ(PIN))));
  const threads = mk("path", { class: "nf lo" }, g);
  for (const p of pins) { const d = mk("circle", { class: "dot off", r: 1.3 }, g); d.setAttribute("cx", p[0]); d.setAttribute("cy", p[1]); }

  const bob = ANG.map((a, k) => ({ k, a }));
  for (let j = 0; j < N / 2; j++) for (const k of [2 * j + 1, 2 * j]) {
    const b = bob[k], grp = mk("g", {}, g);
    b.shank = mk("path", { class: "sil" }, grp); b.head = mk("path", { class: "sil" }, grp);
  }
  const cross = [0.15, 1, 0].map((c) => tween(c));
  const caps = (a, b, r) => {
    const q = [];
    for (const e of [a, b]) for (const [f, dz] of [[0.6, -0.8], [1, 0], [0.6, 0.8]]) q.push(...ringAt(P, disc(e[0], e[1], r * f), e[2] + dz * r));
    return poly(hull(q));
  };
  let last = [];
  function draw(now) {
    const cs = cross.map((t) => tval(t, now));
    if (cs.every((c, j) => c === last[j])) return;
    last = cs;
    const heads = [];
    for (const b of bob) {
      const j = b.k >> 1, c = cs[j], over = b.k % 2 === 0, other = ANG[over ? b.k + 1 : b.k - 1];
      const a = b.a + (other - b.a) * c, lift = over ? 5 * Math.sin(Math.PI * Math.min(1, c)) : 0;
      const p = (r, z) => at(r, a, z + lift * (1 - (r - H0) / (T0 - H0) * 0.6));
      b.shank.setAttribute("d", caps(p(H0 + 7, 10.5), p(T0, 2.6), 2.6));
      b.head.setAttribute("d", caps(p(H0, 12.5), p(H0 + 4.5, 11.5), 1.9));
      heads.push(seg(pins[b.k], P(...p(H0, 12.5))));
    }
    threads.setAttribute("d", heads.join(""));
  }
  const B = register(stage, (_dt, now) => { draw(now); return cross.some((t) => !tdone(t, now)); });
  bag.add(B.unregister);

  const mids = ANG.map((a) => P(...at((H0 + T0) / 2, a, 7)));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), ja = a >> 1, from = a >= 0 ? ja : act >> 1;
    act = a;
    cross.forEach((t, j) => {
      const dd = Math.abs(j - ja), c = a < 0 ? [0.15, 1, 0][j] : dd === 0 ? 1 : dd === 1 ? 0.22 : 0;
      tset(t, c, now, from < 0 ? 0 : Math.abs(j - from) * stag);
    });
    const on = a < 0 ? FAV : a;
    for (const b of bob) { b.shank.classList.toggle("hi", b.k === on); b.head.classList.toggle("hi", b.k === on); }
    read.textContent = a < 0 ? "rest" : "cross " + (ja + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "lacepillow",
  means: "A lace pillow: the pair of bobbins under the pointer swings and crosses over, and the pairs beside it sway.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[249, 203], [190, 207], [151, 203], null],
  mount,
});
