/**
 * Litfass column: an advertising column on a plinth, its drum papered with
 * five posters, a band and a domed cap with a finial. The pointer turns the
 * drum: its screen x sets the drum's angle on a spring, and the poster that
 * comes round to face the viewer is bright. At rest the drum stands a little
 * turned, one poster bright.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is the
 * pointer's screen x against the column's rest x, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, ringAt, open, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 22, Z0 = 14, Z1 = 90, N = 5, SPAN = 62, REST = 24;
const wrap = (d) => d - 360 * Math.round(d / 360);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-28, -28, 0], [28, 28, 0], [28, -28, 0], [-28, 28, 0], [0, 0, 128]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(28, 72), circ(26.6, 72), 0, 7));
  put(solid(g), prism(P, front, circ(R, 72), null, 7, 97));
  const posters = Array.from({ length: N }, () => mk("path", { class: "nf lo" }, g));
  put(solid(g), prism(P, front, circ(25, 72), circ(23.8, 72), 97, 102));
  const capR = [[102, 25], [107, 22], [112, 16], [116, 9], [118, 4]];
  const cap = solid(g);
  cap.sil.setAttribute("d", poly(hull(capR.flatMap(([z, r]) => ringAt(P, circ(r, 48), z)))));
  cap.cr.setAttribute("d", open(ringAt(P, run(circ(21, 48), front), 108)));
  put(solid(g), prism(P, front, circ(1.8, 16), null, 117, 124));
  const knob = solid(g);
  knob.sil.setAttribute("d", poly(hull([[124, 1.4], [125.5, 3.2], [128, 2.4]].flatMap(([z, r]) => ringAt(P, circ(r, 16), z)))));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  const pt = (deg, z) => P(R * Math.cos(rad(deg)), R * Math.sin(rad(deg)), z);
  const facingPoster = (b) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < N; k++) { const d = Math.abs(wrap(k * 72 + b - 45)); if (d < bd) { bd = d; best = k; } }
    return best;
  };

  function draw() {
    const b = sp.x;
    if (Math.abs(b - drawn) < 0.02) return;
    drawn = b;
    for (let k = 0; k < N; k++) {
      const c = wrap(k * 72 + b - 45), lo = Math.max(c - SPAN / 2, -86), hi = Math.min(c + SPAN / 2, 86);
      if (hi <= lo) { posters[k].setAttribute("d", ""); continue; }
      const top = [], bot = [];
      for (let i = 0; i <= 12; i++) { const a = 45 + lo + ((hi - lo) * i) / 12; top.push(pt(a, Z1)); bot.unshift(pt(a, Z0)); }
      posters[k].setAttribute("d", poly(top.concat(bot)));
    }
  }

  function mark() {
    const on = facingPoster(over ? sp.t : REST);
    posters.forEach((p, k) => { p.classList.toggle("hi", k === on); p.classList.toggle("lo", k !== on); });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const px0 = P(0, 0, 50)[0];

  function retarget(p) {
    over = !!p;
    sp.t = p ? REST + 36 + clamp((p[0] - px0) / 120, -1, 1) * 150 : REST;
    mark();
    read.textContent = over ? Math.round(((sp.t % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "litfass",
  means: "An advertising column: the poster drum turns with the pointer, and the poster that comes round to face you is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 180], [300, 180], [230, 170], null],
  mount,
});
