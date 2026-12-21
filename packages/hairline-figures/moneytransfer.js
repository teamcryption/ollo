/**
 * Money transfer: two small bank buildings on one shared base, each with
 * steps, pilasters, a door and a gable roof, joined by a bridge on two
 * piers over a channel. A stack of four coins waits on the deck; the
 * pointer's place along the bridge spreads them out across the deck toward
 * the other bank. At rest they sit stacked, the top one bright. The
 * slider is the spacing.
 *
 * The pattern: a continuous answer (spring) read on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 24, X2 = 76, X3 = X2 + BW, DY0 = 6, DY1 = 20, DZ = 18, N = 4, GAP = 9.5, REST = 0.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-4, -6, -3], [X3 + 4, 34, -3], [X3 + 4, -6, -3], [-4, 34, -3], [12, 13, 40], [88, 13, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-4, -6, X3 + 4, 34, -3, 0, 3, 1.4);
  mk("path", { d: poly(rrect(BW + 4, -4, X2 - 4, 32, 3, 3).map((q) => P(q.u, q.v, 0))), class: "nf lo" }, g);

  function bank(x0, h) {
    const x1 = x0 + BW, y0 = 0, y1 = 26;
    box(x0 - 2, y0 - 2, x1 + 2, y1 + 2, 0, 2, 1.2, 0.6);
    const b = box(x0, y0, x1, y1, 2, h, 1.2, 0.8);
    let d = poly(rrect(x0 + 9, 2, x1 - 9, 12, 1.5, 3).map((q) => P(q.u, y1, q.v)));
    for (const x of [x0 + 3, x0 + 6, x1 - 6, x1 - 3]) d += seg(P(x, y1, 3), P(x, y1, h - 2));
    for (const y of [5, 13, 21]) d += poly(rrect(y - 2, h - 12, y + 2, h - 5, 1, 2).map((q) => P(x1, q.u, q.v)));
    mk("path", { d, class: "nf lo" }, b.g);
    box(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, h, h + 2, 1, 0.5);
    const foot = rrect(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 1, 3), top = rrect(x0 + 1, 12, x1 - 1, 14, 1, 3), inner = rrect(x0 + 2, 12.6, x1 - 2, 13.4, 0.4, 3);
    const roof = solid(g);
    roof.sil.setAttribute("d", poly(hull(ringAt(P, foot, h + 2).concat(ringAt(P, top, h + 10)))));
    roof.cr.setAttribute("d", open(ringAt(P, inner, h + 10)));
    return b;
  }
  bank(0, 24);
  // the bridge: piers, deck, rails
  for (const x of [40, 60]) box(x - 2.5, DY0 + 1, x + 2.5, DY1 - 1, 0, DZ, 1.4, 0.6);
  box(BW, DY0, X2, DY1, DZ, DZ + 2.2, 1, 0.6);
  mk("path", { d: seg(P(BW, DY0 + 0.5, DZ + 5), P(X2, DY0 + 0.5, DZ + 5)), class: "nf lo" }, g);
  const coins = [];
  for (let i = 0; i < N; i++) { const el = solid(g); coins.push({ i, el, face: mk("path", { class: "nf lo" }, el.g) }); }
  const rail = mk("path", { d: seg(P(BW, DY1 - 0.5, DZ + 5), P(X2, DY1 - 0.5, DZ + 5)), class: "nf" }, g);
  for (const x of [32, 44, 56, 68]) rail.setAttribute("d", rail.getAttribute("d") + seg(P(x, DY1 - 0.5, DZ + 2.2), P(x, DY1 - 0.5, DZ + 5)));
  bank(X2, 28);
  coins[N - 1].el.sil.classList.add("hi");

  const ring = circ(4.4, 20), inner = circ(3.2, 20), dot = circ(1.1, 10);
  const sp = spring(REST);
  let last = NaN, act = false;
  const xAt = (i, s) => 31 + i * s * span, zAt = (i, s) => DZ + 2.2 + (1 - s) * i * 2.4;
  function draw(s) {
    if (s === last) return;
    last = s;
    let n = 0;
    coins.forEach((c) => {
      const x = xAt(c.i, s), y = (DY0 + DY1) / 2;
      if (c.i * s * span > 5) n++;
      const sh = (q) => ({ u: q.u + x, v: q.v + y, nu: q.nu, nv: q.nv });
      put(c.el, prism(P, front, ring.map(sh), inner.map(sh), zAt(c.i, s), zAt(c.i, s) + 2.4));
      c.face.setAttribute("d", poly(ringAt(P, dot.map(sh), zAt(c.i, s) + 2.4)));
    });
    read.textContent = act ? n + " coins" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    act = x > -4 && x < X3 + 4 && y > -8 && y < 36;
    sp.t = act ? clamp((x - BW) / (X2 - BW), 0, 1) : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { act = false; sp.t = REST; last = NaN; B.wake(); } }));
  draw(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "moneytransfer",
  means: "Two banks joined by a bridge: a stack of coins slides off one bank and spreads across the deck as the pointer moves along.",
  rules: [1, 3, 5, 8],
  range: [6, 10, 10],
  tour: [[150, 185], [200, 195], [239, 207], null],
  mount,
});
