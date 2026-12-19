/**
 * Buffer stop: the end of a line, a heavy block across two rails with a pair
 * of sprung buffers standing out from its face. As the pointer pushes in
 * toward a buffer, its plunger slides into its housing, the nearer one more;
 * the nearest buffer's head is bright. At rest the buffers stand out unevenly,
 * the left one bright. The slider is the buffers' travel.
 *
 * The pattern: one spring per buffer, from the pointer's distance to its
 * resting head on a fixed plane at the buffers' height.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = -28, ZA = 25, YS = [-17, 17], REST = [0.04, 0.42], FAV = 0, TRAVEL = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-46, -28, 0], [-46, 28, 0], [40, -16, 0], [40, 16, 0], [-46, -28, 38], [-1, 26, ZA + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const V = [0.612, 0.612, 0.5];

  // a round along x: rings in the y–z plane, hulled; its near end face as a crease
  const disc = (x, y, z, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const rod = (s, x0, x1, y, z, r) => {
    s.sil.setAttribute("d", poly(hull(disc(x0, y, z, r).concat(disc(x1, y, z, r)))));
    s.cr.setAttribute("d", V[0] > 0 ? poly(disc(x1, y, z, r - 0.8)) : "");
  };

  // the block, its timber beam across the face, then far rail, buffers and near rail by depth
  const [br, bi] = rings(-46, -28, BX - 4, 28, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 38));
  const [tr, ti] = rings(BX - 4, -28, BX, 28, 1.5, 0.6);
  put(solid(g), prism(P, front, tr, ti, ZA - 7, ZA + 7));
  const rail = (y) => { const [r, i] = rings(BX, y - 1.6, 40, y + 1.6, 1, 0.5); put(solid(g), prism(P, front, r, i, 0, 3)); };
  const buf = (y) => ({ y, house: solid(g), plunger: solid(g), head: solid(g), last: NaN });
  rail(-11);
  const bufs = [buf(YS[0])];
  rail(11);
  bufs.push(buf(YS[1]));
  bufs.forEach((b) => { rod(b.house, BX, BX + 11, b.y, ZA, 5); b.house.cr.setAttribute("class", "nf lo"); b.plunger.cr.setAttribute("class", "nf lo"); b.head.cr.setAttribute("class", "nf lo"); });

  const sp = REST.map((c) => spring(c));
  function draw(b, c) {
    const v = Math.round(c * 200) / 200;
    if (v === b.last) return;
    b.last = v;
    const xh = BX + 15 + TRAVEL * (1 - v);
    rod(b.plunger, BX + 11, xh, b.y, ZA, 3.2);
    rod(b.head, xh, xh + 2.6, b.y, ZA, 7.5);
  }
  const B = register(stage, (dt) => {
    let m = false;
    bufs.forEach((b, i) => { if (stepS(sp[i], dt)) m = true; draw(b, sp[i].x); });
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function push(cs, a) {
    cs.forEach((c, i) => { sp[i].t = c; });
    bufs.forEach((b, i) => b.head.sil.classList.toggle("hi", i === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : `${Math.round(cs[a] * TRAVEL * 8)} mm`;
    act = a;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZA);
      const ds = bufs.map((b) => Math.hypot(x - (BX + 28), y - b.y));
      if (Math.min(...ds) > 85 || x < BX - 20) return push(REST, -1);
      const a = ds[0] <= ds[1] ? 0 : 1;
      push(ds.map((d) => clamp(reach * (1.15 - d / 55), 0.04, 1)), a);
    },
    leave: () => push(REST, -1),
  }));
  bag.add(() => svg.replaceChildren());
  bufs.forEach((b, i) => draw(b, REST[i]));
  push(REST, -1);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bufferstop",
  means: "A buffer stop at the end of the line: as the pointer pushes in, the nearer buffer's plunger slides into its housing.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[236, 150], [184, 174], [262, 206], null],
  mount,
});
