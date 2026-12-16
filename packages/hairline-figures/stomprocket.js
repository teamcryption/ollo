/**
 * Stomp rocket: a launch stand with an upright tube, a foam rocket with a
 * pointed nose and three fins sitting over the tube, and an air pad on the
 * ground joined to the stand by a hose. The pointer is how high the rocket
 * goes: it lifts off its tube toward the pointer's height on a spring, and
 * the pad flattens as if stomped. At rest the rocket sits on its tube and the
 * pad, still full, is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (a spring on one height); the hit is the
 * pointer's screen height along the tube's fixed vertical line.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RR = 4, BL = 22, NL = 8, Z0 = 15, ZMAX = 48, TUBE = 30, PX = -26, PY = 20;
const FINS = [225, 345, 105].map((d) => (d * Math.PI) / 180);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[PX - 11, PY - 9, 0], [PX + 11, PY + 9, 0], [10, -10, 0], [10, 10, 0], [0, 0, ZMAX + BL + NL]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the air pad, a soft pillow that flattens, and its hose to the stand
  const pad = solid(g), [pr, pi] = rings(PX - 11, PY - 8, PX + 11, PY + 8, 7, 2);
  const hose = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; hose.push(P(lerp3(PX + 11, 6, t), PY - 2 + (-PY + 2) * t + 9 * Math.sin(Math.PI * t), 1.4)); }
  mk("path", { class: "nf sil", d: open(hose) }, g);
  // the stand: a rounded foot and the launch tube
  const [fr, fi] = rings(-9, -9, 9, 9, 4, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  put(solid(g), prism(P, front, circ(2.7, 20), circ(1.9, 20), 3, TUBE));

  // the rocket: back fin, body with its nose, the two front fins
  const trail = mk("path", { class: "nf dash" }, g); // the flight line from the tube's mouth, behind the rocket
  const finEls = FINS.map(() => null);
  const back = mk("path", { class: "sil" }, g);
  const body = solid(g);
  const fronts = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  finEls[0] = back; finEls[1] = fronts[0]; finEls[2] = fronts[1];
  const fin = fillet([[RR - 0.4, 0], [RR + 5, -3], [RR + 5, 1.5], [RR - 0.4, 9]], [0.3, 1.2, 1.2, 0.3], 4);
  const ring = circ(RR, 24), crease = circ(RR - 0.9, 24);

  const z = spring(Z0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(zr) {
    if (zr === last) return;
    last = zr;
    const top = zr + BL;
    trail.setAttribute("d", zr > TUBE + 1 ? open([P(0, 0, TUBE), P(0, 0, zr)]) : "");
    body.sil.setAttribute("d", poly(hull(ringAt(P, ring, zr).concat(ringAt(P, ring, top), [P(0, 0, top + NL)]))));
    body.cr.setAttribute("d", open(ringAt(P, run(crease, front), top)));
    FINS.forEach((a, k) => finEls[k].setAttribute("d", poly(fin.map(([r, h]) => P(r * Math.cos(a), r * Math.sin(a), zr + h)))));
    const ph = 5 - 3.4 * clamp((zr - Z0) / 20, 0, 1);
    put(pad, prism(P, front, pr, pi, 0, ph));
  }

  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);

  const sx0 = P(0, 0, 0)[0], sy0 = P(0, 0, 0)[1], perZ = sy0 - P(0, 0, 1)[1];
  function aim(p) {
    let on = false;
    if (p && Math.abs(p[0] - sx0) < 70) { on = true; z.t = clamp((sy0 - p[1]) / perZ - BL - NL, Z0, ZMAX); }
    else z.t = Z0;
    pad.sil.classList.toggle("hi", !on);
    body.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round((z.t - Z0) / 1.6) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { z.k = 100 * v; z.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

function lerp3(a, b, t) { return a + (b - a) * t; }

hairline({
  name: "stomprocket",
  means: "A stomp rocket: the foam rocket lifts off its launch tube toward the pointer's height while the air pad flattens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 73], [236, 40], [236, 200], null],
  mount,
});
