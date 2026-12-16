/**
 * Carboy: a round-bellied glass carboy with a short neck, a stopper and an
 * airlock on top, the wort's surface a ring inside the glass. The pointer's
 * height over the carboy is how full it is: the surface rises after it on a
 * spring, narrowing as it climbs into the shoulder. At rest it is a little
 * under half full, the surface bright. The slider is how full it may get.
 *
 * The pattern: a continuous level (spring); the hit is on fixed screen bands
 * taken from the rest pose.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[0, 15], [1.5, 19], [5, 21.5], [14, 23], [24, 22.5], [32, 19], [38, 13], [42, 7.6], [44, 6.2]];
const Z0 = 2.5, Z1 = 37, REST = 0.42, LIT = 23;
const rAt = (z) => {
  for (let i = 1; i < PROF.length; i++) if (z <= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i]; return ra + ((rb - ra) * (z - a)) / (b - a); }
  return 6.2;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-23, -23, 0], [23, 23, 0], [23, -23, 0], [-23, 23, 0], [0, 0, 72]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the glass: a lathe body, its foot ring as the crease
  const body = solid(g), pts = [];
  PROF.forEach(([z, r]) => pts.push(...ringAt(P, circ(r, 48), z)));
  put(body, { sil: poly(hull(pts)), crease: open(ringAt(P, run(circ(20.2, 48), front), 3.5)) });
  const surf = mk("path", { class: "nf sil hi" }, g);
  // neck, lip, stopper and airlock
  put(solid(g), prism(P, front, circ(6.2, 32), circ(5.3, 32), 44, 50));
  put(solid(g), prism(P, front, circ(7.6, 32), circ(6.4, 32), 50, 53));
  put(solid(g), prism(P, front, circ(5.2, 24), null, 53, 57.5));
  put(solid(g), prism(P, front, circ(1.4, 16), null, 57.5, 63));
  put(solid(g), prism(P, front, circ(3.8, 24), circ(2.9, 24), 63, 70));
  put(solid(g), prism(P, front, circ(2.4, 16), null, 70, 72));

  const lvl = spring(REST);
  let last = NaN;
  function draw() {
    if (lvl.x === last) return;
    last = lvl.x;
    const z = Z0 + lvl.x * (Z1 - Z0);
    surf.setAttribute("d", poly(ringAt(P, circ(rAt(z) - 1.1, 40), z)));
  }
  const B = register(stage, (dt) => { const m = stepS(lvl, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: fixed screen band over the rest body, height read against the glass
  const [cx, yb] = P(0, 0, Z0), yt = P(0, 0, Z1)[1];
  function set(f) {
    lvl.t = f === null ? REST : f;
    read.textContent = f === null ? "rest" : Math.round(f * LIT) + " l";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - cx) > 90 || sy < yt - 70 || sy > yb + 50) return set(null);
      set(clamp((yb - sy) / (yb - yt), 0.06, 1) * cap);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { cap = v; }, destroy: bag.dispose };
}

hairline({
  name: "carboy",
  means: "A glass carboy with an airlock: the wort rises inside it to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 225], [200, 156], [200, 112], null],
  mount,
});
