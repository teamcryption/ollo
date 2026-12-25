/**
 * Cutting table: a tailor's table on four legs with a low shelf, a length of
 * cloth across its top and a paper pattern laid on the cloth. A pair of
 * shears follows the pattern's edge: the line already cut is solid, the line
 * still to cut is dashed. The pointer's direction from the pattern's middle
 * says how far round the shears have gone. At rest they are a third of the
 * way round, bright. The slider is how quickly the shears follow.
 *
 * The pattern: a continuous aim on a spring; the hit is on the table's top
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 31, CZ = TOP + 1.2, REST = 0.36, CX = -6, CY = 0;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-60, -36, 0], [60, 36, 0], [60, -36, 0], [-60, 36, 0], [-60, -36, TOP + 4], [60, -36, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the table: back leg, shelf, side legs, front leg, then the top
  const leg = (x, y) => { const [r, i] = rings(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.5); put(solid(g), prism(P, front, r, i, 0, TOP - 4)); };
  leg(-55, -31);
  const [sr, si] = rings(-52, -28, 52, 28, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 8, 10));
  leg(-55, 31); leg(55, -31); leg(55, 31);
  const [tr, ti] = rings(-60, -36, 60, 36, 4, 1.6);
  put(solid(g), prism(P, front, tr, ti, TOP - 4, TOP));
  // the cloth, a thin layer short of the edges, its far end rolled
  const [cr, ci] = rings(-50, -30, 48, 30, 2.5, 1.2);
  put(solid(g), prism(P, front, cr, ci, TOP, CZ));
  const [rr, ri] = rings(-56, -31, -49, 31, 3.4, 1.2);
  put(solid(g), prism(P, front, rr, ri, TOP, TOP + 6));

  // the paper pattern: a bodice-like outline; its edge is the cut line
  const pts = fillet([[-36, -20], [6, -22], [22, -8], [26, 6], [16, 21], [-34, 19]], [6, 6, 5, 6, 6, 6], 6);
  mk("path", { class: "nf lo", d: open(fillet([[-30, -14], [2, -16], [14, -6], [18, 5], [10, 15], [-28, 13]], [5, 5, 4, 5, 5, 5], 6).map(([x, y]) => P(x, y, CZ)).concat([P(-30, -14 + 0.1, CZ)])) }, g);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[cum.length - 1];
  function at(t) {
    const d = (((t % 1) + 1) % 1) * L;
    let i = 0;
    while (i < pts.length - 1 && cum[i + 1] < d) i++;
    const a = pts[i], b = pts[(i + 1) % pts.length], f = (d - cum[i]) / (cum[i + 1] - cum[i] || 1);
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, a: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
  }
  const todo = mk("path", { class: "nf dash" }, g), done = mk("path", { class: "nf sil" }, g);
  // the shears: two blades crossing at a pivot, two finger loops behind
  const shears = mk("g", {}, g);
  const bladeA = solid(shears), bladeB = solid(shears), loopA = solid(shears), loopB = solid(shears);
  [bladeA, bladeB].forEach((b) => b.sil.classList.add("hi"));
  const BL = rings(-2, -0.9, 17, 0.9, 0.9, 0.3), LP = [circ(3.4, 20), circ(1.9, 20)];

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const s = at(t), tt = clamp(t, 0, 1);
    const cut = [], rest = [];
    const n = 90;
    for (let k = 0; k <= n; k++) { const q = at(k / n); (k / n <= tt ? cut : rest).push(P(q.x, q.y, CZ)); }
    cut.push(P(s.x, s.y, CZ)); rest.unshift(P(s.x, s.y, CZ));
    done.setAttribute("d", cut.length > 1 ? open(cut) : "");
    todo.setAttribute("d", rest.length > 1 ? open(rest) : "");
    const o = 0.16;
    put(bladeA, prism(P, front, turn(BL[0], s.a - o, s.x, s.y), turn(BL[1], s.a - o, s.x, s.y), CZ + 0.4, CZ + 1.4));
    put(bladeB, prism(P, front, turn(BL[0], s.a + o, s.x, s.y), turn(BL[1], s.a + o, s.x, s.y), CZ + 1.6, CZ + 2.6));
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    [[loopA, 1], [loopB, -1]].forEach(([lp, side]) => {
      const lx = s.x - 7 * ca - side * 3.6 * sa, ly = s.y - 7 * sa + side * 3.6 * ca;
      put(lp, prism(P, front, turn(LP[0], 0, lx, ly), turn(LP[1], 0, lx, ly), CZ + 0.8 + (side > 0 ? 0 : 1.2), CZ + 2 + (side > 0 ? 0 : 1.2)));
    });
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : Math.round(t * L * 0.6) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      if (Math.abs(x) > 64 || Math.abs(y) > 40) return aim(null);
      const a0 = Math.atan2(pts[0][1] - CY, pts[0][0] - CX);
      let f = (Math.atan2(y - CY, x - CX) - a0) / (Math.PI * 2);
      f = ((f % 1) + 1) % 1;
      aim(clamp(f, 0.02, 0.98));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cuttingtable",
  means: "A tailor's cutting table: shears follow the paper pattern's edge round the cloth, cut line solid behind them, dashed ahead.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[178, 128], [215, 170], [150, 160], null],
  mount,
});
