/**
 * Cornett: the curved Renaissance horn, one gently bent tapering tube cut
 * with eight flat faces, a small acorn mouthpiece at its narrow end, a row of
 * finger holes along its back, and leather bands near each end. The pointer
 * says where to aim: the horn turns about its middle so its open end tips
 * toward the pointer, and the higher it points the higher its note; the hole
 * that sounds that note is bright. At rest it is raised a little, one hole
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the aim
 * is read from the pointer against a pivot that never moves.
 */
const {
  Cam, clamp, fit, open, poly, proj, fillet, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const L = 118, REST = 16, MAXA = 34, NH = 7, HZ = [262, 294, 330, 349, 392, 440, 494, 523];
const Q = Math.SQRT1_2, W = (u, z) => [u * Q, -u * Q, z];
const rad = (s) => 2.6 + 5.6 * (s / L);

function tube(pts, rs, f = 1) {
  const A = [], Bs = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    A.push([p[0] - (dy / n) * rs[i] * f, p[1] + (dx / n) * rs[i] * f]); Bs.push([p[0] + (dy / n) * rs[i] * f, p[1] - (dx / n) * rs[i] * f]);
  });
  return [A, Bs];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.6, Z0 = 60;
  const C = Cam(45, 0.5, S);
  const ends = [];
  for (const a of [-MAXA, MAXA]) for (const s of [0, L]) { const t = (a * Math.PI) / 180, u = (s - L / 2) * Math.cos(t), z = Z0 + (s - L / 2) * Math.sin(t); ends.push(W(u, z + 12), W(u, z - 12)); }
  fit(C, ends, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const body = mk("path", { class: "sil" }, g), faces = mk("path", { class: "nf lo" }, g), bands = mk("path", { class: "nf lo" }, g);
  const mouth = mk("ellipse", { class: "nf lo", rx: 1.6 }, g), cup = mk("ellipse", { class: "", rx: 3.4, ry: 3.4 }, g);
  const holes = Array.from({ length: NH }, () => mk("circle", { class: "dot off", r: 1.8 }, g));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", aimed = false;

  const M = 40, ss = Array.from({ length: M + 1 }, (_, i) => (i / M) * L);
  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const t = (sp.x * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t);
    // the local line: along the axis s, bowed by b(s) across it, then turned by t round the middle
    const at = (s, off = 0) => { const a = s - L / 2, b = 9 * Math.sin((Math.PI * s) / L) - 4 + off; return P(...W(a * c - b * sn, Z0 + a * sn + b * c)); };
    const pts = ss.map((s) => at(s)), rs = ss.map((s) => rad(s) * S);
    const [A, Bs] = tube(pts, rs), outl = A.concat(Bs.slice().reverse());
    body.setAttribute("d", poly(fillet(outl, outl.map(() => 0.8))));
    const [fa, fb] = tube(pts, rs, 0.42);
    faces.setAttribute("d", open(fa.slice(2, -1)) + open(fb.slice(2, -1)));
    const band = (i) => `M${A[i][0]},${A[i][1]}L${Bs[i][0]},${Bs[i][1]}`;
    bands.setAttribute("d", band(5) + band(7) + band(M - 3));
    const e = pts[M], ang = (Math.atan2(e[1] - pts[M - 1][1], e[0] - pts[M - 1][0]) * 180) / Math.PI;
    mouth.setAttribute("cx", e[0]); mouth.setAttribute("cy", e[1]); mouth.setAttribute("ry", rs[M]);
    mouth.setAttribute("transform", `rotate(${ang} ${e[0]} ${e[1]})`);
    const m = at(-2.5); cup.setAttribute("cx", m[0]); cup.setAttribute("cy", m[1]);
    holes.forEach((h, k) => { const p = at(48 + k * 7.5, -rad(48 + k * 7.5) * 0.5); h.setAttribute("cx", p[0]); h.setAttribute("cy", p[1]); });
  }

  function note() { return clamp(Math.round(((sp.t + MAXA) / (2 * MAXA)) * NH), 0, NH); }
  function mark() {
    const n = note(), lit = aimed ? n : 3;
    holes.forEach((h, k) => h.setAttribute("class", k === Math.min(lit, NH - 1) ? "dot" : k < lit ? "dot m" : "dot off"));
    read.textContent = aimed ? HZ[n] + " Hz" : "rest";
  }

  const B = register(stage, (dt) => { const a = stepS(sp, dt); draw(); return a; });
  bag.add(B.unregister);
  const piv = P(...W(0, Z0));
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - piv[0], dy = piv[1] - sy;
      aimed = Math.hypot(dx, dy) < 170;
      sp.t = aimed ? clamp((Math.atan2(dy, Math.max(dx, 40)) * 180) / Math.PI, -MAXA, MAXA) : REST;
      mark(); B.wake();
    },
    leave: () => { aimed = false; sp.t = REST; mark(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); mark();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cornett",
  means: "A cornett, the curved Renaissance horn: it tips its open end toward the pointer, and the higher it aims the higher its note.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 90], [320, 250], [330, 170], null],
  mount,
});
