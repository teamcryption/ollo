/**
 * Ether mask: an oval wire dome covered in gauze, standing on its flange,
 * with two wires crossing over the top, and a drop bottle held above it.
 * The pointer tilts the bottle toward itself on a spring: the further the
 * spout dips, the more drops hang in the column between spout and gauze.
 * At rest the bottle leans a little with one drop falling, bright. The
 * slider is how far the bottle may tilt.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's direction from the bottle's fixed pivot.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const RX = 18, RY = 14, HD = 15, BC = [-12, 0, 46], REST = 30, V = [0.61, 0.61, 0.5];
const ell = (rx, ry, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [rx * Math.cos(t), ry * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.9);
  fit(C, [[-RX - 2, -RY - 2, 0], [RX + 2, RY + 2, 0], [RX + 2, -RY - 2, 0], [-RX - 2, RY + 2, 0], [-24, -7, 56], [6, 7, 56]], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const ring = (rx, ry, z) => ell(rx, ry).map(([x, y]) => P(x, y, z));
  mk("path", { d: poly(hull(ring(RX + 2.5, RY + 2.5, 0).concat(ring(RX + 2.5, RY + 2.5, 2)))), class: "sil" }, g);
  const dome = [];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); dome.push(...ring(RX * Math.cos(t) + 0.01, RY * Math.cos(t) + 0.01, 2 + HD * Math.sin(t))); }
  mk("path", { d: poly(hull(dome)), class: "sil" }, g);
  mk("path", { d: open(Array.from({ length: 21 }, (_, i) => { const t = -Math.PI / 4 + (i / 20) * Math.PI; return P(RX * Math.cos(t), RY * Math.sin(t), 2); })), class: "nf lo" }, g);
  const arc = (f) => open(Array.from({ length: 17 }, (_, i) => f((i / 16) * Math.PI * 0.8)));
  mk("path", { d: arc((t) => P(RX * Math.cos(t), 0, 2 + HD * Math.sin(t))) + arc((t) => P(0, RY * Math.cos(t), 2 + HD * Math.sin(t))), class: "nf lo" }, g);

  const drops = Array.from({ length: 5 }, () => mk("circle", { r: 0, class: "dot m" }, g));
  const bottle = mk("path", { class: "sil hi" }, g), band = mk("path", { class: "nf lo" }, g);
  const th = spring(REST);

  let drawn = NaN;
  function draw() {
    const a = th.x;
    if (a === drawn) return;
    drawn = a;
    const u = [Math.cos(rad(a)), 0, -Math.sin(rad(a))], v1 = [0, 1, 0], v2 = [u[1] * v1[2] - u[2] * v1[1], u[2] * v1[0] - u[0] * v1[2], u[0] * v1[1] - u[1] * v1[0]];
    const pt = (s, r, t) => { const c = Math.cos(t), sn = Math.sin(t); return [0, 1, 2].map((j) => BC[j] + s * u[j] + r * (c * v1[j] + sn * v2[j])); };
    const pts = [];
    for (const [s, r] of [[-10, 6], [7, 6], [10, 2.6], [15, 2.6]]) for (let i = 0; i < 24; i++) pts.push(P(...pt(s, r, (i / 24) * Math.PI * 2)));
    bottle.setAttribute("d", poly(hull(pts)));
    const vis = [], seen = [];
    for (let i = 0; i < 32; i++) { const t = (i / 32) * Math.PI * 2, n = [0, 1, 2].map((j) => Math.cos(t) * v1[j] + Math.sin(t) * v2[j]); seen.push(n[0] * V[0] + n[1] * V[1] + n[2] * V[2] > 0); vis.push(P(...pt(-2, 6, t))); }
    const s0 = seen.findIndex((s, i) => s && !seen[(i + 31) % 32]), seq = [];
    if (s0 >= 0) for (let i = 0; i < 32 && seen[(s0 + i) % 32]; i++) seq.push(vis[(s0 + i) % 32]);
    band.setAttribute("d", seq.length > 1 ? open(seq) : "");
    const m = pt(16, 0, 0), q = clamp(1 - (m[0] / RX) ** 2 - (m[1] / RY) ** 2, 0, 1), zd = 2 + HD * Math.sqrt(q);
    const n = clamp(Math.round((a - 22) / 8), 0, 5);
    drops.forEach((d, i) => {
      const [x, y] = P(m[0], m[1], m[2] - ((m[2] - zd) * (i + 0.6)) / 5.4);
      d.setAttribute("cx", x.toFixed(2)); d.setAttribute("cy", y.toFixed(2)); d.setAttribute("r", i < n ? 1.6 : 0);
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const pv = P(...BC);
  function aim(p) {
    const on = !!p && p[1] > pv[1] - 40;
    th.t = on ? clamp((Math.atan2(p[1] - pv[1], Math.abs(p[0] - pv[0]) + 20) * 180) / Math.PI, 6, reach) : REST;
    read.textContent = on ? clamp(Math.round((th.t - 22) / 8), 0, 5) + " dr" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "ethermask",
  means: "A gauze ether mask under a drop bottle: the bottle tilts toward the pointer and drips more the further it dips.",
  rules: [1, 3, 5, 8],
  range: [40, 64, 66],
  tour: [[211, 247], [250, 290], [150, 240], null],
  mount,
});
