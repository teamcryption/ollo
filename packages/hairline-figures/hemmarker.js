/**
 * Hem marker: a tall pole on a weighted round base, a rule of ticks up its
 * face, and a marker carriage on the pole with a chalk nozzle and its squeeze
 * bulb. The pointer's height along the pole sets the hemline: the carriage
 * slides up or down to it. At rest it sits low on the pole, bright. The
 * slider is the highest the carriage climbs.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 26, BZ = 6, PR = 2.4, PT = 118, Z0 = 14, ZM = 104, REST = 34;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-BR, -BR, 0], [BR, BR, 0], [BR, -BR, 0], [-BR, BR, 0], [0, 0, PT + 3], [24, 6, ZM]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the weighted base: a low round plinth with a raised boss for the pole
  put(solid(g), prism(P, front, disc(0, 0, BR, 48), disc(0, 0, BR - 2, 48), 0, BZ));
  put(solid(g), prism(P, front, disc(0, 0, 7, 28), disc(0, 0, 5.6, 28), BZ, BZ + 4));
  // the pole and its rule: a tick every few units on the face toward us
  put(solid(g), prism(P, front, disc(0, 0, PR, 20), disc(0, 0, PR - 0.8, 20), BZ + 4, PT));
  let ticks = "";
  for (let z = Z0; z <= PT - 6; z += 6) ticks += seg(P(PR * 0.7, PR * 0.7, z), P(PR * 0.7 + ((z - Z0) % 24 ? 1.4 : 2.6), PR * 0.7 + ((z - Z0) % 24 ? 1.4 : 2.6), z));
  mk("path", { class: "nf lo", d: ticks }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(0, 0, PR + 0.8, 20), PT)) }, g);

  // the carriage: a collar round the pole, an arm out to the nozzle, the bulb hanging below
  const car = solid(g), arm = solid(g), noz = mk("path", { class: "" }, g), bulb = mk("path", { class: "" }, g);
  const z = spring(REST);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    put(car, prism(P, front, ...rings(-5, -5, 5, 5, 4, 1.2), h - 5, h + 5));
    put(arm, prism(P, front, ...rings(4, -1.6, 18, 1.6, 1.4, 0.6), h - 1.5, h + 1.5));
    noz.setAttribute("d", poly(hull(ringAt(P, disc(20, 0, 3, 16), h - 3).concat(ringAt(P, disc(20, 0, 1.4, 12), h + 4)))));
    const bz = h - 14, ball = [];
    for (const [r, dz] of [[2, 7], [4.4, 4], [5.2, 0], [4.4, -4], [2, -6.5]]) ball.push(...ringAt(P, disc(14, 8, r, 18), bz + dz));
    bulb.setAttribute("d", poly(hull(ball)) + seg(P(14, 8, bz + 7), P(12, 1.6, h - 1.5)));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed band round the pole's rest position; the pointer's height in it is the hemline
  const [px, ptop] = P(0, 0, PT), pbot = P(0, 0, Z0)[1];
  let on = -2;
  function set(f) {
    if (f === on) return;
    on = f;
    z.t = f < 0 ? REST : lerpH(f);
    car.sil.classList.toggle("hi", true);
    read.textContent = f < 0 ? "rest" : Math.round(lerpH(f) * 0.9) + " cm";
    B.wake();
  }
  const lerpH = (f) => Z0 + 20 + f * (ZM - Z0 - 20) * most;
  set(-1);
  function hit([sx, sy]) {
    if (Math.abs(sx - px) > 70 || sy < ptop - 12 || sy > pbot + 40) return -1;
    return Math.round(clamp((pbot - sy) / (pbot - ptop), 0, 1) * 20) / 20;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; if (on >= 0) { z.t = lerpH(on); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "hemmarker",
  means: "A floor hem marker: the chalk carriage slides up or down its ruled pole to the pointer's height, marking the hemline.",
  rules: [1, 3, 4, 5],
  range: [0.5, 0.8, 1],
  tour: [[200, 105], [200, 60], [200, 170], null],
  mount,
});
