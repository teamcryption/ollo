/**
 * Shareholder meeting: an open-top hall cut away to two back walls with tall
 * windows, a stage with a skirted board table and a lectern, and three rows
 * of four chairs facing it, a shareholder seated in each. The pointer picks
 * a seat: that shareholder half stands and raises a hand, and the ones around them follow,
 * staggered by distance, the reach set by the slider. At rest one hand is
 * up, bright, and one more half up.
 *
 * The pattern: pick by the nearest seat on a fixed plane; the stagger is by
 * distance (rule 02).
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = [22, 46, 70, 94], ROWS = [52, 72, 92], FAV = 5, HALF = 10, UP = 30, DOWN = 7, PZ = 14;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, -3], [120, 106, -3], [120, 0, -3], [0, 106, -3], [0, 0, 36], [120, 0, 36], [0, 106, 36]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const s = solid(par); const [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const win = (pts) => poly(pts.map((p) => P(...p)));

  box(g, 0, 0, 120, 106, -3, 0, 3, 1.4);
  box(g, 0, 0, 120, 3, 0, 36, 1, 0.5);
  box(g, 0, 3, 3, 106, 0, 36, 1, 0.5);
  let w = "";
  for (const x of [38, 66, 94]) w += win([[x, 3, 12], [x, 3, 30], [x + 12, 3, 30], [x + 12, 3, 12]]);
  for (const y of [44, 72]) w += win([[3, y, 12], [3, y, 30], [3, y + 14, 30], [3, y + 14, 12]]);
  mk("path", { class: "nf lo", d: w }, g);

  // the stage, the board table with its skirt, the lectern
  box(g, 8, 6, 114, 32, 0, 5, 2, 1);
  box(g, 22, 12, 96, 20, 16, 18.5, 1, 0.5);
  box(g, 22, 19, 96, 20, 6, 16, 0.4, 0.2);
  box(g, 102, 16, 110, 24, 5, 21, 1, 0.5);
  mk("path", { class: "nf lo", d: seg(P(40, 20, 7), P(40, 20, 15)) + seg(P(78, 20, 7), P(78, 20, 15)) }, g);

  // seats, back to front: seat, shareholder (body, head), raised arm, chair back
  const seats = [];
  ROWS.forEach((y, r) => COLS.forEach((x, c) => {
    const grp = mk("g", {}, g), k = seats.length;
    box(grp, x - 6, y - 5, x + 6, y + 5, 0, 8, 1.5, 0.7);
    const body = solid(grp), head = mk("path", { class: "sil" }, grp), arm = solid(grp);
    box(grp, x - 6, y + 4, x + 6, y + 6, 8, 20, 1, 0.5);
    seats.push({ k, r, c, x, y, arm, body, head, h: tween(k === FAV ? UP : k === HALF ? 15 : DOWN), last: NaN });
  }));

  function draw(s, h) {
    if (h === s.last) return;
    s.last = h;
    const up = 7 * Math.max(0, (h - DOWN) / (UP - DOWN)), x = s.x, y = s.y, hd = [];
    { const [R, I] = rings(x - 4, y - 2, x + 4, y + 3, 2.4, 1); put(s.body, prism(P, front, R, I, 8 + up * 0.4, 19 + up)); }
    for (const [rr, z] of [[1.6, 19.5], [3, 21], [3.4, 23], [3, 25], [1.6, 26.5]]) hd.push(...ringAt(P, disc(x, y + 0.5, rr, 16), z + up));
    s.head.setAttribute("d", poly(hull(hd)));
    const [R, I] = rings(s.x + 3.6, s.y - 1, s.x + 7, s.y + 2.4, 1.6, 0.5);
    put(s.arm, prism(P, front, R, I, 11 + up, 11 + up + h));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of seats) { draw(s, tval(s.h, now)); if (!tdone(s.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ);
    let best = -1, bd = Infinity;
    seats.forEach((s, k) => { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = k; } });
    return bd < 16 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    let n = 0;
    const o = a < 0 ? null : seats[a];
    seats.forEach((s, k) => {
      const d = o ? Math.hypot(s.r - o.r, s.c - o.c) : 0, up = o ? d <= reach + 0.01 : false;
      if (up) n++;
      tset(s.h, o ? (up ? UP : DOWN) : k === FAV ? UP : k === HALF ? 15 : DOWN, now, o ? d * 45 : 0);
      s.arm.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : n + " votes";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "shareholdermeeting",
  means: "A hall with a stage table and rows of seated shareholders: the one under the pointer raises a hand, and those near follow.",
  rules: [1, 2, 3, 5],
  range: [0, 1.5, 3],
  tour: [[160, 168], [189, 189], [232, 214], null],
  mount,
});
