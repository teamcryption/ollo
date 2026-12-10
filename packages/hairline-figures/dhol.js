/**
 * Dhol: a barrel drum lying on its side, rope tension zigzagging between its
 * two hoops, and the curved dagga stick held over the near head. The pointer
 * nearing the head swings the stick down until its hooked tip strikes the
 * skin. At rest the stick is raised and the near hoop is bright. The slider
 * is how quickly the stick follows (a stiffer or softer spring).
 *
 * The pattern: a continuous swing on a spring; the hit is the distance to the
 * head's fixed centre, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, open, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const S = 2.6, L = 30, ZC = 27, G = [68, 3, 62], REST = rad(-14);
function ring3(c, a, r, n = 24) {
  const h = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]];
  const lu = Math.hypot(...u); u = u.map((q) => q / lu);
  const v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + u[j] * c1 + v[j] * s1); });
}
// the stick in its own frame: a straight shaft, then a hook bending back toward level
const LOCAL = [];
for (let s = 0; s <= 36; s += 6) LOCAL.push([s, 0]);
for (let b = 1; b <= 4; b++) { const be = rad(b * 16); LOCAL.push([36 + 9 * Math.sin(be), 9 * (1 - Math.cos(be))]); }
const stickPts = (a) => LOCAL.map(([s, n]) => [G[0] - Math.cos(a) * s - Math.sin(a) * n, G[1], G[2] - Math.sin(a) * s + Math.cos(a) * n]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let STRIKE = rad(40);
  for (let d = 0; d < 85; d += 0.25) { const t = stickPts(rad(d)).at(-1); if (t[0] >= L + 2.5) { STRIKE = rad(d); break; } }
  const C = Cam(45, 0.5, S);
  const ext = [[-L, -28, 0], [L, 28, 0], [-L, -28, ZC + 28], [L, 28, ZC + 28], ...stickPts(REST), ...stickPts(STRIKE)];
  fit(C, ext, 200, 166);
  const P = proj(C);
  const pp = (pts) => pts.map((q) => P(...q));
  const g = mk("g", {}, svg);
  // the barrel: five rings, widest at the middle
  let body = [];
  [[-L, 23], [-L / 2, 26], [0, 27], [L / 2, 26], [L, 23]].forEach(([x, r]) => { body = body.concat(ring3([x, 0, ZC], [1, 0, 0], r, 36)); });
  mk("path", { class: "sil", d: poly(hull(pp(body))) }, g);
  // rope tension: a zigzag on the near side only, between the two hoops
  const V = [0.61, 0.61, 0.5];
  let zig = [], rope = "";
  for (let k = 0; k <= 28; k++) {
    const t = (k / 28) * Math.PI * 2, n = [0, Math.cos(t), Math.sin(t)], vis = n[1] * V[1] + n[2] * V[2] > 0.12;
    if (vis) zig.push(P(k % 2 ? L - 2 : -L + 2, 23 * n[1], ZC + 23 * n[2]));
    else if (zig.length) { rope += open(zig); zig = []; }
  }
  if (zig.length) rope += open(zig);
  mk("path", { class: "nf lo", d: rope }, g);
  const hoop = mk("path", { class: "nf", d: poly(pp(ring3([L + 0.5, 0, ZC], [1, 0, 0], 23.5, 40))) }, g);
  mk("path", { class: "nf lo", d: poly(pp(ring3([L + 0.5, 0, ZC], [1, 0, 0], 20.5, 40))) }, g);
  const stick = mk("path", { class: "sil" }, g);
  const knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastA = NaN;
  function draw() {
    if (Math.abs(sp.x - lastA) < 1e-4) return;
    lastA = sp.x;
    const pts = pp(stickPts(sp.x)), Lp = [], Rp = [], w = 2.3;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w;
      Lp.push([p[0] + nx, p[1] + ny]); Rp.unshift([p[0] - nx, p[1] - ny]);
    });
    const band = Lp.concat(Rp);
    stick.setAttribute("d", poly(fillet(band, band.map(() => w * 0.9), 3)));
    const sh = stickPts(sp.x);
    knob.setAttribute("d", poly(hull(pp(ring3(sh[0], [1, 0, 0], 3.2, 16).concat(ring3(sh[0], [0, 0, 1], 3.2, 16))))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const hc = P(L, 0, ZC);
  let near = 0;
  function retarget() {
    sp.t = lerp(REST, STRIKE, near);
    const on = near > 0;
    stick.classList.toggle("hi", on);
    hoop.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(((sp.t - REST) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { near = clamp((150 - Math.hypot(p[0] - hc[0], p[1] - hc[1])) / 110, 0, 1); retarget(); },
    leave: () => { near = 0; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dhol",
  means: "A dhol on its side: as the pointer nears the head, the curved stick swings down and strikes the skin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[262, 154], [228, 187], [138, 175], null],
  mount,
});
