/**
 * Snatch block: a sheave between two cheek plates, hung from a swivel hook.
 * The front cheek turns on the axle to open the block for a rope. The
 * pointer is where the cheek's head should swing: it turns toward it on a
 * spring, uncovering the sheave. At rest it stands a little open and the
 * hook is bright. The slider is how stiffly the cheek follows.
 *
 * The pattern: a continuous angle on a spring; the hit is the pointer's
 * angle round the axle's fixed screen point.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const AZ = 60, RC = 24, RH = 11, HD = 38, REST = 20, MAX = 125;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disc(P, c, d, r, n = 24) {
  let u = crs(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-6) u = [1, 0, 0];
  u = nrm(u); const v = crs(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t), b = Math.sin(t);
    return P(c[0] + r * (a * u[0] + b * v[0]), c[1] + r * (a * u[1] + b * v[1]), c[2] + r * (a * u[2] + b * v[2]));
  });
}
const rod = (P, a, b, r, n) => { const d = nrm(sub(b, a)); return poly(hull(disc(P, a, d, r, n).concat(disc(P, b, d, r, n)))); };
// the cheek's outline in its own plane (x, z about the axle): a big round and a small head above it
const CHEEK = hull([...Array(36)].map((_, i) => [RC * Math.cos(i / 36 * 6.283), RC * Math.sin(i / 36 * 6.283)])
  .concat([...Array(20)].map((_, i) => [RH * Math.cos(i / 20 * 6.283), HD + RH * Math.sin(i / 20 * 6.283)])));
// the hook's centre line, in the x-z plane above the head
const HOOK = [[0, 120], [0, 134]].concat([...Array(11)].map((_, i) => { const a = Math.PI - (i / 10) * Math.PI * 1.25; return [9 + 9 * Math.cos(a), 136 + 9 * Math.sin(a)]; }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.62);
  fit(C, [[-50, -8, AZ], [50, 8, AZ], [0, 0, AZ - 46], [0, 0, 148], [20, 0, 148]], 200, 164);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const outline = (y, th) => CHEEK.map(([x, z]) => { const c = Math.cos(th), s = Math.sin(th); return P(x * c - z * s, y, AZ + x * s + z * c); });
  const plate = (y0, y1, th) => [poly(hull(outline(y0, th).concat(outline(y1, th)))), poly(outline(y1, th))];
  // back cheek, fixed
  const [bs, bf] = plate(-8, -6, 0);
  mk("path", { class: "sil", d: bs }, g);
  mk("path", { class: "nf lo", d: bf }, g);
  // hook: swivel, then a strip along the centre line
  mk("path", { class: "sil", d: rod(P, [0, 0, AZ + HD + RH - 2], [0, 0, 121], 3.5) }, g);
  const strip = (y) => {
    const L = [], R = [];
    HOOK.forEach((c, i) => {
      const a = HOOK[Math.max(0, i - 1)], b = HOOK[Math.min(HOOK.length - 1, i + 1)], t = nrm([b[0] - a[0], b[1] - a[1], 0]);
      L.push(P(c[0] - 2.6 * t[1], y, c[1] + 2.6 * t[0])); R.unshift(P(c[0] + 2.6 * t[1], y, c[1] - 2.6 * t[0]));
    });
    return poly(L.concat(R));
  };
  mk("path", { class: "lo", d: strip(-1.6) }, g);
  const hook = mk("path", { class: "sil", d: strip(1.6) }, g);
  // sheave, with its groove and hub
  const sheave = mk("path", { class: "sil", d: rod(P, [0, -4.5, AZ], [0, 4.5, AZ], 20, 40) }, g);
  mk("path", { class: "nf lo", d: poly(disc(P, [0, 4.5, AZ], [0, 1, 0], 20, 40)) }, g);
  mk("path", { class: "nf lo", d: poly(disc(P, [0, 4.5, AZ], [0, 1, 0], 15.5, 40)) }, g);
  // front cheek, turning on the axle
  const fs = mk("path", { class: "sil" }, g), ff = mk("path", { class: "nf lo" }, g);
  const bolt = mk("path", { class: "nf" }, g);
  mk("path", { class: "sil", d: rod(P, [0, 7, AZ], [0, 9.5, AZ], 4) }, g);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const a = Math.round(th.x * 10) / 10;
    if (a === last) return;
    last = a;
    const t = rad(a), [s, f] = plate(6, 8, t);
    fs.setAttribute("d", s); ff.setAttribute("d", f);
    const hx = -HD * Math.sin(t), hz = AZ + HD * Math.cos(t);
    bolt.setAttribute("d", poly(disc(P, [hx, 8.1, hz], [0, 1, 0], 3, 16)));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(0, 7, AZ), ex = sub([...P(1, 7, AZ), 0], [...o, 0]), ez = sub([...P(0, 7, AZ + 1), 0], [...o, 0]);
  const det = ex[0] * ez[1] - ex[1] * ez[0];
  function retarget(p) {
    let x = 0, z = 0;
    if (p) { const dx = p[0] - o[0], dy = p[1] - o[1]; x = (dx * ez[1] - dy * ez[0]) / det; z = (ex[0] * dy - ex[1] * dx) / det; }
    const r = Math.hypot(x, z);
    over = !!p && r < 110;
    if (over && r > 6) th.t = clamp(Math.atan2(-x, z) * 180 / Math.PI, -MAX, MAX);
    if (!over) th.t = REST;
    hook.classList.toggle("hi", !over);
    fs.classList.toggle("hi", over);
    read.textContent = over ? Math.round(Math.abs(th.t)) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "snatchblock",
  means: "A snatch block on a swivel hook: the front cheek plate turns on its axle toward the pointer, opening the block.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[131, 122], [104, 176], [240, 250], null],
  mount,
});
