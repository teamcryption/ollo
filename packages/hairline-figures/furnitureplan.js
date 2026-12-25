/**
 * Furniture plan: a room slab with a grid, two low walls with a window gap,
 * and three pieces each riding its own track: shelves against the back wall,
 * a sofa in the middle, a coffee table in front. The pointer picks the track
 * nearest it and that piece slides along it to stand under the pointer, its
 * dashed footprint left at home; the others drift a little after it. At rest
 * the sofa is bright. The slider is how far a piece may travel.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 132, Y = 110, WT = 4, WH = 12, FAV = 1;
// each piece: its track's y, its depth, its rest x and width
const PIECES = [
  { name: "shelves", y: 4, d: 11, x: 64, w: 40 },
  { name: "sofa", y: 40, d: 24, x: 50, w: 50 },
  { name: "table", y: 80, d: 20, x: 72, w: 38 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[-WT, -WT, -5], [X, Y, -5], [X, -WT, -5], [-WT, Y, -5], [-WT, -WT, 50], [X, -WT, 50]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const lo = (par, d, cls = "nf lo") => mk("path", { d, class: cls }, par);

  box(g, -WT, -WT, X, Y, -5, 0, 3, 1.2);
  let grid = "";
  for (let x = 12; x < X; x += 12) grid += seg(P(x, 0, 0), P(x, Y - 1, 0));
  for (let y = 12; y < Y; y += 12) grid += seg(P(0, y, 0), P(X - 1, y, 0));
  lo(g, grid);
  // the tracks: a pair of rails under each piece, the length of the room
  for (const p of PIECES) for (const y of [p.y + 2, p.y + p.d - 2]) lo(g, poly([P(3, y - 0.8, 0), P(X - 3, y - 0.8, 0), P(X - 3, y + 0.8, 0), P(3, y + 0.8, 0)]), "nf");
  // low walls, with a window gap in the left one
  box(g, -WT, -WT, 0, 40, 0, WH, 1, 0.6); box(g, -WT, 66, 0, Y, 0, WH, 1, 0.6);
  box(g, -WT, 40, 0, 66, 0, 4, 0.6, 0.4);
  box(g, -WT, -WT, X, 0, 0, WH, 1, 0.6);

  const items = PIECES.map((p, k) => {
    const ghost = lo(g, poly([P(p.x, p.y, 0.2), P(p.x + p.w, p.y, 0.2), P(p.x + p.w, p.y + p.d, 0.2), P(p.x, p.y + p.d, 0.2)]), "nf dash");
    const grp = mk("g", {}, g), sils = [];
    const add = (s) => { sils.push(s.sil); return s; };
    const { x, y, w, d } = p;
    if (k === 0) {
      add(box(grp, x, y, x + w, y + d, 0, 46, 1.2, 0.8));
      let m = "";
      for (const z of [11, 22, 33]) m += seg(P(x + 1.5, y + d, z), P(x + w - 1.5, y + d, z));
      m += seg(P(x + w / 2, y + d, 2), P(x + w / 2, y + d, 44));
      for (const [bx, z, h] of [[4, 22, 8], [6.5, 22, 9], [9, 22, 7], [26, 33, 9], [28.5, 33, 8], [24, 0, 9], [27, 0, 10]]) m += seg(P(x + bx, y + d, z + 1.5), P(x + bx, y + d, z + h));
      lo(grp, m);
    } else if (k === 1) {
      add(box(grp, x, y, x + w, y + 7, 0, 22, 2.5, 1));
      add(box(grp, x, y + 3, x + 7, y + d, 0, 15, 2.5, 1));
      add(box(grp, x + 7, y + 7, x + w - 7, y + d, 0, 9, 2, 1));
      lo(grp, seg(P(x + w / 2, y + 7.5, 9), P(x + w / 2, y + d, 9)) + seg(P(x + w / 2, y + d, 9), P(x + w / 2, y + d, 3)));
      add(box(grp, x + w - 7, y + 3, x + w, y + d, 0, 15, 2.5, 1));
    } else {
      for (const [lx, ly] of [[3, 3], [w - 5, 3], [3, d - 5], [w - 5, d - 5]]) box(grp, x + lx, y + ly, x + lx + 2, y + ly + 2, 0, 12, 0.6, 0.3);
      add(box(grp, x, y, x + w, y + d, 12, 14.5, 8, 1.5));
      box(grp, x + w / 2 - 5, y + d / 2 - 5, x + w / 2 + 5, y + d / 2 + 5, 14.5, 18, 5, 1.2);
    }
    return { k, p, grp, sils, ghost, s: spring(0), last: NaN };
  });

  const o = P(0, 0, 0), ux = P(1, 0, 0);
  const B = register(stage, (dt) => {
    let moving = false;
    for (const it of items) {
      if (stepS(it.s, dt)) moving = true;
      const v = Math.round(it.s.x * 100) / 100;
      if (v === it.last) continue;
      it.last = v;
      it.grp.setAttribute("transform", `translate(${((ux[0] - o[0]) * v).toFixed(2)} ${((ux[1] - o[1]) * v).toFixed(2)})`);
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The track whose band holds the pointer on the floor, and where along it. */
  function hit([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 8);
    if (wx < -12 || wx > X + 12 || wy < -40 || wy > Y + 10) return null;
    let best = 0, bd = Infinity;
    PIECES.forEach((p, k) => { const dd = Math.abs(p.y + p.d / 2 - wy); if (dd < bd) { bd = dd; best = k; } });
    return { k: best, x: wx };
  }

  let act = -2, lastX = 0;
  function setActive(h) {
    const a = h ? h.k : -1;
    let off = 0;
    if (h) { const p = PIECES[a], lim = reach; off = clamp(h.x - (p.x + p.w / 2), Math.max(-lim, -p.x + 2), Math.min(lim, X - 2 - p.x - p.w)); }
    for (const it of items) {
      const p = it.p, lim = [Math.max(-reach, -p.x + 2), Math.min(reach, X - 2 - p.x - p.w)];
      it.s.t = a < 0 ? 0 : it.k === a ? off : clamp(off * 0.22, lim[0], lim[1]);
      it.ghost.classList.toggle("lo", it.k === a);
      for (const s of it.sils) s.classList.toggle("hi", it.k === (a < 0 ? FAV : a));
    }
    if (a !== act || Math.round(off) !== lastX) read.textContent = a < 0 ? "rest" : (off >= 0 ? "+" : "") + Math.round(off * 2) + " cm";
    act = a; lastX = Math.round(off);
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "furnitureplan",
  means: "A room plan with shelves, sofa and table on tracks: the piece on the track nearest the pointer slides along it to meet the pointer.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 60],
  tour: [[300, 160], [256, 216], [150, 215], null],
  mount,
});
