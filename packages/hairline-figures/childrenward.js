/**
 * Children's ward: a two-wall cutaway with three small beds along the back
 * wall, a mobile hanging over each from a wall bracket, and a toy shelf with a
 * ball, blocks and a bear on the side wall under a round window. The pointer
 * picks a bed by where it is: that bed's mobile turns a long way, its
 * neighbours turn a little after it. At rest the middle mobile is bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the beds' rest centres.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, H = 72, S = 1.85, N = 3, BX = [-42, -10, 22], BW = 22, BL = 34, FAV = 1, REST = [0.4, 1.3, 2.4];
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const g = mk("g", {}, svg);
  // the shell: floor slab and two back walls
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // a round window on the side wall, with its cross-free sash ring
  const win = circ(12, 40).map((q) => P(-W, 10 + q.u, 54 + q.v));
  mk("path", { d: poly(win) }, g);
  mk("path", { class: "nf lo", d: poly(circ(9.5, 40).map((q) => P(-W, 10 + q.u, 54 + q.v))) }, g);
  // the toy shelf: a low unit with two shelves, and toys on it
  box(g, -W, -8, -W + 11, 30, 0, 30, 1.5);
  for (const z of [10, 20]) line(g, [[-W + 11, -7, z], [-W + 11, 29, z]]);
  mk("path", { class: "sil", d: bar([[-W + 6, 22, 35]], 5) }, g);
  box(g, -W + 2, -4, -W + 9, 3, 30, 37, 1);
  box(g, -W + 2, 5, -W + 9, 12, 30, 35, 1);
  box(g, -W + 3, -3, -W + 9, 4, 20, 26, 1);
  box(g, -W + 3, 8, -W + 9, 15, 20, 25, 3);
  mk("path", { d: bar([[-W + 6, 18, 10.5], [-W + 6, 18, 14]], 3.4) }, g);
  mk("path", { d: bar([[-W + 6, 18, 18]], 2.6) }, g);
  // a round play rug
  mk("path", { class: "nf lo", d: poly(circ(14, 40).map((q) => P(-22 + q.u, 30 + q.v, 0))) }, g);

  // the beds, each with its mobile on a wall bracket
  const items = [];
  for (let k = 0; k < N; k++) {
    const x0 = BX[k], x1 = x0 + BW, cx = (x0 + x1) / 2, y0 = -W, grp = mk("g", {}, g);
    box(grp, x0, y0, x1, y0 + 3, 0, 24, 1);
    for (const [x, y] of [[x0 + 2, y0 + BL - 2], [x1 - 2, y0 + BL - 2]]) box(grp, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 0, 9, 1);
    box(grp, x0, y0 + 3, x1, y0 + BL, 9, 15, 2.5);
    box(grp, x0 + 3, y0 + 5, x1 - 3, y0 + 12, 15, 18, 3);
    box(grp, x0 - 0.5, y0 + 15, x1 + 0.5, y0 + BL + 0.5, 12, 17, 3);
    line(grp, [[x0, y0 + 20, 17], [x1, y0 + 20, 17]]);
    box(grp, x0, y0 + BL, x1, y0 + BL + 2, 0, 19, 1);
    line(grp, [[cx, y0, 66], [cx, y0 + 18, 66], [cx, y0 + 18, 62]], "nf");
    const arms = mk("path", { class: "nf sil" }, grp), balls = mk("path", { class: "sil" }, grp);
    items.push({ k, cx, cy: y0 + 18, arms, balls, a: tween(REST[k]), last: NaN });
  }

  function draw(it, a) {
    if (a === it.last) return;
    it.last = a;
    const ends = [0, 1, 2].map((j) => { const t = a + j * 2.094; return [it.cx + 10 * Math.cos(t), it.cy + 10 * Math.sin(t)]; });
    it.arms.setAttribute("d", ends.map(([x, y]) => open([P(it.cx, it.cy, 62), P(x, y, 62), P(x, y, 56)])).join(""));
    it.balls.setAttribute("d", ends.map(([x, y], j) => bar([[x, y, 54 - j]], 2.4)).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.cx, -W + 17, 14));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 32 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const d = Math.abs(k - a), t = a < 0 ? REST[k] : REST[k] + (d === 0 ? 3.6 : d === 1 ? 1.2 : 0.4);
      tset(it.a, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      it.arms.classList.toggle("hi", on);
      it.balls.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : "bed " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "childrenward",
  means: "A children's ward with three small beds: the mobile over the bed under the pointer turns, its neighbours turn a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[225, 150], [268, 150], [310, 165], null],
  mount,
});
