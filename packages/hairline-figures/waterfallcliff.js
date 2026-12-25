/**
 * Waterfall: a river crosses a craggy cliff top, falls over its face into a
 * plunge pool and runs out under a footbridge. The nearer the pointer comes
 * to the falls, the wider the sheet of water, its river and its pool. At rest
 * the falls are slim and bright. The slider is the widest they may run.
 *
 * The pattern: one continuous width on a spring; the hit is the pointer's
 * distance from the middle of the falls, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 136, FX = 68, FY = 50, H = 82, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[0, 0, H + 14], [W, W, -8], [W, 0, -8], [0, W, -8]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(0, 0, W, W, 8, 8), rrect(2, 2, W - 2, W - 2, 6, 8), -8, 0));

  // a crag: a cut-cornered block, its top face, and cracks down its two sides
  function crag(x0, y0, x1, y1, z, c, cracks) {
    const pts = (i) => fillet([[x0 + i, y0 + i], [x1 - i, y0 + i], [x1 - i, y1 - c - i * 0.4], [x1 - c - i * 0.4, y1 - i], [x0 + i, y1 - i]], [2, 2, 2, 2, 2]);
    path(poly(hull([...pts(-1.5).map(([x, y]) => P(Math.max(1, x), Math.max(1, y), 0)), ...pts(0).map(([x, y]) => P(x, y, z))])), "sil");
    path(poly(pts(1.6).map(([x, y]) => P(x, y, z))), "nf lo");
    path(cracks.map((k) => open(k.map(([s, u, h]) => (s ? P(x1 + 0.4, u, h) : P(u, y1 + 0.4, h))))).join(""), "nf lo");
  }
  function pine(x, y, z, h) {
    const [a, b] = P(x, y, z), w = h * 0.3;
    path(`M${a - 1.2} ${b}V${b - h * 0.3}h2.4V${b}Z`, "");
    for (let i = 0; i < 3; i++) { const y0 = b - h * (0.16 + i * 0.24), k = w * (1 - i * 0.24), t = y0 - h * 0.38; path(`M${a} ${t}L${a + k} ${y0}Q${a} ${y0 + k * 0.5} ${a - k} ${y0}Z`, "sil"); }
  }
  // the far crag, the one the river crosses, and the near crag, stepping down
  crag(2, 2, 38, 58, H + 10, 1, [[[0, 10, 92], [0, 13, 70], [0, 9, 52], [0, 12, 20]]]);
  pine(13, 17, H + 10, 34);
  pine(13, 38, H + 10, 27);
  crag(34, 2, 104, FY, H, 1, [[[0, 41, 70], [0, 43, 46], [0, 40, 22]], [[0, 98, 78], [0, 96, 52], [0, 99, 26]]]);
  const river = path("", "nf"), sheet = path("", "sil hi"), streak = path("", "nf lo");
  crag(101, 2, 130, 56, H - 24, 10, [[[0, 108, 52], [0, 111, 34], [0, 107, 14]], [[1, 14, 56], [1, 17, 38], [1, 13, 12]]]);
  pine(114, 16, H - 24, 30);
  pine(122, 36, H - 24, 23);

  const pool = path("", "sil"), ring = path("", "nf lo"), stream = path("", ""), flow = path("", "nf lo"), foam = path("", "");
  // the footbridge: an arched deck with its posts and rails, along x
  const BX0 = 36, BX1 = 100, BY = 112, arch = (x) => 1 + 13 * Math.sin((Math.PI * (x - BX0)) / (BX1 - BX0)), N = 12;
  const line = (y, dz) => Array.from({ length: N * 2 + 1 }, (_, i) => { const x = lerp(BX0, BX1, i / (N * 2)); return P(x, y, arch(x) + dz); });
  const bridge = mk("g", {}, g), posts = (y) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const x = lerp(BX0, BX1, t); return seg(P(x, y, arch(x)), P(x, y, arch(x) + 10)); }).join("");
  path(open(line(BY - 6, 10)) + posts(BY - 6), "nf", bridge);
  path(poly([...line(BY - 6, 0), ...line(BY + 6, 0).reverse()]), "", bridge);
  path(poly([...line(BY + 6, 0), ...line(BY + 6, -3.4).reverse()]), "sil", bridge);
  path(Array.from({ length: N - 1 }, (_, i) => { const x = lerp(BX0, BX1, (i + 1) / N); return seg(P(x, BY - 6, arch(x)), P(x, BY + 6, arch(x))); }).join(""), "nf lo", bridge);
  path(open(line(BY + 6, 10)) + posts(BY + 6), "nf", bridge);
  // boulders by the pool
  for (const [x, y, r] of [[10, 74, 7], [17, 84, 4.5], [124, 72, 7], [127, 84, 4.5]]) { const [a, b] = P(x, y, 0), k = r * 1.5; path(`M${a - k} ${b}Q${a - k} ${b - k * 0.9} ${a - k * 0.2} ${b - k}Q${a + k * 0.9} ${b - k * 0.9} ${a + k} ${b}Q${a} ${b + k * 0.6} ${a - k} ${b}Z`, "sil"); path(`M${a - k * 0.2} ${b - k}Q${a + k * 0.2} ${b - k * 0.5} ${a} ${b + k * 0.2}`, "nf lo"); }

  pine(118, 116, 0, 30);

  const A = spring(REST);
  let last = NaN;
  const lip = (x, t) => P(x, FY + 5 * Math.sin((Math.min(1, t * 5) * Math.PI) / 2) + 1.5 * t, H * (1 - t * t * 0.35 - t * 0.65));
  function draw(w) {
    if (Math.abs(w - last) < 0.02) return;
    last = w;
    const a = FX - w / 2, b = FX + w / 2, T = Array.from({ length: 13 }, (_, i) => i / 12);
    river.setAttribute("d", open([P(FX - 8 - w * 0.3, 2, H), P(a - 2, 22, H), P(a, FY, H)]) + open([P(FX - 8 + w * 0.3, 2, H), P(b - 3, 22, H), P(b, FY, H)]));
    sheet.setAttribute("d", poly([...T.map((t) => lip(a, t)), ...T.map((t) => lip(b + 2 * t, t)).reverse()]));
    let d = "";
    const n = Math.max(2, Math.round(w / 6));
    for (let i = 1; i < n; i++) { const x = a + (w * i) / n, s = (i * 0.37) % 0.3; d += open(T.filter((t) => t >= s && t <= s + 0.62).map((t) => lip(x, t))); }
    streak.setAttribute("d", d);
    const rx = 15 + w * 0.52, ry = 13 + w * 0.12, el = (k) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return P(FX + Math.cos(t) * rx * k, 74 + Math.sin(t) * ry * k, 0); });
    pool.setAttribute("d", poly(el(1)));
    ring.setAttribute("d", poly(el(0.78)));
    const s = 5 + w * 0.24, bank = (q) => [84, 94, 108, 122, W - 1].map((y, i) => P(FX + q * (s + (i === 0 ? 3 : 0)) + [0, 1, 4, 2, 0][i], y, 0));
    stream.setAttribute("d", open([...bank(-1)]) + "L" + bank(1).reverse().map((p) => p.join(" ")).join("L"));
    flow.setAttribute("d", [[-0.4, 90, 104], [0.35, 94, 108], [0, 118, 130]].map(([u, y0, y1]) => seg(P(FX + u * s + 2, y0, 0), P(FX + u * s + 2, y1, 0))).join(""));
    // the foam where the sheet lands: one scalloped line
    const m = Math.max(3, Math.round(w / 7)), q = Array.from({ length: m + 1 }, (_, i) => P(a - 3 + ((w + 8) * i) / m, FY + 7, 0));
    let f = `M${q[0]}`;
    for (let i = 0; i < m; i++) f += `A5 5 0 0 1 ${q[i + 1]}`;
    foam.setAttribute("d", f + q.slice().reverse().map((p, i) => (i ? `A7 6 0 0 1 ${p}` : "")).join("") + "Z");
  }

  const B = register(stage, (dt) => { const m = stepS(A, dt); draw(A.x); return m; });
  bag.add(B.unregister);
  const mid = P(FX, FY, H * 0.45);
  let over = null;
  function aim() {
    if (!over) { A.t = REST; read.textContent = "rest"; }
    else { A.t = lerp(wide, 24, clamp((Math.hypot(over[0] - mid[0], (over[1] - mid[1]) * 0.8) - 14) / 110, 0, 1)); read.textContent = `${Math.round(A.t)} m`; }
    B.wake();
  }
  draw(REST);
  aim();
  bag.add(pointer(stage, { move: (p) => { over = p; aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "waterfallcliff",
  means: "A waterfall over a cliff into a plunge pool with a footbridge: the sheet of water widens as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [36, 52, 58],
  tour: [[218, 160], [300, 190], [130, 200], null],
  mount,
});
