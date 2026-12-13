/**
 * Mate gourd: a round gourd on a short foot, a metal rim round its mouth and
 * a bombilla leaning out of it. The pointer's height over the gourd is the
 * pour: the water line on the inside wall climbs toward the rim, its arc
 * widening as it comes up. At rest it sits half way, bright. The slider is
 * how full a pour can go.
 */
const { Cam, circ, clamp, fit, hull, open, poly, proj, unproj, spring, stepS, disposer, mk, pointer, register } = HL;
const R3 = (ring, z) => ring.map((q) => [q.u, q.v, z]);
const disc = (R, n = 40) => circ(R, n).map((q) => ({ u: q.u, v: q.v }));
const RIM = 14, IN = 12.5, ZR = 50, ZW0 = 34, ZW1 = 48.6, REST = 0.55;
const capsule = (a, b, r) => { const pts = []; for (const c of [a, b]) for (const q of circ(r, 12)) pts.push([c[0] + q.u, c[1] + q.v, c[2]], [c[0], c[1] + q.u, c[2] + q.v]); return pts; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-21, -21, 0], [21, 21, 0], [-21, 21, 20], [21, -21, 20], [3, -22, 80], [0, 0, 0]], 200, 166);
  const P = proj(C), pp = (p) => P(...p);
  const g = mk("g", {}, svg);

  // the foot, then the gourd: a bulb that narrows into a short flared neck
  const foot = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(R3(disc(9), 0).concat(R3(disc(9), 5)).map(pp))) }, foot);
  const body = [];
  for (let i = 0; i <= 10; i++) { const t = -1.15 + (i / 10) * 2.05; body.push(...R3(disc(21 * Math.cos(t), 32), 25 + 21 * Math.sin(t))); }
  body.push(...R3(disc(RIM), ZR));
  const gourd = mk("g", {}, g);
  const sil = mk("path", { class: "sil", d: poly(hull(body.map(pp))) }, gourd);
  mk("path", { class: "nf lo", d: open(R3(disc(17.5, 40), 38).map(pp).filter((_, i) => i < 21)) }, gourd);
  // the mouth: the metal rim and the inner lip
  mk("path", { class: "", d: poly(R3(disc(RIM, 48), ZR).map(pp)) }, gourd);
  mk("path", { class: "nf lo", d: poly(R3(disc(IN, 48), ZR - 0.4).map(pp)) }, gourd);

  // the water line on the inside wall: the part of its ring the mouth lets us see
  const water = mk("path", { class: "nf hi" }, g);
  const ring = disc(IN - 0.2, 72);
  const seen = ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, ZR); return Math.hypot(x, y) < IN - 0.3; };
  const straw = mk("path", { class: "sil" }, g);
  straw.setAttribute("d", poly(hull(capsule([1, -2, 44], [3, -17, 74], 1.1).map(pp))) + poly(hull(capsule([3, -17, 74], [3, -23, 77], 1.1).map(pp))));

  const sp = spring(REST);
  let last = NaN;
  function render(v) {
    if (v === last) return;
    last = v;
    const z = ZW0 + clamp(v * reach, 0, 1) * (ZW1 - ZW0), pts = R3(ring, z).map(pp), vis = pts.map(seen);
    const h = vis.indexOf(false);
    if (h < 0) { water.setAttribute("d", poly(pts)); return; }
    const run = [];
    for (let k = 1; k <= pts.length; k++) { const j = (h + k) % pts.length; if (vis[j]) run.push(pts[j]); }
    water.setAttribute("d", run.length > 1 ? open(run) : "");
  }
  render(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); render(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, 30), top = P(0, 0, 70)[1], bot = P(0, 0, 0)[1];
  let on = null;
  function aim(v) {
    on = v;
    sp.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round(60 + 140 * v * reach) + "ml";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(Math.abs(sx - mid[0]) < 100 && sy > top - 30 && sy < bot + 30 ? clamp((bot - sy) / (bot - top), 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; render(sp.x); if (on !== null) aim(on); }, destroy: bag.dispose };
}

hairline({
  name: "mategourd",
  means: "A mate gourd with a bombilla: the higher the pointer, the further the water line climbs the inside wall toward the rim.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[200, 225], [205, 165], [200, 105], null],
  mount,
});
