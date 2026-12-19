/**
 * Sign contract: an agreement squared up on a desk blotter, a bottle of ink
 * beside it and a fountain pen on the line. The pointer's place along the
 * line is how far the signature has got: the pen travels there and the ink
 * runs behind its nib. At rest most of the name is written, bright. The
 * slider is how tall the hand writes.
 *
 * The pattern: one continuous number on a spring; the hit is on the paper's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = -30, Z = 30, LINE = 33, PZ = 2.4, REST = 0.8, N = 220;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tall = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-52, -56, -5], [64, 54, -5], [64, -56, -5], [-52, 54, -5], [10, 30, 92]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rings(x0, y0, x1, y1, r, 0.5)[0], z));

  // the blotter: a pad with a leather band down each end
  box(-52, -56, 64, 54, -5, 0, 5, 1.6);
  line(seg(P(-42, -55, 0), P(-42, 53, 0)) + seg(P(54, -55, 0), P(54, 53, 0)));
  // the agreement: a few sheets, a heading, clauses, and the line to sign on
  box(-37, -49, 37, 48, 0, 1.2, 1.5, 0.6);
  box(-36, -50, 38, 47, 1.2, PZ, 1.5, 1);
  line(flat(-28, -42, 8, -36, 1.5, PZ), "nf");
  let d = "";
  [[-28, 28], [-28, 30], [-28, 14], null, [-28, 30], [-28, 24], [-28, 29], [-28, 4]].forEach((r, i) => { if (r) d += seg(P(r[0], -28 + i * 5.6, PZ), P(r[1], -28 + i * 5.6, PZ)); });
  line(d);
  line(seg(P(A - 1, LINE + 5, PZ), P(Z + 1, LINE + 5, PZ)), "nf");
  // the ink bottle: shouldered glass and a round cap, on the far band
  box(42, -50, 60, -32, 0, 13, 5, 1.6);
  const ring = (r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + 51, v: q.v - 41 }));
  put(solid(g), prism(P, front, ring(6.5), ring(5.4), 13, 21));

  const ink = line("", "nf"), pen = mk("g", {}, g);
  const part = (cls) => mk("path", { class: cls }, pen);
  const barrel = part("sil"), band = part("nf lo"), grip = part("sil"), nib = part("sil"), slit = part("nf lo");

  /** The hand: loops that start tall and settle into a run, with a last flourish. */
  function hand(t) {
    const h = tall * (t < 0.2 ? 17 : t < 0.8 ? 9 : 6 + 30 * (t - 0.8)), w = t * Math.PI * 2 * 7.5;
    return [A + 3 + (Z - A - 6) * t + 2.6 * Math.sin(w), LINE + 3 - h * (0.5 - 0.5 * Math.cos(w))];
  }
  const D = (() => { const v = [0.5, 0.06, 0.86], n = Math.hypot(...v); return v.map((x) => x / n); })();
  const U = (() => { const n = Math.hypot(D[1], D[0]); return [D[1] / n, -D[0] / n, 0]; })();
  const V = [U[1] * D[2] - U[2] * D[1], U[2] * D[0] - U[0] * D[2], U[0] * D[1] - U[1] * D[0]];
  function drawPen(tip) {
    const at = (l, r) => circ(r, 24).map((q) => P(...[0, 1, 2].map((j) => tip[j] + D[j] * l + q.u * U[j] + q.v * V[j])));
    const mid = (l) => P(...tip.map((x, j) => x + D[j] * l));
    nib.setAttribute("d", poly(hull([mid(0)].concat(at(12, 4.6), at(17, 4)))));
    slit.setAttribute("d", seg(mid(1), mid(10)));
    grip.setAttribute("d", poly(hull(at(16, 4.2).concat(at(34, 5.6)))));
    barrel.setAttribute("d", poly(hull(at(33, 7.2).concat(at(84, 6.8), at(97, 4.6)))));
    band.setAttribute("d", open(at(38, 7.2).slice(0, 13)) + open(at(41, 7.2).slice(0, 13)) + open(at(84, 6.8).slice(0, 13)));
  }
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const t = clamp(sp.x, 0, 1);
    if (t === last) return;
    last = t;
    const pts = [], m = Math.max(1, Math.round(N * t));
    for (let i = 0; i <= m; i++) pts.push(P(...hand((t * i) / m), PZ));
    ink.setAttribute("d", open(pts));
    drawPen([...hand(t), PZ]);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = REST;
    if (p) { const [x] = unproj(C, p[0], p[1], PZ); sp.t = clamp((x - A) / (Z - A), 0.02, 1); }
    read.textContent = p ? (sp.t * 9).toFixed(1) + " cm" : "rest";
    B.wake();
  }
  ink.classList.add("hi");
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tall = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "signcontract",
  means: "An agreement on a desk blotter: the fountain pen follows the pointer along the line, and the signature runs behind it.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.3],
  tour: [[110, 200], [150, 220], [190, 240], null],
  mount,
});
