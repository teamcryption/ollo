/**
 * Bubble pipe: a round bowl on a long stem with a flared mouthpiece, a soap
 * bubble swelling from the bowl's mouth. The pointer is where the bubble
 * reaches: it swells toward it on springs, growing and leaning that way, and
 * the read-out is its width. The bubble is drawn without fill, so the rim
 * shows through it, as it would. At rest a small bubble leans back, bright.
 * The slider is the largest bubble.
 *
 * The pattern: a continuous answer (terrain's spring) on three numbers; the
 * hit is on a fixed plane at the bubble's height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 12, BZ = 22, REST = [-4, 3, 14], ZH = 34;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rmax = value;
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-62, 0, 30], [BR, BR, 0], [BR, -BR, 0], [-BR, BR, 0], [0, 0, BZ + 60], [-30, 30, BZ + 30], [30, -30, BZ + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A tube from a to b, radius r0 at a and r1 at b. */
  function tube(a, b, r0, r1, cls) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map((v) => v / n);
    const e1 = [u[1], -u[0], 0], m = Math.hypot(...e1);
    e1.forEach((v, i) => { e1[i] = v / m; });
    const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
    const ring = (c, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * e1[j] + Math.sin(t) * e2[j]); return P(q(0), q(1), q(2)); });
    const A = ring(a, r0), B = ring(b, r1);
    mk("path", { d: poly(hull(A.concat(B))), class: cls }, g);
    return A;
  }
  // stem first (it runs away from the viewer), then the bowl over its root
  const mouth = tube([-62, 0, 30], [-53, 0, 28.6], 4.2, 3, "sil");
  mk("path", { d: poly(mouth), class: "nf lo" }, g);
  tube([-53, 0, 28.6], [-8, 0, 12], 3, 3.4, "sil");
  tube([-14, 0, 13.6], [-9, 0, 12.2], 4.4, 4.4, "sil");
  put(solid(g), prism(P, front, disc(0, 0, BR - 2, 40), disc(0, 0, BR - 3.4, 40), 0, 2));
  const bowl = [];
  for (const [r, z] of [[BR - 3, 2], [BR, 8], [BR, BZ]]) bowl.push(...disc(0, 0, r, 40).map((q) => P(q.u, q.v, z)));
  mk("path", { d: poly(hull(bowl)), class: "sil" }, g);
  mk("path", { d: poly(disc(0, 0, BR - 1.6, 40).map((q) => P(q.u, q.v, BZ))), class: "nf lo" }, g);
  const film = mk("path", { class: "nf lo" }, g), bub = mk("path", { class: "nf sil hi" }, g), glint = mk("path", { class: "nf lo" }, g);

  const sx = spring(REST[0]), sy = spring(REST[1]), sr = spring(REST[2]);
  let last = "";
  function draw() {
    const key = [sx.x, sy.x, sr.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const r = sr.x, cz = BZ + r * 0.92, pts = [];
    for (let i = -6; i <= 6; i++) {
      const t = (i / 6) * (Math.PI / 2);
      pts.push(...disc(sx.x, sy.x, r * Math.cos(t), 36).map((q) => P(q.u, q.v, cz + r * Math.sin(t))));
    }
    bub.setAttribute("d", poly(hull(pts)));
    film.setAttribute("d", poly(disc(sx.x * 0.15, sy.x * 0.15, Math.min(BR - 1.6, r * 0.4), 28).map((q) => P(q.u, q.v, BZ + 0.6))));
    const gl = [];
    for (let i = 0; i <= 8; i++) { const a = 1.9 + i * 0.12; gl.push(P(sx.x - r * 0.62 * Math.cos(a) * 0.3, sy.x + r * 0.62 * Math.cos(a), cz + r * 0.62 * Math.sin(a))); }
    glint.setAttribute("d", open(gl));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(sr, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function set(p) {
    let tgt = REST, over = false;
    if (p) {
      const [ux, uy] = unproj(C, p[0], p[1], BZ + ZH), d = Math.hypot(ux, uy);
      if (d < 110) {
        over = true;
        const r = clamp(d * 0.45, 8, rmax), k = d > 0.01 ? (r * 0.5) / d : 0;
        tgt = [ux * k, uy * k, r];
      }
    }
    [sx.t, sy.t, sr.t] = tgt;
    read.textContent = over ? `${(tgt[2] * 0.2).toFixed(1)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { rmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "bubblepipe",
  means: "A bubble pipe: a soap bubble swells from the bowl toward the pointer, growing and leaning that way.",
  rules: [1, 3, 5, 8],
  range: [14, 24, 30],
  tour: [[180, 212], [247, 156], [190, 90], null],
  mount,
});
