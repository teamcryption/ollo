/**
 * Rib mould: the inside mould of a violin, its waisted outline wrapped in the
 * bent ribs, the ribs' inner edge a dim line on top, and a ring of small
 * clamp blocks standing round it. The pointer draws the clamps in: those
 * nearest it close onto the ribs, falling off with distance, the far ones
 * stand open. At rest the lower bout is clamped, the rest loose, the waist
 * clamp bright. The slider is the clamps' reach.
 *
 * The pattern: a falloff from the pointer on a fixed plane, one spring each.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 10, OPEN = 9, N = 40;
const hw = (x) => (7 + 21 * Math.exp(-(((x - 23) / 15) ** 2)) + 16 * Math.exp(-(((x + 25) / 13) ** 2))) * Math.sqrt(Math.max(0, 1 - (x / 50) ** 2));
const SPOTS = [[-52, 0], [-36, -1], [-15, -1], [6, -1], [26, -1], [44, -1], [52, 0], [44, 1], [26, 1], [6, 1], [-15, 1], [-36, 1]];
const REST = [6, 5, 3, 1.5, 0.4, 0.4, 2, 0.4, 0.4, 2, 6, 7], FAV = 9;

const T = (u, v) => [(u + v) / Math.SQRT2, (v - u) / Math.SQRT2];
function outline(off) {
  const pts = [];
  for (let i = 0; i <= N; i++) { const x = -50 + (100 * i) / N; pts.push([x, hw(x) + off]); }
  for (let i = N; i >= 0; i--) { const x = -50 + (100 * i) / N; pts.push([x, -hw(x) - off]); }
  return pts.map(([u, v]) => T(u, v));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[...T(-64, 0), 0], [...T(64, 0), 0], [...T(22, 40), 0], [...T(22, -40), 0], [...T(-24, 36), 14], [...T(-24, -36), 14], [...T(22, -40), 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the clamps: a rounded block turned to face the outline, with its screw on top
  const clamps = SPOTS.map(([x, side], k) => {
    let px, py, nx, ny;
    if (side === 0) { px = x > 0 ? 50 : -50; py = 0; nx = Math.sign(x); ny = 0; }
    else { px = x; py = side * hw(x); const d = (hw(x + 0.5) - hw(x - 0.5)); nx = -d * side; ny = side; const l = Math.hypot(nx, ny); nx /= l; ny /= l; }
    [px, py] = T(px, py); [nx, ny] = T(nx, ny);
    return { k, px, py, nx, ny, back: nx + ny < 0, sp: spring(REST[k]), last: NaN };
  });
  function turned(cx, cy, nx, ny, u0, v0, u1, v1, r) {
    return rrect(u0, v0, u1, v1, r, 4).map((q) => ({ u: cx + q.u * nx - q.v * ny, v: cy + q.u * ny + q.v * nx, nu: q.nu * nx - q.nv * ny, nv: q.nu * ny + q.nv * nx }));
  }
  const back = mk("g", {}, g);
  clamps.filter((c) => c.back).forEach((c) => { c.s = solid(back); c.screw = mk("path", { class: "nf lo" }, c.s.g); });

  // the mould and its ribs: the outline swept up from 0 to H
  const o = outline(0), lo = o.map(([x, y]) => P(x, y, 0)), hi = o.map(([x, y]) => P(x, y, H));
  let sides = "";
  for (let i = 0; i < o.length - 1; i++) sides += poly([lo[i], lo[i + 1], hi[i + 1], hi[i]]);
  mk("path", { class: "fo", d: sides }, g);
  mk("path", { class: "nf sil", d: poly(lo) }, g);
  mk("path", { class: "sil", d: poly(hi) }, g);
  let li = 0, ri = 0;
  hi.forEach((q, i) => { if (q[0] < hi[li][0]) li = i; if (q[0] > hi[ri][0]) ri = i; });
  mk("path", { class: "sil", d: seg(lo[li], hi[li]) + seg(lo[ri], hi[ri]) }, g);
  mk("path", { class: "nf lo", d: poly(outline(-2.4).map(([x, y]) => P(x, y, H))) }, g);
  const frontG = mk("g", {}, g);
  clamps.filter((c) => !c.back).forEach((c) => { c.s = solid(frontG); c.screw = mk("path", { class: "nf lo" }, c.s.g); });

  function draw(c, v) {
    const gap = Math.round(v * 20) / 20;
    if (gap === c.last) return;
    c.last = gap;
    const cx = c.px + c.nx * (gap + 3), cy = c.py + c.ny * (gap + 3);
    put(c.s, prism(P, front, turned(cx, cy, c.nx, c.ny, -3, -3.5, 3, 3.5, 1.4), turned(cx, cy, c.nx, c.ny, -2.4, -2.9, 2.4, 2.9, 0.9), 1, H + 2));
    c.screw.setAttribute("d", poly(turned(cx, cy, c.nx, c.ny, -1.2, -1.2, 1.2, 1.2, 1.2).map((q) => P(q.u, q.v, H + 2))));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const c of clamps) { if (stepS(c.sp, dt)) m = true; draw(c, c.sp.x); }
    return m;
  });
  bag.add(B.unregister);

  let ptr = null;
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    return Math.abs(x + y) > 100 || Math.abs(x - y) > 100 ? null : [x, y];
  }
  function set(p) {
    ptr = p;
    let near = FAV, nd = Infinity;
    clamps.forEach((c) => {
      if (!p) { c.sp.t = REST[c.k]; return; }
      const d = Math.hypot(c.px - p[0], c.py - p[1]);
      if (d < nd) { nd = d; near = c.k; }
      c.sp.t = clamp(OPEN * (d / reach), 0.3, OPEN);
    });
    clamps.forEach((c) => c.s.sil.classList.toggle("hi", c.k === near));
    read.textContent = p ? clamps[near].sp.t.toFixed(0) + " mm" : "rest";
    B.wake();
  }
  set(null);
  clamps.forEach((c) => draw(c, c.sp.x));
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; set(ptr); }, destroy: bag.dispose };
}

hairline({
  name: "ribmould",
  means: "A violin rib mould ringed with clamps: the clamps nearest the pointer close onto the ribs, the far ones stand open.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 110],
  tour: [[140, 160], [237, 196], [300, 165], null],
  mount,
});
