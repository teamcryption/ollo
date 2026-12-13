/**
 * Rear derailleur: a seven-sprocket cassette on its axle and, hanging below
 * it, the derailleur: a fixed knuckle, two parallelogram links, a moving
 * knuckle and the cage with its two toothed jockey wheels. The pointer
 * picks a sprocket by where it stands across the cassette: the cage swings
 * across to sit under it, and that sprocket is bright. At rest the cage sits
 * under the third sprocket. The slider is the cage length.
 *
 * The pattern: one of many in a single row (static bands by screen x).
 */
const {
  Cam, fit, hull, poly, proj, clamp, lerp, tween, tset, tval, tdone,
  disposer, mk, pointer, register,
} = HL;

const N = 7, AZ = 50, GAP = 4, FAV = 2;
const R = (i) => 30 - i * 3;
const sub = (a, b) => a.map((x, i) => x - b[i]);
function ring3(c, d, r, n) {
  const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, a = Math.cos(t) * r, b = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + a * u[j] + b * v[j]); });
}
function tube(P, a, b, r, n = 16) {
  const d0 = sub(b, a), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  return poly(hull(ring3(a, d, r, n).concat(ring3(b, d, r, n)).map((q) => P(...q))));
}
/** A toothed wheel in the x-z plane at depth y. */
function teeth(P, cx, y, cz, r, n) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const t = (i / (n * 2)) * 2 * Math.PI, rr = i % 2 ? r - 1.8 : r; pts.push(P(cx + rr * Math.cos(t), y, cz + rr * Math.sin(t))); }
  return poly(pts);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 2.55);
  const yOf = (i) => i * GAP, last = yOf(N - 1);
  fit(C, [[-31, 0, AZ + 31], [31, 0, AZ - 31], [-31, last, AZ + 31], [31, last + 4, AZ - 31], [32, -10, 30], [-8, last + 4, -33], [-8, -2, -33], [32, last + 4, 0]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const path = (cls, d) => { const e = mk("path", { class: cls }, g); if (d) e.setAttribute("d", d); return e; };
  path("sil", tube(P, [0, -8, AZ], [0, last + 5, AZ], 3));
  const sp = [];
  for (let i = 0; i < N; i++) {
    const y = yOf(i), r = R(i), n = Math.round(r * 1.3);
    path("nf lo", teeth(P, 0, y, AZ, r, n));
    const face = path("sil", teeth(P, 0, y + 1.4, AZ, r, n));
    if (r > 16) path("nf lo", poly(ring3([0, y + 1.4, AZ], [0, 1, 0], r - 5, 32).map((q) => P(...q))));
    sp.push(face);
  }
  path("nf lo", poly(ring3([0, last + 1.6, AZ], [0, 1, 0], 6, 6).map((q) => P(...q))));
  path("sil", tube(P, [26, -10, 28], [26, -3, 28], 5.5));
  const link1 = path("sil"), link2 = path("sil"), pk = path("sil"), inner = path("sil"), jU = path("sil"), jL = path("sil"), outer = path("sil");
  const yc = tween(yOf(FAV));
  let lastKey = "";

  function draw(y) {
    const key = y.toFixed(2) + "," + len;
    if (key === lastKey) return;
    lastKey = key;
    const U = [16, 0, 8], L = [lerp(16, -2, len), 0, lerp(8, -20, len)];
    link1.setAttribute("d", tube(P, [25, -4, 30], [24, y + 1, 16], 2.6));
    link2.setAttribute("d", tube(P, [29, -4, 25], [28, y + 1, 12], 2.2));
    pk.setAttribute("d", tube(P, [24, y - 2, 13], [24, y + 5, 13], 5));
    const plate = (dy, w) => poly(hull([...ring3([U[0], y + dy, U[2]], [0, 1, 0], w, 16), ...ring3([L[0], y + dy, L[2]], [0, 1, 0], w, 16)].map((q) => P(...q))));
    inner.setAttribute("d", plate(-1.5, 5));
    jU.setAttribute("d", teeth(P, U[0], y + 0.7, U[2], 6, 11));
    jL.setAttribute("d", teeth(P, L[0], y + 0.7, L[2], 6, 11));
    outer.setAttribute("d", plate(3, 3.6));
  }

  const B = register(stage, (_dt, now) => { draw(tval(yc, now)); return !tdone(yc, now); });
  bag.add(B.unregister);
  const cx = P(0, last / 2, AZ);
  function hit([sx, sy]) {
    if (Math.hypot(sx - cx[0], (sy - cx[1]) * 1.2) > 90) return -1;
    const t = (cx[0] + 45 - sx) / 90;
    return clamp(Math.round(t * (N - 1)), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const k = a < 0 ? FAV : a;
    tset(yc, yOf(k), performance.now(), 0);
    sp.forEach((e, i) => e.classList.toggle("hi", i === k));
    read.textContent = a < 0 ? "rest" : "gear " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { len = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "derailleur",
  means: "A rear derailleur under its cassette: the cage swings across to sit under the sprocket the pointer stands over.",
  rules: [1, 4, 5, 8],
  range: [0.7, 1, 1.2],
  tour: [[215, 150], [176, 138], [140, 120], null],
  mount,
});
