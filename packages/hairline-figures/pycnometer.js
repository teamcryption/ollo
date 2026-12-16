/**
 * Pycnometer: a pear-shaped density bottle with a ground-glass neck and a
 * stopper pierced by a capillary. The pointer's height along the bottle is
 * where the liquid should stand: the bright meniscus rises or falls to it on
 * a spring. At rest the bottle is a little over half full. The slider is how
 * quickly the level follows.
 *
 * The pattern: a continuous value on a spring; the hit reads the bottle's
 * rest projection, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, open, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[0, 12], [2, 16], [6, 19], [12, 20.5], [20, 20], [28, 16.5], [34, 11.5], [38, 6.5], [40, 4.8]];
const RN = 4.8, NECK = 56, TOP = 63, RS = 6.6, Z0 = 2.5, Z1 = 52, REST = 0.62;

function rAt(z) {
  if (z >= 40) return RN;
  for (let i = 1; i < PROF.length; i++) {
    if (z <= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i]; return lerp(ra, rb, (z - a) / (b - a)); }
  }
  return RN;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.65);
  fit(C, [[-21, -21, 0], [21, 21, 0], [21, -21, 0], [-21, 21, 0], [0, 0, TOP + 1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the body: the hull of its lathe rings, glass so it keeps no fill
  const pts = [];
  for (const [z, r] of PROF) pts.push(...ringAt(P, circ(r, 48), z));
  mk("path", { d: poly(hull(pts)), class: "sil nf" }, g);
  mk("path", { d: open(ringAt(P, run(circ(rAt(1.5) - 1, 48), front), 1.5)), class: "nf lo" }, g);
  const neck = solid(g);
  put(neck, prism(P, front, circ(RN, 32), circ(RN - 0.9, 32), 40, NECK));
  neck.sil.classList.add("nf");
  put(solid(g), prism(P, front, circ(RS, 32), circ(RS - 1.2, 32), NECK, TOP));
  mk("path", { d: poly(ringAt(P, circ(1.1, 14), TOP)), class: "nf lo" }, g);
  const surf = mk("path", { class: "nf hi" }, g);
  const lv = spring(lerp(Z0, Z1, REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    if (lv.x === last) return;
    last = lv.x;
    surf.setAttribute("d", poly(ringAt(P, circ(Math.max(1, rAt(lv.x) - 1), 40), lv.x)));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(0, 0, 0), unit = o[1] - P(0, 0, 1)[1];
  function retarget(p) {
    over = !!p && Math.abs(p[0] - o[0]) < 90 && p[1] > o[1] - unit * (TOP + 14) && p[1] < o[1] + 40;
    lv.t = over ? clamp((o[1] - p[1]) / unit, Z0, Z1) : lerp(Z0, Z1, REST);
    read.textContent = over ? Math.round(((lv.t - Z0) / (Z1 - Z0)) * 50) + " ml" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pycnometer",
  means: "A density bottle: the liquid level rises or falls toward the pointer's height, read in millilitres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 200], [200, 90], [200, 150], null],
  mount,
});
