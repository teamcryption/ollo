/**
 * House foundation: the strip footing of a house set out on its plot: timber
 * formwork round the outside, the ground of two rooms, and in the trench between
 * them a cage of reinforcing bars with its stirrups. The pointer lifts the
 * cage out of the formwork, highest at the corner it is nearest, and the run
 * of cage beside it is bright. At rest the cage hangs just clear of the boards, tilted.
 * The slider is the height of the lift.
 *
 * The pattern: one plane that tilts after the pointer (terrain); the hit is
 * on the fixed plane of the formwork's top.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 88, D = 62, TW = 12, H = 8, Z0 = 1, Z1 = 7, B0 = 1.6, CX = W / 2, CY = D / 2, MID = CX - TW / 2;
const REST = [12, 2, 4], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.42);
  fit(C, [[-7, D + 7, -4], [W + 7, -7, -4], [W + 7, D + 7, -4], [0, 0, 48]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const plot = solid(g), [pr, pi] = rings(-7, -7, W + 7, D + 7, 4, 1.6);
  put(plot, prism(P, front, pr, pi, -4, 0));

  /** A box of boards with no lid. `back` goes under what stands in it, `near` is returned to be drawn over it. */
  function boards(x0, y0, x1, y1, stakes) {
    const [ro] = rings(x0, y0, x1, y1, 0.8, 0.4), a = x0 + B0, b = x1 - B0, c = y0 + B0, e = y1 - B0, far = H * 1.2247;
    const [ri] = rings(a, c, b, e, 0.5, 0.2), outer = poly(hull(ringAt(P, ro, 0).concat(ringAt(P, ro, H))));
    const under = mk("g", {}, g);
    mk("path", { class: "fo", d: outer }, under);
    mk("path", { class: "nf lo", d: open([P(b - far, c, 0), P(a, c, 0), P(a, e - far, 0)]) + seg(P(a, c, 0), P(a, c, H)) }, under);
    return () => {
      const over = mk("g", {}, g);
      mk("path", { class: "fo", d: poly([P(a, e, H), P(b, e, H), P(b, c, H), P(x1, y0, H), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0), P(x0, y1, H)]) }, over);
      let d = poly(ringAt(P, ri, H)) + open([P(x0 + 0.5, y1, H / 2), P(x1 - 0.2, y1, H / 2), P(x1, y0 + 0.5, H / 2)]) + open([P(x0 + 0.6, y1 - 0.3, H), P(x1 - 0.3, y1 - 0.3, H), P(x1 - 0.3, y0 + 0.6, H)]);
      mk("path", { class: "nf lo", d }, over);
      mk("path", { class: "nf sil", d: outer }, over);
      if (stakes) {
        for (let y = 5; y < D; y += 17) { const s = solid(over), [r, i] = rings(x1, y, x1 + 2, y + 2.4, 0.4, 0.4); put(s, prism(P, front, r, i, 0, H + 2)); }
        for (let x = 6; x < W; x += 18.5) { const s = solid(over), [r, i] = rings(x, y1, x + 2.4, y1 + 2, 0.4, 0.4); put(s, prism(P, front, r, i, 0, H + 2)); }
      }
    };
  }

  // the runs of cage, each [x0, y0, x1, y1] along the middle of its trench
  const t = TW / 2, RUNS = [[t, t, t, D - t], [t, t, W - t, t], [CX, t + 3, CX, D - t - 3], [W - t, t, W - t, D - t], [t, D - t, W - t, D - t]];
  const cages = RUNS.map(() => null);
  const cage = (k) => { const grp = mk("g", {}, g); cages[k] = { bars: mk("path", { class: "nf sil" }, grp), ties: mk("path", { class: "nf" }, grp) }; };
  // the ground of a room, boarded round: one solid
  const pad = (x0, x1) => { const s = solid(g), [r, i] = rings(x0, TW, x1, D - TW, 1, 1.4); put(s, prism(P, front, r, i, 0, H)); };
  const rim = boards(0, 0, W, D, true);
  cage(0); cage(1);
  pad(TW, MID);
  cage(2);
  pad(MID + TW, W - TW);
  cage(3); cage(4);
  rim();

  const a = spring(REST[0]), gx = spring(REST[1]), gy = spring(REST[2]);
  const at = (x, y, A, X, Y) => Math.max(0, A + X * (x - CX) / CX + Y * (y - CY) / CY);
  let last = "";
  function draw() {
    const key = [a.x, gx.x, gy.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const q = (x, y, z) => P(x, y, z + at(x, y, a.x, gx.x, gy.x)), h = 3;
    RUNS.forEach(([x0, y0, x1, y1], k) => {
      const alongX = x0 !== x1, len = alongX ? x1 - x0 : y1 - y0, n = Math.round(len / 11), far = k < 2 ? -h : h;
      const pt = (m, s, z) => (alongX ? q(x0 + m, y0 + s, z) : q(x0 + s, y0 + m, z));
      let bars = "", ties = "";
      // the outer bars run to the cage's outer corners, the inner ones stop at its inner corners
      for (const s of [-h, h]) for (const z of [Z0, Z1]) { const e = k === 2 ? 0 : s === far ? h : -h; bars += seg(pt(-e, s, z), pt(len + e, s, z)); }
      for (let j = 1; j < n; j++) ties += poly([[-h, Z0], [h, Z0], [h, Z1], [-h, Z1]].map(([s, z]) => pt(j * len / n, s, z)));
      cages[k].bars.setAttribute("d", bars); cages[k].ties.setAttribute("d", ties);
    });
  }
  const B = register(stage, (dt) => {
    const m = [a, gx, gy].map((s) => stepS(s, dt)).some(Boolean);
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let k = FAV, text = "rest";
    const [x, y] = p ? unproj(C, p[0], p[1], H) : [NaN, NaN];
    if (p && x > -16 && x < W + 16 && y > -16 && y < D + 16) {
      const px = clamp(x, 0, W), py = clamp(y, 0, D);
      a.t = lift; gx.t = lift * 0.2 * (px - CX) / CX; gy.t = lift * 0.2 * (py - CY) / CY;
      const d = RUNS.map(([x0, y0, x1, y1]) => Math.hypot(px - clamp(px, x0, x1), py - clamp(py, y0, y1)));
      k = d.indexOf(Math.min(...d));
      text = Math.round(at(px, py, a.t, gx.t, gy.t) * 5) + " cm";
    } else { a.t = REST[0]; gx.t = REST[1]; gy.t = REST[2]; }
    cages.forEach((c, j) => { c.bars.classList.toggle("hi", j === k); c.ties.classList.toggle("hi", j === k); });
    read.textContent = text;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "foundation",
  means: "A house's strip footing: the rebar cage lifts out of its formwork, highest at the corner nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 28, 32],
  tour: [[179, 130], [262, 220], [130, 200], null],
  mount,
});
