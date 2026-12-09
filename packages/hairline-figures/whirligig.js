/**
 * Button whirligig: a thick disc with two holes, a loop of string threaded
 * through them and tied to a wooden toggle at each end. The pointer pulls the
 * toggles apart, more the farther it is from the middle: the strings untwist
 * and the disc spins round, its holes turning. At rest the strings hang half
 * slack and the disc is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous pull (a spring for the stretch, one for the
 * spin); the hit is the pointer's screen x against the disc's rest centre.
 */
const {
  Cam, clamp, fit, facing, lerp, open, poly, hull, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RD = 19, T = 2.2, DMIN = 40, DMAX = 82, HO = 4.6, RH = 1.7, REST = 0.3, TURNS = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-DMAX - 3, 0, -13], [DMAX + 3, 0, 13], [-DMAX - 3, 0, 13], [DMAX + 3, 0, -13], [0, RD, RD], [0, -RD, -RD], [0, RD, -RD], [0, -RD, RD]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const face = (x, r, n = 40, cy = 0, cz = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });
  const mkHandle = () => solid(g);
  const left = mkHandle(), farStr = mk("path", { class: "nf sil" }, g);
  const disc = solid(g), holes = mk("path", { class: "nf sil" }, g);
  const nearStr = mk("path", { class: "nf sil" }, g), right = mkHandle();
  const pull = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const spin = spring(REST * TURNS * Math.PI, { k: 100 * value, c: 18 * Math.sqrt(value) });
  disc.sil.setAttribute("d", poly(hull(face(-T, RD).concat(face(T, RD)))));
  disc.cr.setAttribute("d", open(face(T, RD - 1.3, 41)));
  let lastKey = "", side = 0;

  function draw() {
    const key = pull.x.toFixed(3) + "," + spin.x.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const D = lerp(DMIN, DMAX, pull.x), a = spin.x;
    const hp = [0, Math.PI].map((o) => [HO * Math.cos(a + o), HO * Math.sin(a + o)]);
    for (const [el, x] of [[left, -D], [right, D]]) {
      const [r, i] = rings(x - 2.6, -2.6, x + 2.6, 2.6, 2.6, 0.8);
      put(el, prism(P, front, r, i, -12, 12));
    }
    const strands = (x, fx) => seg(P(x, 0, 3), P(fx, hp[0][0], hp[0][1])) + seg(P(x, 0, -3), P(fx, hp[1][0], hp[1][1]));
    farStr.setAttribute("d", strands(-D, -T));
    nearStr.setAttribute("d", strands(D, T));
    holes.setAttribute("d", hp.map(([y, z]) => poly(face(T, RH, 14, y, z))).join(""));
  }

  const B = register(stage, (dt) => { const m1 = stepS(pull, dt), m2 = stepS(spin, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget(p) {
    side = 0;
    let t = REST;
    if (p) {
      const dx = p[0] - P(0, 0, 0)[0];
      if (Math.abs(dx) < 195 && p[1] > 30 && p[1] < 300) { side = dx < 0 ? -1 : 1; t = clamp((Math.abs(dx) - 15) / 130, 0, 1); }
    }
    pull.t = t;
    spin.t = t * TURNS * Math.PI;
    disc.sil.classList.toggle("hi", !side);
    left.sil.classList.toggle("hi", side < 0);
    right.sil.classList.toggle("hi", side > 0);
    read.textContent = side ? `${Math.round(t * 36) * 100} rpm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { for (const s of [pull, spin]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "whirligig",
  means: "A button whirligig: the pointer pulls its two toggles apart, the strings untwist and the disc spins round.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[308, 190], [90, 150], [230, 180], null],
  mount,
});
