/**
 * Wall section: a stepped sample of a cavity wall on its display base. From
 * the back: plasterboard, a timber stud frame, quilted insulation with wall
 * ties reaching over the cavity, and facing brick, each layer lower than the
 * one behind it. The pointer picks a layer; the gaps on either side of it
 * open and the others follow, staggered. At rest the layers stand nearly
 * closed and the brick is bright. The slider is the opening.
 *
 * The pattern: a row of plates that parts at the pointer (riffle); the hit
 * is on the layers' resting outlines.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 66, D = 74, TH = [2.6, 8, 7, 10], HT = [60, 51, 40, 29], MM = ["13 mm", "90 mm", "70 mm", "102 mm"];
const REST = [2, 3, 8], FAV = 3, SUM = TH.reduce((a, b) => a + b, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.72);
  fit(C, [[-4, D, -4], [L + 4, 0, -4], [L + 4, D, -4], [0, 6, 60], [L, 6, 60]], 200, 164);
  const P = proj(C), front = facing(C), O = P(0, 0, 0), Y = P(0, 1, 0), dx = Y[0] - O[0], dy = Y[1] - O[1];
  const g = mk("g", {}, svg);
  const block = (grp, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.7) => {
    const s = solid(grp), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // the base, with the two grooves the layers slide in
  const base = block(g, -4, 0, L + 4, D, -4, 0, 3, 1.4);
  mk("path", { class: "nf lo", d: [8, L - 8].map((x) => seg(P(x, 4, 0), P(x, D - 4, 0))).join("") }, base.g);

  // each layer is drawn once, standing at y 0 to its thickness, and slides as a group
  const layers = TH.map((t, k) => ({ t, h: HT[k], g: mk("g", {}, g), sils: [], y: tween(0), last: NaN }));
  const [board, stud, wool, brick] = layers;
  const lines = (l, d) => mk("path", { class: "nf lo", d }, l.g);
  board.sils.push(block(board.g, 0, 0, L, TH[0], 0, HT[0], 0.5, 0.5).sil);
  lines(board, seg(P(L / 2, TH[0], 1), P(L / 2, TH[0], HT[0] - 1)));

  const bar = (x0, x1, z0, z1) => stud.sils.push(block(stud.g, x0, 0, x1, TH[1], z0, z1, 0.5, 0.6).sil);
  bar(0, L, 0, 3.5);
  for (let i = 0; i < 5; i++) { const x = i * (L - 4) / 4; bar(x, x + 4, 3.5, HT[1] - 3.5); }
  bar(0, L, HT[1] - 3.5, HT[1]);

  wool.sils.push(block(wool.g, 0, 0, L, TH[2], 0, HT[2], 2.4, 1.2).sil);
  let d = "";
  for (let i = 1; i < 7; i++) {
    const pts = [];
    for (let j = 0; j <= 32; j++) pts.push(P(i * L / 7 + 1.5 * Math.sin(j / 32 * Math.PI * 6), TH[2], 1.5 + j / 32 * (HT[2] - 3)));
    d += open(pts);
  }
  lines(wool, d);
  // the wall ties, across the cavity
  mk("path", { class: "nf", d: [10, 33, 56].flatMap((x) => [12, 24].map((z) => seg(P(x, TH[2], z), P(x, TH[2] + 8, z)))).join("") }, wool.g);

  brick.sils.push(block(brick.g, 0, 0, L, TH[3], 0, HT[3], 0.6, 0.8).sil);
  d = "";
  const ch = HT[3] / 5, bw = L / 4;
  for (let c = 0; c < 5; c++) {
    if (c) d += open([P(0.4, TH[3], c * ch), P(L, TH[3], c * ch), P(L, 0.4, c * ch)]);
    for (let i = c % 2 ? 0.5 : 1; i < 4; i++) d += seg(P(i * bw, TH[3], c * ch), P(i * bw, TH[3], (c + 1) * ch));
  }
  lines(brick, d);

  /** Where each layer stands when `a` is picked, the whole sample centred on the base. */
  function stand(a) {
    const gaps = REST.map((r, i) => (a < 0 ? r : i === a || i + 1 === a ? Math.max(amt, r) : Math.max(3, r * 0.7)));
    let y = (D - SUM - gaps.reduce((s, v) => s + v, 0)) / 2;
    return layers.map((l, k) => { const at = y; y += l.t + (gaps[k] || 0); return at; });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of layers) {
      const y = tval(l.y, now);
      if (y !== l.last) { l.last = y; l.g.setAttribute("transform", "translate(" + (y * dx).toFixed(2) + " " + (y * dy).toFixed(2) + ")"); }
      if (!tdone(l.y, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the layers' resting outlines, nearest first, then the base by depth
  const home = stand(-1);
  const shape = layers.map((l, k) => hull([0, L].flatMap((x) => [home[k], home[k] + l.t].flatMap((y) => [P(x, y, 0), P(x, y, l.h)]))));
  const inside = (pts, [x, y]) => {
    let c = false;
    pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c; });
    return c;
  };
  function hit(p) {
    for (let k = 3; k >= 0; k--) if (inside(shape[k], p)) return k;
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (x < -6 || x > L + 6 || y < -2 || y > D + 4) return -1;
    return clamp(home.filter((h) => y > h).length - 1, 0, 3);
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act, ys = stand(a);
    act = a;
    layers.forEach((l, k) => {
      tset(l.y, ys[k], now, from < 0 ? 0 : Math.abs(k - from) * 40);
      for (const s of l.sils) s.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : MM[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "wallsection",
  means: "A stepped cavity-wall sample, brick, insulation, studs and board: the layers part around the one under the pointer.",
  rules: [1, 2, 3, 5],
  range: [10, 17, 19],
  tour: [[185, 148], [213, 105], [160, 190], null],
  mount,
});
