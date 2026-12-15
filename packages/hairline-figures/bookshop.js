/**
 * Bookshop: two walls of bookshelves meeting in a corner, three rows on each,
 * with a glazed street door at the end of one; a round table of stacked books
 * and a wing armchair stand on the floor. The pointer ranges over the
 * shelves: the book under it slides out from the wall, and the books round it
 * ease out less, staggered by distance. At rest one book is half pulled,
 * bright. The slider is the stagger.
 *
 * The pattern: a field under the pointer (terrain) on two face planes; each
 * book is tested at its resting spine on screen, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 118, LY = 112, WH = 78, T = 4, DEEP = 13, ROWS = [5, 28, 51], OUT = 17;
const WIDE = [4.6, 3.8, 5.8, 4.4, 5.2, 3.8, 6.2, 4.4], TALL = [15, 12.5, 16, 14, 11.5, 16.5, 13, 15.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, WH], [LX, 0, WH], [0, LY, WH], [LX, LY, -5], [LX, 0, -5], [0, LY, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.8, par = g) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const round = (cx, cy, r0, r1, z0, z1) => {
    const s = solid(g), at = (R) => circ(R, 40).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    put(s, { sil: poly(hull(ringAt(P, at(r0), z0).concat(ringAt(P, at(r1), z1)))), crease: r1 > 6 ? open(ringAt(P, run(at(r1 - 1), front), z1)) : "" });
  };

  // the floor and the two walls
  box(0, 0, LX, LY, -5, 0, 3, 1.4);
  box(0, 0, T, LY, 0, WH);
  box(0, 0, LX, T, 0, WH);
  // the street door at the end of the left wall, two panes of glass and a handle
  const DY0 = 82, DY1 = 106, onL = (y, z) => P(T, y, z);
  mk("path", { class: "sil", d: poly([onL(DY0, 0), onL(DY0, 62), onL(DY1, 62), onL(DY1, 0)]) }, g);
  const pane = (z0, z1) => poly(fillet([onL(DY0 + 4, z0), onL(DY0 + 4, z1), onL(DY1 - 4, z1), onL(DY1 - 4, z0)], [2, 2, 2, 2], 3));
  mk("path", { class: "nf lo", d: pane(30, 57) + pane(6, 25) }, g);

  // the shelves: wall 0 runs along x, wall 1 along y; each book slides out along its wall's normal
  const books = [], wallG = [mk("g", {}, g), mk("g", {}, g)];
  for (let w = 0; w < 2; w++) {
    const from = T + (w ? 15 : 14), to = w ? 76 : LX - 5, par = wallG[w];
    const slab = (a0, a1, z0, z1, d = DEEP) => (w ? box(T, a0, T + d, a1, z0, z1, 1, 0.6, par) : box(a0, T, a1, T + d, z0, z1, 1, 0.6, par));
    ROWS.forEach((z, r) => {
      slab(from - 3, to + 3, z - 2.6, z);
      const row = mk("g", {}, par);
      let a = from;
      for (let i = r * 3 + w * 2; ; i++) {
        const bw = WIDE[i % 8];
        if (a + bw > to) break;
        const gap = (i + r * 2 + w) % 7 === 4;
        if (!gap) {
          const el = solid(row), h = TALL[(i * 3 + r) % 8], mid = w ? P(T + DEEP - 2, a + bw / 2, z + h / 2) : P(a + bw / 2, T + DEEP - 2, z + h / 2);
          books.push({ id: books.length, w, row, a, bw, z, h, el, band: mk("path", { class: "nf lo" }, el.g), mid, out: tween(0), last: NaN });
        }
        a += bw + (gap ? -1 : 0.7);
      }
    });
    slab(from - 3, to + 3, 72, 74.5);
  }
  const FAV = books.findIndex((b) => b.w === 0 && b.z === ROWS[1] && b.a > 50);

  // the table: a round top on a pedestal, with stacks of books and one lying open
  round(58, 62, 9, 8, 0, 2); round(58, 62, 2.6, 2.6, 2, 15); round(58, 62, 20, 20, 15, 18);
  for (const [x, y, n] of [[49, 57, 4], [63, 50, 2], [61, 69, 3]])
    for (let i = 0; i < n; i++) { const o = (i % 2) * 1.6 - 0.8; box(x - 6 + o, y - 4.5 - o, x + 6 + o, y + 4.5 - o, 18 + i * 3.2, 21 + i * 3.2, 0.8, 0.5); }

  // the armchair, its back to the shelves, facing the reader: back, far arm, seat and cushion, near arm
  box(82, 52, 112, 61, 2, 36, 4, 1.6);
  box(80, 55, 88, 82, 2, 21, 3.6, 1.4);
  box(86, 58, 108, 81, 2, 11, 2, 1);
  box(88, 60, 106, 82, 11, 15, 2, 1);
  box(106, 55, 114, 82, 2, 21, 3.6, 1.4);

  function draw(b, o) {
    if (o === b.last) return;
    b.last = o;
    const d0 = T + o, d1 = T + DEEP - 2 + o, q = (u, z) => (b.w ? P(d1, u, z) : P(u, d1, z));
    const [r, i] = b.w ? rings(d0, b.a, d1, b.a + b.bw, 0.8, 0.5) : rings(b.a, d0, b.a + b.bw, d1, 0.8, 0.5);
    put(b.el, prism(P, front, r, i, b.z, b.z + b.h));
    b.band.setAttribute("d", seg(q(b.a + 0.7, b.z + b.h - 3.4), q(b.a + b.bw - 0.7, b.z + b.h - 3.4)) + seg(q(b.a + 0.7, b.z + 3), q(b.a + b.bw - 0.7, b.z + 3)));
  }
  // within a row, a book farther out from the wall goes after its neighbours
  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of books) { draw(b, tval(b.out, now)); if (!tdone(b.out, now)) moving = true; }
    const order = books.slice().sort((a, b) => a.a + a.last * 1.5 - b.a - b.last * 1.5), key = order.map((b) => b.id).join();
    if (key !== painted) { painted = key; for (const b of order) b.row.appendChild(b.el.g); }
    return moving;
  });
  bag.add(B.unregister);

  function hit(p) {
    let best = -1, bd = 22;
    for (const b of books) { const d = Math.hypot(p[0] - b.mid[0], p[1] - b.mid[1]); if (d < bd) { bd = d; best = b.id; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), c = books[a];
    act = a;
    let n = 0;
    for (const b of books) {
      const d = c ? Math.hypot(b.mid[0] - c.mid[0], b.mid[1] - c.mid[1]) / 15 : 0;
      const out = !c ? (b.id === FAV ? 10 : (b.id * 5) % 11 === 3 ? 3 : 0) : b === c ? OUT : b.w !== c.w ? 0 : Math.max(0, 13 - d * 1.9);
      if (c && out > 4) n++;
      tset(b.out, out, now, c ? d * stag : 0);
      b.el.sil.classList.toggle("hi", b.id === (c ? a : FAV));
    }
    read.textContent = c ? n + " books" : "rest";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bookshop",
  means: "A corner bookshop: the book under the pointer slides out of its shelf, and those around it ease out less, in turn.",
  rules: [1, 2, 3, 5],
  range: [0, 40, 80],
  tour: [[257, 142], [138, 106], [316, 213], null],
  mount,
});
