/**
 * Homework: a desk with a drawer pedestal, an anglepoise lamp leaning over an
 * open book. The pointer runs along the book: pages turn from right to left,
 * one after another out from the pointer, and the last turned page is bright.
 * At rest two pages lie turned and one stands mid-turn, bright.
 *
 * The pattern: a discrete choice (how many pages) on 700ms tweens with a
 * stagger; the hit is on the desk top plane, which never moves. Pages are
 * re-ordered back to front as they cross.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 124, DY = 64, DZ = 40, BX = 70, BY0 = 18, BY1 = 56, PW = 30, N = 7, ZB = DZ + 1.6;
const right = (i) => 2 + (N - 1 - i) * 1.4, left = (i) => 178 - i * 1.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [DX, DY, 0], [DX, 0, 0], [0, DY, 0], [14, 12, DZ + 54], [46, 30, DZ + 50], [BX, BY0, ZB + PW]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the desk: a side panel, a modesty panel, a drawer pedestal, the top
  block(3, 4, 9, 60, 1.5, 0.6, 0, DZ - 4);
  block(9, 4, 86, 8, 1, 0.4, 12, DZ - 4);
  const ped = block(86, 4, 120, 60, 2, 0.8, 0, DZ - 4);
  mk("path", { class: "nf lo", d: seg(P(88, 60, 12), P(118, 60, 12)) + seg(P(88, 60, 24), P(118, 60, 24)) + seg(P(98, 60, 6), P(106, 60, 6)) + seg(P(98, 60, 18), P(106, 60, 18)) + seg(P(98, 60, 30), P(106, 60, 30)) }, ped.g);
  block(0, 0, DX, DY, 3, 1.2, DZ - 4, DZ);

  // the lamp: a round foot, a post, an arm and a shade over the book
  put(solid(g), prism(P, front, at(circ(7, 24), 14, 12), at(circ(5.8, 24), 14, 12), DZ, DZ + 2.5));
  block(12.8, 10.8, 15.2, 13.2, 1, 0.4, DZ + 2.5, DZ + 50);
  mk("path", { class: "nf", d: seg(P(14, 12, DZ + 50), P(40, 26, DZ + 54)) + seg(P(14, 12, DZ + 48), P(40, 26, DZ + 52)) }, g);
  const foot = at(circ(9, 24), 44, 30), top = at(circ(3.5, 24), 41, 27), inner = at(circ(2.5, 24), 41, 27);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, DZ + 40).concat(ringAt(P, top, DZ + 52)))), crease: open(ringAt(P, run(inner, front), DZ + 52)) });

  // the book: two covers, then the pages in their own group
  block(BX - PW - 1.5, BY0 - 1.5, BX, BY1 + 1.5, 1.2, 0.5, DZ, ZB);
  block(BX, BY0 - 1.5, BX + PW + 1.5, BY1 + 1.5, 1.2, 0.5, DZ, ZB);
  const pg = mk("g", {}, svg);
  const REST = 2;
  const pages = Array.from({ length: N }, (_, i) => {
    const th = i < REST ? left(i) : i === REST ? 80 : right(i);
    return { i, tw: tween(th), el: mk("path", {}, pg), drawn: NaN };
  });
  let order = "";
  function draw(now) {
    let moving = false;
    for (const p of pages) {
      const th = tval(p.tw, now);
      if (!tdone(p.tw, now)) moving = true;
      p.th = th;
      if (th === p.drawn) continue;
      p.drawn = th;
      const a = (th * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const pt = (u, y) => P(BX + u * c, y, ZB + u * s);
      const pts = [pt(0, BY0), pt(PW, BY0), pt(PW, BY1), pt(0, BY1)];
      p.el.setAttribute("d", poly(fillet(pts, [0.3, 1, 1, 0.3], 3)));
    }
    const sorted = pages.slice().sort((a, b) => -Math.abs(a.th - 30) + Math.abs(b.th - 30));
    const key = sorted.map((p) => p.i).join();
    if (key !== order) { order = key; for (const p of sorted) pg.append(p.el); }
    return moving;
  }
  const B = register(stage, (dt, now) => draw(now));
  bag.add(B.unregister);

  let n = -1;
  function retarget(next) {
    const now = performance.now();
    n = next;
    const a = n < 0 ? REST : Math.max(n - 1, 0);
    pages.forEach((p) => {
      const th = n < 0 ? (p.i < REST ? left(p.i) : p.i === REST ? 80 : right(p.i)) : p.i === a ? (n === 0 ? 55 : 115) : p.i < n ? left(p.i) : right(p.i);
      tset(p.tw, th, now, Math.abs(p.i - a) * step);
      p.el.classList.toggle("hi", p.i === a);
    });
    read.textContent = n < 0 ? "rest" : n + " pages";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DZ);
      const inside = x > -6 && x < DX + 6 && y > -6 && y < DY + 10;
      const next = inside ? Math.round(clamp((BX + PW - x) / (2 * PW), 0, 1) * N) : -1;
      if (next !== n) retarget(next);
    },
    leave: () => retarget(-1),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(-1);
  return { set: (v) => { step = v; }, destroy: bag.dispose };
}

hairline({
  name: "homework",
  means: "A desk with a lamp over an open book: pages turn right to left as the pointer runs along it, the last turned bright.",
  rules: [1, 2, 5, 6],
  range: [20, 40, 60],
  tour: [[225, 182], [188, 165], [152, 150], null],
  mount,
});
