/**
 * Lorgnette: an upright turned handle with a hinge at its head, and a pair of
 * round lenses on a short arm. The pointer is where the lenses should look:
 * they unfold from along the handle and swing out toward it, on a spring.
 * At rest they stand half open, bright. The slider is how far they may open.
 *
 * The pattern: a continuous aim on a spring; the hit is the angle from the
 * hinge, which never moves.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, seg, spring, stepS, clamp, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 62, R = 13, REST = 80;
const H = [Math.SQRT1_2, -Math.SQRT1_2, 0], N = [Math.SQRT1_2, Math.SQRT1_2, 0];
const PROFILE = [[5.6, 0, 6], [3, 6, 36], [4.8, 36, 41], [3.6, 41, 54], [5.4, 54, 59], [3.2, 59, HZ + 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.4);
  const side = 74 * Math.SQRT1_2;
  fit(C, [[side, -side, HZ], [-side, side, HZ], [0, 0, HZ + 44], [0, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the handle, a turned stem from its knob up to the hinge
  for (const [r, z0, z1] of PROFILE) put(solid(g), prism(P, front, circ(r, 28), circ(Math.max(r - 1, 0.8), 28), z0, z1));
  const arm = mk("path", { class: "nf sil" }, g);
  const rims = [0, 1].map(() => ({ out: mk("path", { class: "sil hi" }, g), inn: mk("path", { class: "nf lo" }, g) }));
  const bridge = mk("path", { class: "nf sil" }, g);
  const h0 = P(0, 0, HZ), ph = P(H[0], H[1], 0), pz = P(0, 0, 1), p0 = P(0, 0, 0);
  const sh = Math.hypot(ph[0] - p0[0], ph[1] - p0[1]), sz = Math.hypot(pz[0] - p0[0], pz[1] - p0[1]);
  const th = spring(REST);
  let last = NaN;

  const at = (c, a, b) => P(c[0] + a * H[0], c[1] + a * H[1], c[2] + b);
  function draw() {
    const t = Math.round(th.x * 10) / 10;
    if (t === last) return;
    last = t;
    const a = rad(t), A = [Math.sin(a) * H[0], Math.sin(a) * H[1], -Math.cos(a)];
    const pt = (d) => [3 * N[0] + d * A[0], 3 * N[1] + d * A[1], HZ + d * A[2]];
    const cs = [pt(4 + R), pt(9 + 3 * R)];
    cs.forEach((c, k) => {
      const ring = (r) => poly(Array.from({ length: 40 }, (_, i) => { const q = (i / 40) * Math.PI * 2; return at(c, r * Math.cos(q), r * Math.sin(q)); }));
      rims[k].out.setAttribute("d", ring(R));
      rims[k].inn.setAttribute("d", ring(R - 2.2));
    });
    const p1 = pt(0), p2 = pt(4), p3 = pt(4 + 2 * R), p4 = pt(9 + 2 * R);
    arm.setAttribute("d", seg(P(...p1), P(...p2)) + seg(P(p1[0] - N[0] * 3, p1[1] - N[1] * 3, HZ), P(...p1)));
    bridge.setAttribute("d", seg(P(...p3), P(...p4)));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const dx = (p[0] - h0[0]) / sh, dy = (p[1] - h0[1]) / sz;
      if (Math.hypot(dx, dy) < 110 && Math.hypot(dx, dy) > 6) { on = true; t = clamp((Math.atan2(dx, dy) * 180) / Math.PI, -lim, lim); }
    }
    th.t = t;
    read.textContent = on ? `${Math.round(Math.abs(t))}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { lim = v; }, destroy: bag.dispose };
}

hairline({
  name: "lorgnette",
  means: "A lorgnette: its pair of round lenses unfolds from the turned handle and swings out toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 135],
  tour: [[336, 151], [120, 140], [300, 90], null],
  mount,
});
