/**
 * Olive malaxer: a half-round trough on four legs with a drive pedestal at
 * one end, and a spiral paddle on a shaft along the trough's axis. The paddle
 * turns faster the nearer the pointer comes; at rest it stands still with
 * the spiral bright. The slider is how quickly the speed follows.
 *
 * The pattern: a continuous speed on a spring, hit on the ground plane; the
 * near wall is painted over the paddle, the far wall under it.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 80, R = 22, ZA = 44, RP = 17, MAXR = 24, PH = 0.6;

function clipLow(pts, a, b, keep) {
  const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const s0 = Math.sign(side(keep)), out = [];
  let cut = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], sp = side(p) * s0, sq = side(q) * s0;
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); if (sp >= 0) cut = out.length - 1; }
  });
  return out.slice(cut + 1).concat(out.slice(0, cut + 1));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, -R, 0], [L + 16, R, 0], [L + 16, -R, 0], [0, R, 0], [0, 0, ZA + RP + 2], [L, 0, ZA + RP + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  for (const [x, y] of [[8, -13], [72, -13], [8, 13], [72, 13]]) box(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 0, ZA - 18, 1.5, 0.8);
  const arc = (x) => Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return P(x, R * Math.cos(t), ZA - R * Math.sin(t)); });
  const shell = hull(arc(0).concat(arc(L)));
  mk("path", { class: "sil", d: poly(shell) }, g);
  mk("path", { class: "nf lo", d: poly([P(0, R, ZA), P(L, R, ZA), P(L, -R, ZA), P(0, -R, ZA)]) }, g);
  mk("path", { class: "nf", d: seg(P(2, 0, ZA), P(L + 4, 0, ZA)) }, g);
  const arms = mk("path", { class: "nf lo" }, g), helix = mk("path", { class: "nf hi" }, g);
  const chain = clipLow(shell, P(0, R, ZA), P(L, R, ZA), P(L / 2, 0, ZA - R));
  mk("path", { class: "fo", d: poly(chain) }, g);
  mk("path", { class: "nf sil", d: open(chain) }, g);
  mk("path", { class: "nf lo", d: seg(chain[chain.length - 1], chain[0]) }, g);
  box(L + 3, -9, L + 17, 9, 0, ZA + 8, 3, 1.2);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let phase = PH, last = NaN;
  function draw() {
    const ph = Math.round(phase * 1000) / 1000;
    if (ph === last) return;
    last = ph;
    const at = (x, r, o = 0) => { const a = ph + o + ((x - 6) / 68) * Math.PI * 3; return P(x, r * Math.cos(a), ZA - r * Math.sin(a)); };
    let d = "";
    for (let x = 6; x <= 74; x += 8.5) d += seg(at(x, RP, Math.PI), at(x, RP));
    arms.setAttribute("d", d);
    const a = [], b = [];
    for (let x = 6; x <= 74; x += 1) { a.push(at(x, RP)); b.push(at(x, RP, Math.PI)); }
    helix.setAttribute("d", open(a) + open(b));
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    phase += (sp.x * Math.PI * 2 / 60) * dt;
    draw();
    return m || sp.x > 0.05;
  });
  bag.add(B.unregister);

  function aim(rpm) {
    sp.t = rpm ?? 0;
    read.textContent = rpm == null ? "rest" : Math.round(rpm) + "rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(clamp(x, 0, L) - x, y);
      aim(d > 90 ? null : lerp(MAXR, 4, clamp(d / 80, 0, 1)));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "malaxer",
  means: "An olive malaxer: the spiral paddle in the half-round trough turns faster the nearer the pointer comes.",
  rules: [1, 3, 5, 7],
  range: [0.5, 1, 1.6],
  tour: [[171, 138], [240, 200], [140, 200], null],
  mount,
});
