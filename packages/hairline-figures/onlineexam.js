/**
 * Online exam: an open laptop whose screen is an exam page. A big round timer
 * stands proud of the screen on the left; beside it are twelve answer tiles,
 * each blank on one face and marked on the other. The pointer picks a tile:
 * every answer up to it flips over and comes forward, staggered from the
 * pointer, and the timer's hand sweeps round with the score. At rest five are
 * answered and the fifth is bright. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is read on the screen's own
 * plane, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 128, D = 64, BZ = 5, LH = 84, LEAN = rad(14), NC = 3, NR = 4, TW = 20, TH = 13.5, GX = 24, GY = 17.4, TX = 69, TY = 69, REST = 4, OUT = 6;
const DX = 28, DY = 42, DR = 19;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.98);
  // a point on the lid: u across, v up the lid, w out of the screen
  const lid = (u, v, w) => [u, -v * Math.sin(LEAN) + w * Math.cos(LEAN), BZ + v * Math.cos(LEAN) + w * Math.sin(LEAN)];
  fit(C, [[0, D, 0], [W, D, 0], [W, 0, 0], lid(0, LH, 0), lid(W, LH, 0), lid(0, LH, OUT)], 200, 166);
  const P = proj(C), front = facing(C), L = (u, v, w) => P(...lid(u, v, w));
  const g = mk("g", {}, svg);
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const onLid = (r, w) => r.map((q) => L(q.u, q.v, w));
  const top = (x0, y0, x1, y1, r) => poly(rrect(x0, y0, x1, y1, r, 3).map((q) => P(q.u, q.v, BZ)));

  // the lid, then the deck with its keys and trackpad
  const lr = rrect(0, 0, W, LH, 5, 6);
  ln(g, poly(hull(onLid(lr, -3).concat(onLid(lr, 0)))), "sil");
  ln(g, poly(onLid(rrect(4, 5, W - 4, LH - 4, 3, 5), 0)));
  const [dr, di] = rings(0, 0, W, D, 6, 1.8);
  put(solid(g), prism(P, front, dr, di, 0, BZ));
  let keys = "";
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
    if (r === 3 && c > 2 && c < 7) continue;
    keys += top(12 + c * 10.6, 7 + r * 8, 20.6 + c * 10.6, 13 + r * 8, 1.2);
  }
  ln(g, keys + top(43.8, 31, 84.2, 37, 1.2));
  ln(g, top(44, 42, 84, 59, 2.5), "nf");
  // the page's heading, over the tiles
  ln(g, seg(L(TX - 9, 76, 0), L(TX + 22, 76, 0)) + seg(L(TX + 50, 76, 0), L(TX + 57, 76, 0)));

  // the timer: a disc standing off the screen, its crown on top
  const ring = (r, w) => Array.from({ length: 56 }, (_, k) => L(DX + r * Math.cos(rad(k * 360 / 56)), DY + r * Math.sin(rad(k * 360 / 56)), w));
  const cr = rrect(DX - 3.5, DY + DR - 1, DX + 3.5, DY + DR + 6, 1.2, 3);
  ln(g, poly(hull(onLid(cr, 1).concat(onLid(cr, 4)))), "");
  ln(g, poly(hull(ring(DR, 0).concat(ring(DR, 5)))), "sil");
  ln(g, poly(ring(DR - 2.4, 5)));
  const hand = (deg, a, b) => seg(L(DX + a * Math.sin(rad(deg)), DY + a * Math.cos(rad(deg)), 5), L(DX + b * Math.sin(rad(deg)), DY + b * Math.cos(rad(deg)), 5));
  let ticks = "";
  for (let k = 0; k < 12; k++) ticks += hand(k * 30, k % 3 ? 13.4 : 11.6, 14.8);
  ln(g, ticks);
  const wedge = ln(g, "", "nf"), sweep = tween((REST + 1) * 30);
  let lastS = NaN;

  const tiles = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const i = r * NC + c, x = TX + c * GX, y = TY - r * GY - TH / 2 + 4;
    ln(g, poly(onLid(rrect(x - TW / 2, y - TH / 2, x + TW / 2, y + TH / 2, 2, 3), 0)));
    tiles.push({ i, x, y, t: tween(i <= REST ? 1 : 0), last: NaN });
  }
  for (const b of tiles) { b.sil = ln(g, "", "sil"); b.mark = ln(g, ""); }

  const face = rrect(-TW / 2, -TH / 2, TW / 2, TH / 2, 2, 4);
  const bub = (r) => Array.from({ length: 18 }, (_, k) => ({ u: -5 + r * Math.cos(rad(k * 20)), v: r * Math.sin(rad(k * 20)) }));
  function draw(b, t) {
    const a = t * Math.PI, c = Math.cos(a), s = Math.sin(a), w = 1.6 + t * OUT + s * 5;
    const at = (u, v, d) => L(b.x + u * c + d * s, b.y + v, w - u * s + d * c);
    b.sil.setAttribute("d", poly(hull(face.map((q) => at(q.u, q.v, -0.9)).concat(face.map((q) => at(q.u, q.v, 0.9))))));
    const back = t > 0.5, f = back ? -1 : 1, on = (u, v) => at(u * f, v, 0.9 * f);
    let d = poly(bub(2.8).map((q) => on(q.u, q.v)));
    if (back) d += poly(bub(1.5).map((q) => on(q.u, q.v))) + poly(bub(0.6).map((q) => on(q.u, q.v)));
    d += seg(on(0.5, 1.8), on(7, 1.8)) + seg(on(0.5, -1.8), on(4.5, -1.8));
    b.mark.setAttribute("d", d);
    b.mark.setAttribute("class", back ? "nf" : "nf lo");
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(sweep, now);
    for (const b of tiles) {
      const t = tval(b.t, now);
      if (t !== b.last) { b.last = t; draw(b, t); }
      if (!tdone(b.t, now)) moving = true;
    }
    const s = tval(sweep, now);
    if (s !== lastS) {
      lastS = s;
      const arc = [];
      for (let k = 0; k <= 40; k++) { const q = rad(s * k / 40); arc.push(L(DX + 9 * Math.sin(q), DY + 9 * Math.cos(q), 5)); }
      wedge.setAttribute("d", open([L(DX, DY, 5), ...arc]) + hand(s, 0, 12.5));
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = tiles.map((b) => L(b.x, b.y, 3));
  function hit([sx, sy]) {
    let best = -1, bd = 62;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0), n = a < 0 ? REST : a;
    act = a;
    for (const b of tiles) {
      tset(b.t, b.i <= n ? 1 : 0, now, Math.abs(b.i - from) * stag);
      b.sil.classList.toggle("hi", b.i === n);
    }
    tset(sweep, (n + 1) * 30, now, 0);
    read.textContent = a < 0 ? "rest" : `${a + 1}/12`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "onlineexam",
  means: "An online exam on a laptop: the answers up to the pointer flip over and come forward, and the big timer sweeps round with the score.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 80],
  tour: [[257, 99], [280, 160], [305, 224], null],
  mount,
});
