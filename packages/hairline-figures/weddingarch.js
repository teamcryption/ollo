/**
 * Wedding arch: a round arch on two posts at the head of a grass aisle, with
 * five rows of chairs, two each side. The pointer picks a row by where it
 * stands along the aisle: guests sit down in every row from the arch to it,
 * staggered from it, the chosen row bright. At rest two rows are seated and
 * the arch is bright. The slider is the stagger.
 */
const {
  Cam, fit, proj, facing, rings, prism, put, solid, mk, poly, circ, ringAt, hull, unproj, seg,
  tween, tset, tval, tdone, register, pointer, disposer,
} = HL;

const NR = 5, RX0 = 34, RS = 18, AY = 40, YS = [6, 16, 56, 66], REST = 0, AX = 12, AR = 24;
const LX = RX0 + NR * RS + 6, LY = 80;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, -4], [LX, LY, -4], [LX, 0, -4], [0, LY, -4], [AX, AY, AR + 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, LX, LY, 8, 2); put(solid(g), prism(P, front, r, i, -4, 0)); }
  { const [r, i] = rings(AX + 4, AY - 7, LX - 4, AY + 7, 3, 1); put(solid(g), prism(P, front, r, i, 0, 0.6)); }

  // the arch: a flat band of half rings in the plane x = AX, with thickness, on two posts
  const arc = (rad, x) => Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (i / 18); return P(x, AY + rad * Math.cos(a), 30 + rad * Math.sin(a)); });
  const archG = mk("g", {}, g);
  for (const y of [AY - AR + 2, AY + AR - 2]) put(solid(archG), prism(P, front, disc(AX, y, 2.2), disc(AX, y, 1.2), 0, 30));
  const band = (x) => poly(arc(AR, x).concat(arc(AR - 4, x).reverse()));
  mk("path", { d: band(AX - 1.5) }, archG);
  const archFront = mk("path", { d: band(AX + 1.5), class: "sil" }, archG);

  const rows = [];
  for (let r = 0; r < NR; r++) {
    const x = RX0 + r * RS, chairs = [];
    for (const y of YS) {
      const legs = mk("path", { class: "nf lo", d: seg(P(x, y, 0), P(x, y, 7)) + seg(P(x, y + 7, 0), P(x, y + 7, 7)) }, g);
      const seat = solid(g), guest = solid(g), back = solid(g);
      { const [s, i] = rings(x, y, x + 8, y + 8, 1.2, 0.6); put(seat, prism(P, front, s, i, 7, 8.5)); }
      { const [s, i] = rings(x + 7, y, x + 9, y + 8, 0.8, 0.4); put(back, prism(P, front, s, i, 0, 15)); }
      chairs.push({ seat, back, guest, legs, x, y });
    }
    rows.push({ r, x, chairs, h: tween(r <= REST ? 1 : 0), last: NaN });
  }
  function drawRow(row, h) {
    if (h === row.last) return;
    row.last = h;
    for (const c of row.chairs) {
      if (h < 0.03) { c.guest.sil.setAttribute("d", ""); c.guest.cr.setAttribute("d", ""); continue; }
      const cx = c.x + 4, cy = c.y + 4, z0 = 8.5, body = 13 * h, pts = ringAt(P, disc(cx, cy, 3.4), z0);
      for (let i = 0; i <= 4; i++) { const t = (i / 4) * Math.PI / 2; pts.push(...ringAt(P, disc(cx, cy, 3.4 * Math.cos(t)), z0 + body + 3.4 * h * Math.sin(t))); }
      c.guest.sil.setAttribute("d", poly(hull(pts)));
      c.guest.cr.setAttribute("d", "");
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const row of rows) { drawRow(row, tval(row.h, now)); if (!tdone(row.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < RX0 - 6 || x > LX + 2 || y < -4 || y > LY + 4) return -1;
    return Math.max(0, Math.min(NR - 1, Math.floor((x - RX0 + 4) / RS)));
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    rows.forEach((row, k) => {
      tset(row.h, k <= to ? 1 : 0, now, Math.abs(k - to) * stag);
      for (const c of row.chairs) c.back.sil.classList.toggle("hi", k === a);
    });
    archFront.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : (a + 1) + (a ? " rows" : " row");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "weddingarch",
  means: "A wedding arch at the head of an aisle: guests sit down row by row, from the arch to the row under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[180, 180], [210, 213], [235, 240], null],
  mount,
});
