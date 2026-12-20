/**
 * Food court: four kiosks in two rows round shared tables, a tree where the
 * rows meet, and on each roof what the kiosk sells: a noodle bowl, a burger,
 * an ice cream, a drink. The shutter nearest the pointer rolls up over its
 * counter and its sign rises on a post, the others less with distance along the ring. At rest one shutter
 * is half up, bright. The slider is how far they open.
 *
 * The pattern: a falloff along a ring, picked from the resting shutters.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, pts, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, q, r = 2) => poly(fillet(q.map((c) => M(c[0], c[1])), q.map(() => r), 5));
  const path = (M, q) => open(q.map((c) => M(c[0], c[1])));
  const ball = (p, c, r, cls = "sil") => line(p, poly(circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => disc(x, y, r, 32).map((q) => P(q.u, q.v, z))))), cls);
  return { P, up, front, g, X, Y, Z, line, rect, oval, shape, path, ball, box, cyl, turn };
}

/** Springs per part; rule(point or null, reach) says which part is chosen, every target, and the read-out. */
function live({ stage, svg, read }, value, parts, rule) {
  const bag = disposer();
  let reach = value, last = null;
  const rest = rule(null, value).to;
  parts.forEach((q, i) => { q.s = rest[i].map((v) => spring(v)); });
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      for (const s of q.s) if (stepS(s, dt)) m = true;
      const at = q.s.map((s) => s.x), key = at.join();
      if (key !== q.was) { q.was = key; q.draw(...at); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const { act, to, word } = rule(p, reach);
    parts.forEach((q, i) => {
      q.s.forEach((s, j) => { s.t = to[i][j]; });
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = word;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const L = 144, A = [[92, 138], [38, 84]], DP = 30, HT = 40, ZB = 14, ZH = 35, RISE = 20, FAV = 1, REST = [0.12, 0.62, 0.3, 0];

function mount({ stage, svg, read }, value) {
  const S = 1.5, { P, up, front, g: base, Z, line, box, cyl, ball, turn } = kit(svg, S, [[0, L, -4], [L, 0, -4], [L - 8, L - 8, -4], [17, 115, 78], [115, 17, 80]], 188);
  let g = base;
  const foot = fillet([[0, 0], [L, 0], [L, L], [0, L]], [10, 10, 60, 10], 14).map(([u, v]) => Z(0)(u, v));
  line(g, poly(hull(foot.concat(foot.map(([u, v]) => [u, v + 5])))), "sil");
  line(g, poly(fillet([[2.4, 2.4], [L - 2.4, 2.4], [L - 2.4, L - 2.4], [2.4, L - 2.4]], [8, 8, 58, 8], 14).map(([u, v]) => Z(0)(u, v))));

  // a tree in the corner where the two rows meet
  cyl(g, 17, 17, 9, 0, 9, 1.4); cyl(g, 17, 17, 1.4, 9, 24, 0);
  turn(g, 17, 17, [[8, 22], [11, 26], [12.6, 31], [12.8, 36], [11.6, 41], [9, 46], [5, 49.5], [2, 50.5]]);

  // what each kiosk sells, standing on its roof
  const signs = [
    (x, y, z) => { turn(g, x, y, [[5, z], [9, z + 4], [11, z + 9]]); line(g, poly(disc(x, y, 9.6, 32).map((q) => P(q.u, q.v, z + 9))) + [0, 1, 2].map((i) => poly(disc(x - 2 + i * 2.6, y + 2 - i * 2, 3.4, 20).map((q) => P(q.u, q.v, z + 9)))).join("")); line(g, [0, 2].map((d) => seg(P(x - 4 + d, y - 2, z + 10), P(x + 5 + d, y - 9, z + 20))).join(""), "nf"); },
    (x, y, z) => { turn(g, x, y, [[8, z], [8.8, z + 3]]); turn(g, x, y, [[9.8, z + 3], [9.8, z + 6]]); turn(g, x, y, [[10.6, z + 6], [10.6, z + 7]]); turn(g, x, y, [[9, z + 7.4], [9, z + 9.4], [7, z + 13], [3, z + 14.6]]); },
    (x, y, z) => { turn(g, x, y, [[3.5, z], [8, z + 11]]); const c = P(x, y, z + 11); for (const [u, v] of [[-4.4, 3], [4.4, 3], [0, 8.6]]) ball(g, [c[0] + u * S, c[1] - v * S], 5.2); turn(g, x, y, [[8.6, z + 9.4], [8.6, z + 11.4]]); },
    (x, y, z) => { turn(g, x, y, [[5, z], [7, z + 14]]); turn(g, x, y, [[8, z + 14], [8, z + 16]]); turn(g, x, y, [[6.6, z + 16], [5.6, z + 19], [2.6, z + 20.4]]); line(g, seg(P(x, y, z + 20), P(x + 3, y - 3, z + 27)), "nf"); },
  ];
  // a kiosk by its place along the row; on the left row the plan is mirrored
  const parts = [null, null, null, null];
  for (const [k, side, [a0, a1]] of [[1, 0, A[1]], [2, 1, A[1]], [0, 0, A[0]], [3, 1, A[0]]]) {
    const Q = side ? (a, b, z) => P(a, b, z) : (a, b, z) => P(b, a, z), F = (a, z) => Q(a, DP, z), mid = (a0 + a1) / 2;
    const bx = (a, b, c, d, z0, z1, r, i) => (side ? box(g, a, b, c, d, z0, z1, r, i) : box(g, b, a, d, c, z0, z1, r, i));
    const panel = (u0, v0, u1, v1, r) => poly(rrect(u0, v0, u1, v1, r, 4).map((q) => F(q.u, q.v)));
    bx(a0, 4, a1, DP, 0, HT, 2, 1);
    line(g, panel(a0 + 4, 2.5, a1 - 4, 9, 1.2));
    line(g, panel(a0 + 4, ZB, a1 - 4, ZH, 1), "sil");
    line(g, seg(F(a0 + 4, 27), F(a1 - 4, 27)) + [0, 1, 2, 3].map((i) => panel(a0 + 8 + i * 8.4, 27, a0 + 13 + i * 8.4, 32, 1)).join(""));
    for (let i = 0; i < 3; i++) { const u = a0 + 12 + i * 11; cyl(g, side ? u : DP - 2, side ? DP - 2 : u, 3.6, ZB, ZB + 6, 0.9); }
    const blind = line(g, "", "sil"), slats = line(g, "");
    bx(a0 + 1, DP, a1 - 1, DP + 6, ZB - 3, ZB, 1.2, 0.7);
    bx(a0 - 2, 1, a1 + 2, DP + 4, HT - 4, HT + 1, 2, 1);
    const sx = side ? mid : 17, sy = side ? 17 : mid, post = cyl(base, sx, sy, 5, HT + 1, HT + 2), sign = mk("g", {}, base);
    g = sign;
    signs[k](sx, sy, HT + 2);
    g = base;
    parts[k] = {
      m: F(mid, 26), hi: [blind],
      draw(e) {
        put(post, prism(P, front, disc(sx, sy, 5), disc(sx, sy, 4.2), HT + 1, HT + 2 + e * RISE));
        sign.setAttribute("transform", `translate(0 ${(-e * RISE * up).toFixed(2)})`);
        const z = lerp(ZB + 0.4, ZH - 2.6, clamp(e, 0, 1)), n = Math.floor((ZH - z) / 2.9);
        blind.setAttribute("d", panel(a0 + 4, z, a1 - 4, ZH, 0.8));
        slats.setAttribute("d", Array.from({ length: n }, (_, i) => z + 2.2 + i * 2.9).filter((v) => v < ZH - 0.6).map((v) => seg(F(a0 + 5, v), F(a1 - 5, v))).join(""));
      },
    };
  }

  // the shared tables, each with its stools
  for (const [x, y] of [[60, 60], [104, 64], [64, 104], [102, 102]]) {
    const st = [0.35, 1.95, 3.5, 5.05].map((t) => [x + 16 * Math.cos(t), y + 16 * Math.sin(t)]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    const stool = ([u, v]) => { cyl(g, u, v, 1.2, 0, 7, 0); cyl(g, u, v, 4.4, 7, 9.4, 0.9); };
    st.filter(([u, v]) => u + v < x + y).forEach(stool);
    cyl(g, x, y, 5, 0, 1.2, 0.9); cyl(g, x, y, 1.5, 1, 13, 0); cyl(g, x, y, 10.5, 13, 15.4, 1.2);
    cyl(g, x - 3, y + 1, 2, 15.4, 20, 0.6); cyl(g, x + 4, y - 2, 3.4, 15.4, 16.6, 1);
    st.filter(([u, v]) => u + v >= x + y).forEach(stool);
  }

  const rule = (p, reach) => {
    if (!p) return { act: FAV, to: REST.map((v) => [v]), word: "rest" };
    const d = parts.map((q) => Math.hypot(q.m[0] - p[0], q.m[1] - p[1])), act = d.indexOf(Math.min(...d)), to = parts.map((_, k) => [reach * [1, 0.6, 0.3, 0.1][Math.abs(k - act)]]);
    return { act, to, word: Math.round(to[act][0] * 100) + "%" };
  };
  return live({ stage, svg, read }, value, parts, rule);
}

hairline({
  name: "foodcourt",
  means: "A food court of four kiosks round shared tables: the shutter nearest the pointer rolls up and its sign rises, the others less.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.95, 1],
  tour: [[110, 173], [233, 145], [290, 173], null],
  mount,
});
