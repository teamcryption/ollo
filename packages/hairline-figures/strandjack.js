/**
 * Strand jack: two lattice towers on a pad, each with a cantilever head and
 * a strand jack over the end of a long girder hung between them on cables.
 * The pointer's height is where the girder should be: both ends climb their
 * cables to it on springs, the end nearer the pointer a little ahead. At rest
 * the girder hangs part way up, one end higher. The slider is that lead.
 *
 * The pattern: a continuous lift (a spring per end); the hit is the pointer's
 * screen height against the towers' fixed column, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 96, TW = 12, G0 = 18, G1 = 102, GW = 5, GH = 8, HMAX = 72, REST = [16, 34];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lead = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-6, -10, -3], [126, 10, -3], [126, -10, -3], [-6, 10, -3], [0, 0, H + 15], [120, 0, H + 15]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(-6, -10, 126, 10, -3, 0, 4, 2);
  // a lattice tower: its solid, then a zigzag of bracing on the two faces that face the viewer
  function tower(x0) {
    box(x0, -TW / 2, x0 + TW, TW / 2, 0, H, 1.2, 0.8);
    const fx = [], fy = [];
    for (let i = 0; i <= 8; i++) {
      const z = (i / 8) * (H - 2), o = i % 2 ? 1.2 : TW - 1.2;
      fx.push(P(x0 + TW, o - TW / 2, z));
      fy.push(P(x0 + o, TW / 2, z));
    }
    mk("path", { d: open(fx) + open(fy), class: "nf lo" }, g);
  }
  function head(x0, x1, jx) {
    box(x0, -5, x1, 5, H, H + 4, 1.2, 0.8);
    box(jx - 5, -4, jx + 5, 4, H + 4, H + 13, 1.5, 1);
  }
  const CX = [G0 + 3, G1 - 3];
  tower(0);
  const girder = mk("path", { class: "sil hi" }, g), gcr = mk("path", { class: "nf lo" }, g);
  const cable0 = mk("path", { class: "nf" }, g);
  head(0, 26, CX[0]);
  const cable1 = mk("path", { class: "nf" }, g);
  tower(120 - TW);
  head(94, 120, CX[1]);

  const [gr, gi] = rings(G0, -GW, G1, GW, 1.5, 1);
  const hA = spring(REST[0]), hB = spring(REST[1]);
  let last = "";
  function draw() {
    const key = hA.x.toFixed(2) + "," + hB.x.toFixed(2);
    if (key === last) return;
    last = key;
    const zAt = (u) => lerp(hA.x, hB.x, (u - G0) / (G1 - G0));
    const lo = gr.map((q) => P(q.u, q.v, zAt(q.u))), hi = gr.map((q) => P(q.u, q.v, zAt(q.u) + GH));
    girder.setAttribute("d", poly(hull(lo.concat(hi))));
    const flange = [P(G0 + 1, GW, zAt(G0) + GH - 2.5), P(G1 - 1, GW, zAt(G1) + GH - 2.5)];
    gcr.setAttribute("d", open(run(gi, front).map((q) => P(q.u, q.v, zAt(q.u) + GH - 1))) + seg(...flange));
    const ca = (x) => seg(P(x, -2, zAt(x) + GH), P(x, -2, H)) + seg(P(x, 2, zAt(x) + GH), P(x, 2, H));
    cable0.setAttribute("d", ca(CX[0]));
    cable1.setAttribute("d", ca(CX[1]));
  }

  const B = register(stage, (dt) => { const a = stepS(hA, dt), b = stepS(hB, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const base = P(60, 0, 0), up = base[1] - P(60, 0, 1)[1], xa = P(0, 0, 0)[0], xb = P(120, 0, 0)[0], top = P(60, 0, H + 14)[1];
  function aim(p) {
    if (p && (p[0] < xa - 12 || p[0] > xb + 12 || p[1] < top - 10 || p[1] > base[1] + 30)) p = null;
    if (!p) { hA.t = REST[0]; hB.t = REST[1]; read.textContent = "rest"; B.wake(); return; }
    const L = (base[1] - p[1]) / up - GH / 2, f = clamp((p[0] - xa) / (xb - xa), 0, 1), d = lead * (0.5 - f);
    hA.t = clamp(L + d, 0, HMAX);
    hB.t = clamp(L - d, 0, HMAX);
    read.textContent = Math.round((hA.t + hB.t) / 6) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { lead = v; }, destroy: bag.dispose };
}

hairline({
  name: "strandjack",
  means: "Two lattice towers with strand jacks on top: the girder between them climbs its cables to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0, 14, 28],
  tour: [[200, 150], [128, 220], [287, 122], null],
  mount,
});
