/**
 * Price tag scan: a store shelf unit (back panel, uprights, shelf and top
 * board) with five goods on the shelf, a cereal box, a jar, a bottle, a milk
 * carton and a stack of cans, each with a price tag hanging from the shelf
 * edge. In front, a scanner on a stand turns its head to the tag of the item
 * under the pointer, its beam fanning onto it, and that tag tips out with its
 * neighbours following a little. At rest it reads the jar's tag, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by screen x (bookshelf).
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, XS = [17, 44, 70, 96, 123], SZ = 31, TY = 34, FAV = 1, SXc = 70, SYc = 66, HZ = 34;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rot = (ring, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
const aim = (k) => Math.atan2(TY - SYc, XS[k] - SXc);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-4, -4, 0], [144, 76, 0], [144, -4, 0], [-4, 76, 0], [0, 0, 72], [140, 0, 72]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par); const [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const cyl = (par, x, y, r, z0, z1) => { const s = solid(par); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - 1), z0, z1)); return s; };

  box(g, -4, -4, 144, 76, -3, 0, 4, 1.6);
  box(g, 0, -3, 140, 0, 0, 72, 1, 0.4);
  box(g, 0, 0, 3, 36, 0, 72, 1, 0.5);
  box(g, 3, 0, 137, 36, 3, 6, 1, 0.5);
  box(g, 3, 0, 137, 36, SZ - 3, SZ, 1, 0.5);

  // the goods
  box(g, XS[0] - 9, 10, XS[0] + 9, 20, SZ, 60, 1.2, 0.6);
  cyl(g, XS[1], 18, 8, SZ, 47); cyl(g, XS[1], 18, 8.6, 47, 51);
  cyl(g, XS[2], 18, 5.5, SZ, 54); cyl(g, XS[2], 18, 2.4, 54, 63);
  box(g, XS[3] - 7, 11, XS[3] + 7, 25, SZ, 51, 1, 0.5);
  { const s = solid(g), f = rrect(XS[3] - 7, 11, XS[3] + 7, 25, 1, 4), top = rrect(XS[3] - 7, 17.6, XS[3] + 7, 18.4, 0.4, 4);
    s.sil.setAttribute("d", poly(hull(ringAt(P, f, 51).concat(ringAt(P, top, 58)))));
    s.cr.setAttribute("d", seg(P(XS[3] + 7, 11, 51), P(XS[3] + 7, 18, 58)) + seg(P(XS[3] + 7, 18, 58), P(XS[3] + 7, 25, 51))); }
  cyl(g, XS[4] - 4, 14, 6, SZ, 43); cyl(g, XS[4] + 5, 20, 6, SZ, 43); cyl(g, XS[4], 17, 6, 43, 55);

  // tags hang from the shelf edge; the top board and the right upright close the unit
  const tags = XS.map((x, k) => ({ k, x, el: solid(mk("g", {}, g)), y: tween(k === FAV ? 3 : 0), last: NaN }));
  box(g, 3, 0, 137, 36, 69, 72, 1, 0.5);
  box(g, 137, 0, 140, 36, 0, 72, 1, 0.5);

  // the scanner on its stand, and its beam
  const beam = mk("path", { class: "nf dash" }, g);
  box(g, SXc - 9, SYc - 9, SXc + 9, SYc + 9, 0, 2, 6, 2);
  cyl(g, SXc, SYc, 2.2, 2, HZ - 1);
  const head = solid(g), nose = solid(g), yaw = tween(aim(FAV));
  let lastA = NaN;

  function drawTag(t, y) {
    if (y === t.last) return;
    t.last = y;
    const [R, I] = rings(t.x - 6.5, TY + 0.5 + y, t.x + 6.5, TY + 1.6 + y, 0.5, 0.3);
    put(t.el, prism(P, front, R, I, SZ - 12 - y * 0.5, SZ - 3));
  }
  function drawHead(a) {
    if (a === lastA) return;
    lastA = a;
    put(head, prism(P, front, rot(rrect(-6, -4, 8, 4, 2.5, 4), SXc, SYc, a), rot(rrect(-5, -3, 7, 3, 1.8, 4), SXc, SYc, a), HZ - 2, HZ + 5));
    put(nose, prism(P, front, rot(rrect(7, -5, 11, 5, 1.5, 4), SXc, SYc, a), rot(rrect(7.6, -4.4, 10.4, 4.4, 1, 4), SXc, SYc, a), HZ - 3, HZ + 6));
    const nx = SXc + 11 * Math.cos(a), ny = SYc + 11 * Math.sin(a);
    const tx = SXc + ((TY - SYc) / Math.sin(a || -1e-3)) * Math.cos(a);
    const o = P(nx, ny, HZ + 1.5);
    beam.setAttribute("d", seg(o, P(tx - 6, TY + 1.5, SZ - 11)) + seg(o, P(tx + 6, TY + 1.5, SZ - 3)) + seg(o, P(tx - 6, TY + 1.5, SZ - 3)) + seg(o, P(tx + 6, TY + 1.5, SZ - 11)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of tags) { drawTag(t, tval(t.y, now)); if (!tdone(t.y, now)) moving = true; }
    drawHead(tval(yaw, now));
    return moving || !tdone(yaw, now);
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, 18, 45));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tags.forEach((t, k) => {
      const d = Math.abs(k - a), y = a < 0 ? (k === FAV ? 3 : 0) : d === 0 ? 12 : d === 1 ? 4 : 0;
      tset(t.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    tset(yaw, aim(a < 0 ? FAV : a), now, 0);
    read.textContent = a < 0 ? "rest" : "item " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pricetagscan",
  means: "A shelf of goods with price tags: a scanner on a stand turns its beam to the tag under the pointer, which tips out.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 125], [210, 140], [254, 155], null],
  mount,
});
