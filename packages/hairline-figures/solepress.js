/**
 * Sole press: a cobbler's press, a column at the back with an arm over a low
 * shoe, a piston housing under the arm and a flat pad on its rod. The closer
 * the pointer comes to the shoe, the harder the pad presses down onto it, on
 * a spring; the read-out gives the pressure. At rest the pad hovers and the
 * shoe is bright. The slider is how far the pad may travel.
 *
 * The pattern: a continuous press (terrain's spring, on one height); the hit
 * is on a fixed plane through the shoe.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 4, SZ = 9, TOPZ = 26, REST = 44, LOW = TOPZ + 1.2, PT = 6, CX = 37, CY = 14;
const ell = (x, y, rx, ry, n = 20) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { u: x + rx * Math.cos(a), v: y + ry * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-4, -10, 0], [76, 34, 0], [76, -10, 0], [-4, 34, 0], [36, -9, 72], [36, 16, 72]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-4, -10, 76, 34, 5, 1.6, 0, BZ);
  box(30, -10, 42, -1, 3, 1, BZ, 72);
  box(31, -10, 41, 17, 3, 1, 65, 72);

  // the shoe: a sole, then the upper as the hull of its sole, instep, toe box and collar
  const shoe = mk("g", {}, g);
  const sole = ell(CX, CY, 33, 10, 32), soleIn = ell(CX, CY, 31.6, 8.8, 32);
  const soleS = solid(shoe);
  put(soleS, prism(P, front, sole, soleIn, BZ, SZ));
  const up = ringAt(P, ell(CX - 1, CY, 31, 8.8, 32), SZ)
    .concat(ringAt(P, ell(17, CY, 9, 6.5), TOPZ), ringAt(P, ell(40, CY, 9, 8), 19), ringAt(P, ell(58, CY, 8, 8.5), 13), ringAt(P, ell(62, CY, 6, 8), 11));
  const upper = mk("path", { class: "sil", d: poly(hull(up)) }, shoe);
  let lace = poly(ringAt(P, ell(17, CY, 7, 4.8), TOPZ)) + open(ringAt(P, run(ell(CX - 1, CY, 31, 8.8, 32), front), SZ + 0.4));
  for (const x of [28, 33, 38, 43]) { const z = TOPZ - 1.5 - (x - 22) * 0.33; lace += seg(P(x, CY - 3.5, z), P(x + 2, CY + 3.5, z - 0.6)); }
  mk("path", { class: "nf lo", d: lace }, shoe);

  const pad = solid(g), rod = solid(g), house = solid(g);
  const [hr, hi] = [ell(36, 13, 5.5, 5.5, 24), ell(36, 13, 4.5, 4.5, 24)];
  put(house, prism(P, front, hr, hi, 54, 65));
  const sp = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const [o, i] = rings(4, 2, 70, 26, 5, 1.4);
    put(pad, prism(P, front, o, i, z, z + PT));
    put(rod, prism(P, front, ell(36, 13, 2, 2, 16), ell(36, 13, 1.4, 1.4, 16), z + PT, 55));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane through the shoe, which never moves; pressure falls off from the shoe's middle
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 15);
    if (x < -14 || x > 84 || y < -20 || y > 42) return -1;
    const d = Math.hypot((x - CX) / 40, (y - CY) / 24);
    return clamp(1 - d * 0.75, 0.15, 1);
  }

  let act = -2;
  function setActive(t) {
    if (t === act) return;
    act = t;
    sp.t = t < 0 ? REST : lerp(REST, LOW, t * reach);
    pad.sil.classList.toggle("hi", t >= 0);
    soleS.sil.classList.toggle("hi", t < 0);
    upper.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : (0.5 + 5.5 * t * reach).toFixed(1) + " bar";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const t = act; act = -2; setActive(t); }, destroy: bag.dispose };
}

hairline({
  name: "solepress",
  means: "A cobbler's sole press: the nearer the pointer comes to the shoe, the harder the pad presses down onto it.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1],
  tour: [[198, 198], [150, 190], [250, 205], null],
  mount,
});
