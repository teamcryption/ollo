/**
 * Autopen: a desk with a sheet of paper, a signing machine in the far corner,
 * a column and a long arm holding a pen down to the sheet, a signature already
 * written. The pointer is where the pen should go: the arm swings and reaches
 * on springs and the pen trails a line of ink behind it. At rest the pen sits
 * at the end of its signature, the signature bright. The slider is the reach.
 *
 * The pattern: a continuous aim (spotlights), picked on the paper's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = (c, A, B, N, u, v, w) => [0, 1, 2].map((j) => c[j] + A[j] * u + B[j] * v + N[j] * w);
function slab(P, c, A, B, N, ha, hb, ht, r, e) {
  const o = rrect(-ha, -hb, ha, hb, r, 4), i = rrect(-ha + e, -hb + e, ha - e, hb - e, Math.max(0.3, r - e), 4), pts = [];
  for (const s of [-ht, ht]) for (const q of o) pts.push(P(...V(c, A, B, N, q.u, q.v, s)));
  return { sil: poly(hull(pts)), crease: poly(i.map((q) => P(...V(c, A, B, N, q.u, q.v, ht)))) };
}
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const COL = [-36, -30], AZ = 50, PZ = 5, SIG = [];
for (let i = 0; i <= 40; i++) { const t = i / 40; SIG.push([-6 + 34 * t, 14 + 5 * Math.sin(t * 15) * (1 - 0.5 * t) + 3 * t, PZ]); }
const REST = SIG[40];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-50, -42, 0], [50, 42, 0], [50, -42, 0], [-50, 42, 0], [COL[0], COL[1], AZ + 6], [40, 30, AZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dO, dI] = rings(-50, -42, 50, 42, 6, 2);
  put(solid(g), prism(P, front, dO, dI, 0, 4));
  const [pO, pI] = rings(-14, -16, 38, 36, 1.5, 1);
  put(solid(g), prism(P, front, pO, pI, 4, 4.6));
  const sig = mk("path", { d: open(SIG.map((q) => P(...q))), class: "nf" }, g);
  const ink = mk("path", { class: "nf lo" }, g);
  const [bO, bI] = rings(COL[0] - 10, COL[1] - 10, COL[0] + 10, COL[1] + 10, 4, 1.5);
  put(solid(g), prism(P, front, bO, bI, 4, 14));
  put(solid(g), prism(P, front, disc(...COL, 4.5), disc(...COL, 3), 14, AZ - 3));
  const arm = solid(g), tip = mk("path", { class: "nf" }, g), pen = solid(g);
  const px = spring(REST[0]), py = spring(REST[1]);
  let last = "", trail = [], over = null;

  function draw() {
    const key = px.x.toFixed(2) + "," + py.x.toFixed(2);
    if (key === last) return;
    last = key;
    const dx = px.x - COL[0], dy = py.x - COL[1], L = Math.hypot(dx, dy) || 1;
    const A = [dx / L, dy / L, 0], B = [-dy / L, dx / L, 0];
    put(arm, slab(P, [COL[0] + dx / 2, COL[1] + dy / 2, AZ], A, B, [0, 0, 1], L / 2 + 4, 3, 2, 2.5, 1));
    put(pen, prism(P, front, disc(px.x, py.x, 2.2), disc(px.x, py.x, 1.2), PZ + 5, AZ - 2));
    tip.setAttribute("d", seg(P(px.x, py.x, PZ + 5), P(px.x, py.x, PZ)));
    if (over) { trail.push(P(px.x, py.x, PZ)); if (trail.length > 80) trail.shift(); }
    ink.setAttribute("d", trail.length > 1 ? open(trail) : "");
  }

  const Lp = register(stage, (dt) => { const a = stepS(px, dt), b = stepS(py, dt); draw(); return a || b; });
  bag.add(Lp.unregister);

  function aim(w) {
    over = w;
    if (!w) trail = [];
    const [x, y] = w ? [REST[0] + amp * (w[0] - REST[0]), REST[1] + amp * (w[1] - REST[1])] : REST;
    px.t = clamp(x, -12, 36); py.t = clamp(y, -14, 34);
    read.textContent = w ? (Math.hypot(px.t - COL[0], py.t - COL[1]) / 4).toFixed(0) + " cm" : "rest";
    sig.classList.toggle("hi", !w);
    pen.sil.classList.toggle("hi", !!w);
    last = "";
    Lp.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], PZ); aim(Math.abs(w[0] - 12) < 50 && Math.abs(w[1] - 10) < 50 ? w : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "autopen",
  means: "An autopen signing machine: its arm swings and reaches so the pen inks a line toward the pointer on the sheet.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[208, 192], [135, 212], [271, 212], null],
  mount,
});
