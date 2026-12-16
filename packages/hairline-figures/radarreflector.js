/**
 * Radar reflector: an octahedral reflector, three square plates crossed, hung
 * on its halyard from the spreader of a short mast on a deck. The pointer is
 * the wind: the reflector swings on the halyard toward its side, on a spring,
 * and a dashed plumb line shows how far it has gone. At rest it hangs a little
 * off plumb, bright. The read-out is the swing in degrees.
 *
 * The pattern: a continuous swing (a spring on an angle) from the pointer's
 * screen x, which never moves under it.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MAST = 104, ARM = 40, ZA = 92, HAL = 22, R = 17, REST = 9, MAX = 38;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 16) {
  d = nrm(d); const u = nrm(crs(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = crs(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]); });
}
const rod = (P, a, b, r) => poly(hull(disk(P, a, sub(b, a), r).concat(disk(P, b, sub(b, a), r))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const pv = [ARM, 0, ZA], L = HAL + R;
  const ext = [[-24, -24, -6], [24, 24, -6], [24, -24, -6], [-24, 24, -6], [0, 0, MAST + 2]];
  for (const s of [-1, 1]) { const a = (s * (MAX + 4) * Math.PI) / 180; ext.push([ARM + Math.sin(a) * (L + R), 0, ZA - Math.cos(a) * (L + R)], [ARM + Math.sin(a) * L + R, R, ZA - Math.cos(a) * L]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-24, -24, 24, 24, 6, 1.8);
  put(solid(g), prism(P, front, dr, di, -6, 0));
  const [mr, mi] = rings(-3, -3, 3, 3, 3, 0.8);
  put(solid(g), prism(P, front, mr, mi, 0, MAST));
  mk("path", { class: "sil", d: rod(P, [0, 0, ZA], pv, 1.4) }, g);
  mk("path", { class: "sil", d: rod(P, [0, 0, MAST - 4], [ARM * 0.6, 0, ZA + 1], 0.8) }, g);
  mk("path", { class: "dash", d: seg(P(...pv), P(ARM, 0, ZA - L - 2 * R - 6)) }, g);
  const hal = mk("path", { class: "nf sil" }, g);
  const body = mk("path", { class: "sil" }, g), edges = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, dn = [Math.sin(a), 0, -Math.cos(a)];
    const c = [pv[0] + dn[0] * L, 0, pv[2] + dn[2] * L];
    // the reflector's three axes: one along the halyard, two crossed square to it
    const ax = [dn, [Math.cos(a) * 0.707, 0.707, Math.sin(a) * 0.707], [Math.cos(a) * 0.707, -0.707, Math.sin(a) * 0.707]];
    const V = [];
    for (const e of ax) for (const s of [1, -1]) V.push(P(c[0] + e[0] * R * s, c[1] + e[1] * R * s, c[2] + e[2] * R * s));
    const top = P(pv[0] + dn[0] * HAL, 0, pv[2] + dn[2] * HAL);
    hal.setAttribute("d", seg(P(...pv), top));
    body.setAttribute("d", poly(hull(V)));
    const cc = P(...c);
    let d = "";
    for (const [i, j, k, l] of [[0, 2, 1, 3], [0, 4, 1, 5], [2, 4, 3, 5]]) d += open([V[i], V[j], V[k], V[l], V[i]]);
    for (const v of V) d += seg(cc, v);
    edges.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const px = P(...pv)[0];
  function set(on, deg) {
    sp.t = on ? deg : REST;
    body.classList.add("hi");
    read.textContent = on ? `${Math.round(Math.abs(deg))}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => set(true, clamp((p[0] - px) / 1.6, -MAX, MAX)),
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "radarreflector",
  means: "A radar reflector hung from a mast's spreader: it swings on its halyard toward the pointer's side, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 185], [170, 200], [250, 215], null],
  mount,
});
