/**
 * Sputnik: the polished sphere on a display post, its seam ring round the
 * middle and four whip antennas swept back from it. The pointer's place from
 * back to front swings the whips: toward the back they fold in along the
 * axis, toward the front they open out. At rest they stand at 32°, bright.
 * The slider is how far they swing.
 *
 * The pattern: a continuous aim on one angle (spotlights' spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 24, Z = 62, L = 72, REST = 32, PHI = [45, 135, 225, 315];
const base = (f) => [-0.35 * R, 0.94 * R * Math.cos(rad(f)), Z + 0.94 * R * Math.sin(rad(f))];
const tip = (f, t) => {
  const b = base(f), a = rad(t), p = rad(f);
  return [b[0] - L * Math.cos(a), b[1] + L * Math.sin(a) * Math.cos(p), b[2] + L * Math.sin(a) * Math.sin(p)];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.6);
  const ext = [[-18, -18, 0], [18, 18, 0], [18, -18, 0], [-18, 18, 0], [R, R, Z + R], [-R, -R, Z + R], [R, -R, Z], [-R, R, Z]];
  for (const f of PHI) for (const t of [6, 58]) ext.push(tip(f, t));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  // toward the camera: the direction the projection flattens
  const o = P(0, 0, 0), ax = P(1, 0, 0), ay = P(0, 1, 0), az = P(0, 0, 1);
  const ra = [ax[0] - o[0], ay[0] - o[0], az[0] - o[0]], rb = [ax[1] - o[1], ay[1] - o[1], az[1] - o[1]];
  let n = [ra[1] * rb[2] - ra[2] * rb[1], ra[2] * rb[0] - ra[0] * rb[2], ra[0] * rb[1] - ra[1] * rb[0]];
  if (n[2] < 0) n = n.map((v) => -v);
  const facesUs = (f) => { const b = base(f); return b[0] * n[0] + b[1] * n[1] + (b[2] - Z) * n[2] > 0; };

  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(18, 48), circ(16.4, 48), 0, 5));
  put(solid(g), prism(P, front, circ(2.2, 16), null, 5, Z - R + 3));
  const whip = (f) => ({ f, el: mk("path", { class: "nf hi" }, g) });
  const whips = PHI.filter((f) => !facesUs(f)).map(whip);
  const ball = [];
  for (let i = -8; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); ball.push(...ringAt(P, circ(R * Math.cos(t), 40), Z + R * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(ball)) }, g);
  const pc = Math.atan2(n[2], n[1]), seam = [];
  for (let i = 0; i <= 24; i++) { const s = pc - Math.PI / 2 + (i / 24) * Math.PI; seam.push(P(0, R * Math.cos(s), Z + R * Math.sin(s))); }
  mk("path", { class: "nf lo", d: open(seam) }, g);
  whips.push(...PHI.filter(facesUs).map(whip));

  const sp = spring(REST);
  let last = NaN, over = false;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    for (const w of whips) { const b = base(w.f), t = tip(w.f, clamp(sp.x, 6, 58)); w.el.setAttribute("d", open([P(...b), P(...t)])); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    over = !!p && Math.abs(p[0] - 200) < 165 && Math.abs(p[1] - 166) < 140;
    sp.t = over ? clamp(REST + clamp((p[0] - 200) / 110, -1, 1) * reach, 6, 58) : REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "sputnik",
  means: "A satellite sphere on a post: its four whip antennas swing back toward the axis or open out as the pointer moves.",
  rules: [1, 3, 5, 8],
  range: [10, 20, 26],
  tour: [[233, 150], [90, 166], [320, 166], null],
  mount,
});
