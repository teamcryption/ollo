/**
 * Matryoshka: four nesting dolls, one inside the next, each split at the
 * waist with a face oval on its head. The pointer over the doll picks how deep
 * to open by its height: each opened doll's top half lifts and the doll inside
 * rises until its own waist clears the rim, staggered doll by doll. At rest
 * the outer top sits ajar, bright. The slider is the stagger.
 *
 * The pattern: a stack chosen by static screen bands (riffle), drawn as
 * surfaces of revolution traced by their left and right extremes.
 */
const {
  Cam, fit, open, poly, proj, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const PROF = [[0, 0.3], [0.08, 0.36], [0.25, 0.41], [0.45, 0.385], [0.6, 0.31], [0.7, 0.275], [0.8, 0.265], [0.9, 0.21], [0.97, 0.12], [1, 0.03]];
const SPLIT = 0.5, H0 = 64, SC = [1, 0.79, 0.6, 0.43], AJAR = 6, N = SC.length;
const rAt = (t) => { for (let i = 1; i < PROF.length; i++) if (t <= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i]; return ra + (rb - ra) * (t - a) / (b - a); } return 0.03; };
const HS = SC.map((s) => H0 * s);

/** Bases and top lifts that open the outer `lv` dolls. */
function pose(lv) {
  const B = [0], L = SC.map(() => 0);
  for (let i = 1; i < N; i++) B.push(i <= lv ? B[i - 1] + SPLIT * (HS[i - 1] - HS[i]) + 1.5 : B[i - 1] + 2 * SC[i - 1]);
  for (let i = lv - 1; i >= 0; i--) L[i] = B[i + 1] + HS[i + 1] + L[i + 1] + 3 - (B[i] + SPLIT * HS[i]);
  if (lv === 0) L[0] = AJAR;
  return [B, L];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  const [B3, L3] = pose(N - 1);
  fit(C, [[-28, -28, 0], [28, 28, 0], [28, -28, 0], [-28, 28, 0], [0, 0, HS[0] + L3[0] + 2]], 200, 164);
  const P = proj(C), o = P(0, 0, 0), ax = Math.hypot(P(1, 0, 0)[0] - o[0], P(0, 1, 0)[0] - o[0]), ay = Math.hypot(P(1, 0, 0)[1] - o[1], P(0, 1, 0)[1] - o[1]);
  /** The ellipse of a ring, as its lower (front) and upper (back) arcs, both left to right. */
  const arcs = (r, z) => {
    const c = P(0, 0, z), lo = [], hi = [];
    for (let k = 0; k <= 32; k++) { const a = Math.PI * (k / 32); lo.push([c[0] - Math.cos(a) * ax * r, c[1] + Math.sin(a) * ay * r]); hi.push([c[0] - Math.cos(a) * ax * r, c[1] - Math.sin(a) * ay * r]); }
    return [lo, hi];
  };
  const sides = (i, t0, t1, z0) => {
    const L = [], R = [];
    for (let k = 0; k <= 14; k++) { const t = t0 + (t1 - t0) * (k / 14), c = P(0, 0, z0 + t * HS[i]), r = rAt(t) * HS[i] * ax; L.push([c[0] - r, c[1]]); R.push([c[0] + r, c[1]]); }
    return [L, R];
  };
  const g = mk("g", {}, svg);
  const dolls = SC.map((_, i) => ({
    back: mk("path", { class: "sil" }, g), rim: mk("path", { class: "nf lo" }, g), inner: mk("g", {}, g),
    front: mk("path", { class: "sil" }, g), top: mk("path", { class: "sil" }, g), face: mk("path", { class: "nf lo" }, g),
    b: tween(pose(0)[0][i]), z: tween(i === 0 ? AJAR : 0), last: "",
  }));
  for (let i = N - 1; i > 0; i--) { const d = dolls[i]; for (const el of [d.back, d.rim, d.inner, d.front, d.top, d.face]) dolls[i - 1].inner.appendChild(el); }

  function draw(d, i, base, lift) {
    const key = base.toFixed(2) + "," + lift.toFixed(2);
    if (key === d.last) return;
    d.last = key;
    const h = HS[i], zs = base + SPLIT * h, [L, R] = sides(i, 0, SPLIT, base), [blo] = arcs(rAt(0) * h, base), [rlo, rhi] = arcs(rAt(SPLIT) * h, zs);
    d.back.setAttribute("d", poly(L.slice().reverse().concat(blo, R, rhi.slice().reverse())));
    d.rim.setAttribute("d", poly(rlo.concat(rhi.slice().reverse())));
    d.front.setAttribute("d", poly(L.slice().reverse().concat(blo, R, rlo.slice().reverse())));
    const [TL, TR] = sides(i, SPLIT, 1, base + lift), [slo] = arcs(rAt(SPLIT) * h, zs + lift);
    d.top.setAttribute("d", poly(TL.concat(TR.slice().reverse(), slo.slice().reverse())));
    const fz = base + lift + 0.8 * h, fr = h * 0.265, q = 0.7071, pts = [];
    for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, w = Math.cos(a) * fr * 0.55; pts.push(P(fr * 0.86 * q + w * q, fr * 0.86 * q - w * q, fz + Math.sin(a) * fr * 0.62)); }
    d.face.setAttribute("d", open(pts));
  }

  const loop = register(stage, (_dt, now) => {
    let m = false;
    dolls.forEach((d, i) => { draw(d, i, tval(d.b, now), tval(d.z, now)); if (!tdone(d.b, now) || !tdone(d.z, now)) m = true; });
    return m;
  });
  bag.add(loop.unregister);

  const base = P(0, 0, 0), crown = P(0, 0, HS[0]), apex = P(0, 0, HS[0] + L3[0]);
  function hit([sx, sy]) {
    if (Math.abs(sx - base[0]) > 44 || sy > base[1] + 22 || sy < apex[1] - 10) return 0;
    const t = (base[1] - sy) / (base[1] - crown[1]);
    return t < 0.4 ? 1 : t < 0.75 ? 2 : 3;
  }
  let act = -1;
  function setLevel(lv) {
    if (lv === act) return;
    const now = performance.now(), [Bs, Ls] = pose(lv), pivot = Math.max(0, Math.max(lv, act) - 1);
    act = lv;
    dolls.forEach((d, i) => {
      const delay = Math.abs(i - pivot) * stag;
      tset(d.b, Bs[i], now, delay); tset(d.z, Ls[i], now, delay);
      d.top.classList.toggle("hi", lv === 0 ? i === 0 : i === lv);
    });
    read.textContent = lv === 0 ? "rest" : lv + 1 + " dolls";
    loop.wake();
  }
  setLevel(0);
  bag.add(pointer(stage, { move: (p) => setLevel(hit(p)), leave: () => setLevel(0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "matryoshka",
  means: "Nesting dolls: the higher the pointer over the doll, the more top halves lift and the dolls inside rise into view.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 246], [200, 194], [200, 142], null],
  mount,
});
