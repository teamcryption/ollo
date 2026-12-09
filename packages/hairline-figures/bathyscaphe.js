/**
 * Bathyscaphe: a deep-sea craft, a long cigar float with a small conning
 * tower on its deck and a round crew gondola slung under its middle, one
 * viewport and a lamp on the gondola's face. The pointer is how deep it
 * goes: the lower the pointer in the frame, the further the craft sinks
 * toward the seabed, and its lamp beam comes on bright, a pool of light on
 * the floor narrowing as it nears. At rest it hangs high, the viewport lit.
 * The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * place in the fixed frame, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rings, prism, seg, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 30, RF = 11, RG = 9, GX = 4, ZHI = 82, ZLO = 38, REST = 0.22;
const norm = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const VIEW = norm([0.7, 0.7, -0.15]), LAMP = norm([0.95, 0.15, -0.3]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-L - RF, -RF, ZHI + RF + 8], [L + RF, RF, ZHI + RF], [-L - RF, RF, ZHI], [L + RF, -RF, ZLO], [GX, 0, 0], [GX + 20, 20, 0], [GX - 20, -20, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the seabed: a dashed patch, and the lamp's pool of light on it
  let sb = "";
  [[-30, 26, 10], [20, 30, 52], [-46, -4, -26], [30, -22, 50]].forEach(([x0, y, x1]) => { sb += seg(P(x0, y, 0), P(x1, y, 0)); });
  mk("path", { class: "dash", d: sb }, g);
  const pool = mk("path", { class: "nf lo" }, g);

  // the craft, back to front: gondola, float, tower; then viewport, lamp, beam
  const gond = solid(g), flo = solid(g), tower = solid(g);
  const port = mk("path", { class: "nf hi" }, g), lampEl = mk("path", { class: "nf lo" }, g), beam = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  const ball = (cx, cy, cz, R) => {
    const out = [];
    for (let i = 0; i <= 8; i++) {
      const la = -Math.PI / 2 + (i / 8) * Math.PI;
      for (let j = 0; j < 20; j++) { const lo = (j / 20) * Math.PI * 2; out.push(P(cx + R * Math.cos(la) * Math.cos(lo), cy + R * Math.cos(la) * Math.sin(lo), cz + R * Math.sin(la))); }
    }
    return out;
  };
  // a small circle on a sphere's face, around the outward direction n
  const disc = (c, R, n, r) => {
    let u = norm([-n[1], n[0], 0]);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    return Array.from({ length: 18 }, (_, i) => {
      const t = (i / 18) * Math.PI * 2, q = (k) => c[k] + n[k] * R + r * (Math.cos(t) * u[k] + Math.sin(t) * v[k]);
      return P(q(0), q(1), q(2));
    });
  };

  function draw() {
    const d = sp.x;
    if (Math.abs(d - last) < 1e-4) return;
    last = d;
    const zc = lerp(ZHI, ZLO, d), gc = [GX, 0, zc - RF - RG + 1];
    gond.sil.setAttribute("d", poly(hull(ball(...gc, RG))));
    flo.sil.setAttribute("d", poly(hull(ball(-L, 0, zc, RF).concat(ball(L, 0, zc, RF)))));
    flo.cr.setAttribute("d", open([P(-L - 2, 0, zc + RF - 0.6), P(L + 2, 0, zc + RF - 0.6)]));
    const [tr, ti] = rings(-9, -4, 3, 4, 3.5, 1);
    put(tower, prism(P, front, tr, ti, zc + RF - 1.5, zc + RF + 7));
    port.setAttribute("d", poly(disc(gc, RG, VIEW, 2.6)));
    lampEl.setAttribute("d", poly(disc(gc, RG, LAMP, 1.3)));
    // the beam: from the lamp down to a pool on the seabed, narrower as it nears
    const lc = gc.map((x, k) => x + LAMP[k] * RG), pr = lerp(20, 9, d), px = lc[0] + 8, py = lc[1] + 4;
    const ring = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(px + pr * Math.cos(t), py + pr * Math.sin(t), 0); });
    pool.setAttribute("d", poly(ring));
    const lp = P(...lc), side = ring.reduce((a, q) => [q[0] < a[0][0] ? q : a[0], q[0] > a[1][0] ? q : a[1]], [ring[0], ring[0]]);
    beam.setAttribute("d", seg(lp, side[0]) + seg(lp, side[1]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t == null ? REST : t;
    const on = t != null;
    port.classList.toggle("hi", !on);
    for (const el of [pool, beam, lampEl]) { el.classList.toggle("hi", on); el.classList.toggle("lo", !on); }
    read.textContent = on ? Math.round(lerp(300, 10900, t)) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx > 40 && sx < 360 && sy > 20 && sy < 300 ? clamp((sy - 70) / 180, 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bathyscaphe",
  means: "A deep-sea craft, float above and crew sphere below: the lower the pointer, the deeper it sinks and the brighter its lamp beam.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [230, 200], [200, 250], null],
  mount,
});
