/**
 * Financial planning meeting: a desk with an adviser's chair behind it and
 * a client's chair in front, and a growth chart on an easel beside it,
 * four bars standing proud of the board. The pointer picks a bar: it rises
 * tall and the bars beside it rise a little, staggered from it. At rest
 * the bars climb unevenly, the last one bright. The slider is the stagger.
 *
 * The pattern: one of many in a row; the hit is on a fixed plane through
 * the board, never on the moving bars.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const EX0 = 60, EX1 = 92, BY = 13, BZ0 = 14, BZ1 = 50, REST = [6, 12, 9, 18], FAV = 3, TALL = 32, PCT = [3, 5, 8, 12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-4, 0, 0], [52, 56, 0], [EX1 + 2, 10, 0], [EX1, 18, 0], [EX0, 10, BZ1 + 3], [18, 0, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  function chair(x0, y0, backY) {
    box(x0 + 2, y0 + 2, x0 + 12, y0 + 12, 0, 1.6, 4, 1);
    box(x0 + 6, y0 + 6, x0 + 8, y0 + 8, 1.6, 13, 1, 0.3);
    box(x0, y0, x0 + 14, y0 + 14, 13, 15.5, 3, 1);
    box(x0 + 1, backY, x0 + 13, backY + 2.4, 15.5, 31, 2.2, 0.8);
  }
  // the adviser's chair, its back to the wall behind the desk
  chair(18, 0, 0);
  // the desk: two panel legs, a modesty panel, the top, a folder on it
  box(2, 14, 6, 34, 0, 24, 1.2, 0.5);
  box(6, 14, 46, 16, 6, 24, 0.8, 0.4);
  box(46, 14, 50, 34, 0, 24, 1.2, 0.5);
  box(0, 12, 52, 36, 24, 26.5, 1.8, 1);
  box(14, 20, 30, 30, 26.5, 27.6, 0.8, 0.4);
  box(34, 18, 42, 24, 26.5, 34, 1.4, 0.5);
  // the client's chair, its back toward us
  const [cx, cy] = [20, 40];
  box(cx + 2, cy + 2, cx + 12, cy + 12, 0, 1.6, 4, 1);
  box(cx + 6, cy + 6, cx + 8, cy + 8, 1.6, 13, 1, 0.3);
  box(cx, cy, cx + 14, cy + 14, 13, 15.5, 3, 1);
  box(cx + 1, cy + 11.6, cx + 13, cy + 14, 15.5, 31, 2.2, 0.8);

  // the easel: two legs behind the board, the board, its tray, the bars
  box(EX0 + 3, BY - 3, EX0 + 5.5, BY, 0, BZ1 + 3, 1, 0.4);
  box(EX1 - 5.5, BY - 3, EX1 - 3, BY, 0, BZ1 + 3, 1, 0.4);
  const board = box(EX0, BY, EX1, BY + 1.6, BZ0, BZ1, 1.4, 0.6);
  mk("path", { d: seg(P(EX0 + 3, BY + 1.6, BZ0 + 3), P(EX1 - 3, BY + 1.6, BZ0 + 3)) + seg(P(EX0 + 3, BY + 1.6, BZ0 + 3), P(EX0 + 3, BY + 1.6, BZ1 - 3)), class: "nf lo" }, board.g);
  box(EX0 - 1, BY, EX1 + 1, BY + 4.5, BZ0 - 2.5, BZ0, 1, 0.5);
  const bars = REST.map((h, k) => ({ k, x0: EX0 + 6 + k * 6.4, el: solid(g), h: tween(h), last: NaN }));

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    const [o, i] = rings(b.x0, BY + 1.6, b.x0 + 4.6, BY + 3.6, 0.6, 0.3);
    put(b.el, prism(P, front, o, i, BZ0 + 3.2, BZ0 + 3.2 + h));
  }
  const B = register(stage, (_dt, now) => {
    let mv = false;
    for (const b of bars) { draw(b, tval(b.h, now)); if (!tdone(b.h, now)) mv = true; }
    return mv;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 30);
    if (x > EX0 - 4 && x < EX1 + 4 && y > -10 && y < 30) return clamp(Math.round((x - EX0 - 8.3) / 6.4), 0, 3);
    const [gx, gy] = unproj(C, sx, sy, 0);
    return gx > -4 && gx < EX1 + 4 && gy > -4 && gy < 58 ? 4 : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), live = a >= 0 && a < 4, from = live ? a : act >= 0 && act < 4 ? act : -1;
    act = a;
    bars.forEach((b, k) => {
      const h = live ? Math.max(REST[k], TALL - Math.abs(k - a) * 9) : REST[k];
      tset(b.h, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (live ? a : FAV));
    });
    read.textContent = live ? "+" + PCT[a] + "%" : "rest";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "financialadvisor",
  means: "A planning meeting: desk, two chairs and a growth chart on an easel. The bar under the pointer rises tall, its neighbours after it.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[230, 148], [257, 162], [271, 169], null],
  mount,
});
