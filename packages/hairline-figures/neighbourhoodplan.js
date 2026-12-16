/**
 * Neighbourhood plan: a square of blocks divided by streets, with homes, a
 * park with a pond and a school. The block under the pointer rises out of the
 * plan into three dimensions and its neighbours follow, less and later the
 * farther they are; the far ones lie flat, as drawn. At rest the school end
 * stands and the near corner is still a plan. The slider is how far the rise
 * reaches.
 *
 * The pattern: a discrete choice on a grid (a tween per block, staggered by
 * distance); the hit is the block nearest the pointer at its own rest height.
 */
const { Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const B0 = 44, ST = 9, PITCH = B0 + ST, SIZE = 3 * PITCH + ST, S = 1.36;
// [col, row, columns wide, homes]; each home is [x, y, width, depth, ridge along x]
const H4 = [[4, 4, 16, 15, 1], [25, 4, 15, 16, 0], [4, 25, 15, 16, 0], [25, 26, 16, 14, 1]];
const H3 = [[5, 4, 34, 14, 1], [4, 24, 15, 16, 0], [25, 25, 15, 15, 1]];
const H2 = [[6, 4, 32, 15, 1], [6, 25, 32, 15, 1]];
const BLOCKS = [
  { c: 0, r: 0, w: 2, kind: "school" }, { c: 2, r: 0, w: 1, homes: H2 },
  { c: 0, r: 1, w: 1, homes: H3 }, { c: 1, r: 1, w: 1, kind: "park" }, { c: 2, r: 1, w: 1, homes: H4 },
  { c: 0, r: 2, w: 1, homes: H4 }, { c: 1, r: 2, w: 1, homes: H2 }, { c: 2, r: 2, w: 1, homes: H3 },
].map((b) => ({ ...b, x: ST + b.c * PITCH, y: ST + b.r * PITCH, W: b.w * PITCH - ST }));
const TREES = [[9, 9, 6], [34, 8, 7], [8, 33, 7], [37, 36, 6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let reach = value;
  fit(C, [[0, SIZE, -5], [SIZE, 0, -5], [SIZE, SIZE, -5], [0, 0, 34]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  put(solid(g), boxD(0, 0, SIZE, SIZE, -5, 0, 5, 1.5));
  // the streets' centre lines
  for (let k = 1; k < 3; k++) {
    const m = k * PITCH + ST / 2;
    mk("path", { class: "nf dash", d: seg(P(4, m, 0), P(SIZE - 4, m, 0)) + seg(P(m, k === 1 ? PITCH + ST : 4, 0), P(m, SIZE - 4, 0)) }, g);
  }
  const els = BLOCKS.map((b) => {
    const G = mk("g", {}, g), plate = solid(G), n = b.homes ? b.homes.length : b.kind === "park" ? TREES.length : 3;
    const flat = mk("path", { class: "nf lo" }, G);
    return { plate, flat, parts: Array.from({ length: n }, () => [mk("path", { class: "sil" }, G), mk("path", { class: "nf lo" }, G)]), last: NaN };
  });
  // a gabled building: wall height e, ridge height t, over base z
  function gable([s, c], x0, y0, x1, y1, z, e, t, alongX, marks) {
    const ym = (y0 + y1) / 2, xm = (x0 + x1) / 2, foot = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const ridge = alongX ? [[x0, ym], [x1, ym]] : [[xm, y0], [xm, y1]];
    s.setAttribute("d", poly(hull([...foot.map(([x, y]) => P(x, y, z)), ...foot.map(([x, y]) => P(x, y, z + e)), ...ridge.map(([x, y]) => P(x, y, z + t))])));
    const rim = alongX ? [P(x0, y1, z + e), P(x1, y1, z + e), P(x1, ym, z + t), P(x0, ym, z + t)] : [P(x1, y0, z + e), P(x1, y1, z + e), P(xm, y1, z + t), P(xm, y0, z + t)];
    const q = (a, d, u0, u1) => (d ? [P(x1, a + u0, z), P(x1, a + u0, z + e * 0.66), P(x1, a + u1, z + e * 0.66), P(x1, a + u1, z)] : [P(a + u0, y1, z), P(a + u0, y1, z + e * 0.66), P(a + u1, y1, z + e * 0.66), P(a + u1, y1, z)]);
    c.setAttribute("d", open(rim) + (marks ? open(alongX ? q(xm, 0, -2.2, 2.2) : q(ym, 1, -2.2, 2.2)) : ""));
  }
  function block(i, h) {
    const b = BLOCKS[i], el = els[i];
    if (Math.abs(h - el.last) < 0.001) return;
    el.last = h;
    const z = 1 + h * 7, { x, y, W } = b;
    put(el.plate, boxD(x, y, x + W, y + B0, 0, z, 4, 1));
    if (b.homes) b.homes.forEach(([u, v, w, d, ax], k) => gable(el.parts[k], x + u, y + v, x + u + w, y + v + d, z, 11 * h, 19 * h, ax, true));
    else if (b.kind === "park") {
      el.flat.setAttribute("d", poly(circ(1, 32).map((q) => P(x + 22 + q.u * 12, y + 22 + q.v * 8, z))) + open([P(x + 2, y + 24, z), P(x + 8, y + 22, z)]) + open([P(x + 36, y + 22, z), P(x + 42, y + 21, z)]));
      TREES.forEach(([u, v, r], k) => {
        const [cx, cy] = P(x + u, y + v, z + h * (r + 5)), [tx, ty] = P(x + u, y + v, z), R = r * S, Y = R * (0.5 + 0.55 * h);
        el.parts[k][0].setAttribute("d", `M${cx - R},${cy}A${R},${Y} 0 1 1 ${cx + R},${cy}A${R},${Y} 0 1 1 ${cx - R},${cy}Z`);
        el.parts[k][1].setAttribute("d", h > 0.1 && cy + Y < ty ? seg([tx, cy + Y], [tx, ty]) : "");
      });
    } else {
      const [wing, , ] = el.parts, w = boxD(x + 6, y + 5, x + 91, y + 21, z, z + 15 * h, 1, 1.6);
      wing[0].setAttribute("d", w.sil);
      const win = [13, 23, 33, 60, 70, 80].map((u) => poly([P(x + u - 2.5, y + 21, z + 5 * h), P(x + u + 2.5, y + 21, z + 5 * h), P(x + u + 2.5, y + 21, z + 11 * h), P(x + u - 2.5, y + 21, z + 11 * h)])).join("");
      wing[1].setAttribute("d", w.crease + win);
      gable(el.parts[1], x + 40, y + 5, x + 55, y + 26, z, 16 * h, 25 * h, 0, false);
      const door = [P(x + 44, y + 26, z), P(x + 44, y + 26, z + 10 * h), P(x + 51, y + 26, z + 10 * h), P(x + 51, y + 26, z)];
      el.parts[2][1].setAttribute("d", open(door));
      el.flat.setAttribute("d", poly(circ(1, 40).map((q) => P(x + 70 + q.u * 17, y + 34 + q.v * 6.5, z))) + poly(circ(1, 40).map((q) => P(x + 70 + q.u * 12, y + 34 + q.v * 3.5, z))));
    }
  }
  const mid = (b) => [b.x + b.W / 2, b.y + B0 / 2];
  const gap = (i, j) => Math.hypot(...mid(BLOCKS[i]).map((v, k) => v - mid(BLOCKS[j])[k])) / PITCH;
  const heights = (j) => BLOCKS.map((_, i) => (i === j ? 1 : lerp(1, 0.04, Math.min(1, gap(i, j) / reach))));
  const REST = [1, 0.75, 0.8, 0.6, 0.4, 0.45, 0.28, 0.12];
  const tw = REST.map((v) => tween(v));
  REST.forEach((v, i) => block(i, v));
  let sel = -1;
  const F = register(stage, (dt, now) => { let m = false; tw.forEach((t, i) => { block(i, tval(t, now)); if (!tdone(t, now)) m = true; }); return m; });
  bag.add(F.unregister);
  function choose(j) {
    const now = performance.now(), to = j < 0 ? REST : heights(j);
    tw.forEach((t, i) => tset(t, to[i], now, j < 0 ? 0 : gap(i, j) * 50));
    els.forEach((e, i) => e.plate.sil.classList.toggle("hi", i === (j < 0 ? 0 : j)));
    const b = BLOCKS[j];
    read.textContent = !b ? "rest" : b.homes ? b.homes.length + " homes" : b.kind;
    sel = j; F.wake();
  }
  function move([px, py]) {
    let best = -1, bd = 14;
    BLOCKS.forEach((b, i) => {
      const [x, y] = unproj(C, px, py, 1 + REST[i] * 7), dx = Math.max(b.x - x, 0, x - b.x - b.W), dy = Math.max(b.y - y, 0, y - b.y - B0), d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== sel) choose(best);
  }
  choose(-1);
  bag.add(pointer(stage, { move, leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (sel >= 0) choose(sel); }, destroy: bag.dispose };
}

hairline({
  name: "neighbourhoodplan",
  means: "A neighbourhood plan: the block under the pointer rises from the drawing into homes, park or school.",
  rules: [2, 3, 5, 8],
  range: [1.2, 2.2, 3.6],
  tour: [[200, 229], [290, 165], [200, 100], null],
  mount,
});
