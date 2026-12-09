/**
 * Mineventfan: a mine ventilation fan, a short round duct lying on a skid
 * with its mouth turned to us, a hub on its axis and six axial blades inside
 * the mouth. The pointer across the duct sets the speed: the blades spin up
 * on a spring, further the faster it is set, and settle. At rest the fan is
 * idle with one blade bright. The slider is how quickly the rotor answers.
 *
 * The pattern: a continuous level (terrain's spring, on one angle); the hit
 * reads the pointer against the duct's rest span on screen, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS, fillet,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, L = 34, ZC = 40, NBL = 6, RPM = 3000, REST = 0.35;
const D = [Math.SQRT1_2, Math.SQRT1_2, 0], U = [Math.SQRT1_2, -Math.SQRT1_2, 0], V = [0, 0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const at = (off, r, a) => [0, 1, 2].map((j) => [0, 0, ZC][j] + D[j] * off + r * (Math.cos(a) * U[j] + Math.sin(a) * V[j]));
  const ring = (off, r, n = 48) => Array.from({ length: n }, (_, i) => at(off, r, (i / n) * Math.PI * 2));
  fit(C, [...ring(-L / 2, R + 2), ...ring(L / 2, R + 2), [-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0]], 200, 166);
  const P = proj(C), front = facing(C), pp = (q) => P(...q);
  const g = mk("g", {}, svg);

  // the skid and two cradles, then the duct, its mouth, the rotor
  const [so, si] = rings(-30, -30, 30, 30, 5, 1.8);
  put(solid(g), prism(P, front, so, si, 0, 5));
  for (const o of [-10, 10]) {
    const [co, ci] = rings(o * Math.SQRT1_2 - 6, o * Math.SQRT1_2 - 6, o * Math.SQRT1_2 + 6, o * Math.SQRT1_2 + 6, 2, 0.8);
    put(solid(g), prism(P, front, co, ci, 5, ZC - R + 4));
  }
  mk("path", { class: "sil", d: poly(hull(ring(-L / 2, R).concat(ring(L / 2, R)).map(pp))) }, g);
  mk("path", { d: poly(ring(L / 2, R).map(pp)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(L / 2 - 1, R - 3).map(pp)) }, g);
  const blades = Array.from({ length: NBL }, () => mk("path", { class: "" }, g));
  const hub = mk("path", { d: poly(hull(ring(L / 2 - 6, 7, 24).concat(ring(L / 2 + 2, 6, 24)).map(pp))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(L / 2 + 2, 2.5, 16).map(pp)) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(v) {
    const turn = v * Math.PI * 4;
    if (turn === last) return;
    last = turn;
    blades.forEach((b, k) => {
      const a = turn + (k / NBL) * Math.PI * 2, off = L / 2 - 4;
      const pts = [at(off, 8, a - 0.32), at(off, R - 5, a - 0.22), at(off, R - 5, a + 0.2), at(off, 8, a + 0.3)].map(pp);
      b.setAttribute("d", poly(fillet(pts, [1.5, 3, 3, 1.5], 4)));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the duct's rest span on screen, left to right
  const span = ring(L / 2, R).concat(ring(-L / 2, R)).map(pp);
  const xl = Math.min(...span.map((p) => p[0])), xr = Math.max(...span.map((p) => p[0]));
  const yt = Math.min(...span.map((p) => p[1])), yb = P(30, 30, 0)[1];
  function hit([sx, sy]) {
    if (sx < xl - 10 || sx > xr + 10 || sy < yt - 10 || sy > yb + 10) return null;
    return clamp((sx - xl) / (xr - xl), 0, 1);
  }
  function setSpeed(v) {
    sp.t = v ?? REST;
    blades.forEach((b, k) => b.classList.toggle("hi", k === 0));
    read.textContent = v == null ? "rest" : Math.round((v * RPM) / 50) * 50 + " rpm";
    B.wake();
  }
  setSpeed(null);
  bag.add(pointer(stage, { move: (p) => setSpeed(hit(p)), leave: () => setSpeed(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mineventfan",
  means: "A mine ventilation fan: the axial blades spin up in the duct, further the faster the pointer sets it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 160], [250, 160], [200, 160], null],
  mount,
});
