/**
 * AI weather model: a globe on a stand, with lines of latitude, wrapped in
 * three cloud layers, each a band circling it at its own height. The pointer
 * picks a layer by height: that band peels away from the globe, widening and
 * rising, and the bands beside it loosen a little, staggered. At rest the
 * middle band is half peeled, bright. The slider is the stagger.
 *
 * The pattern: one of many in a stack; the hit is on each band's rest front.
 * Each band is split: its back arc is painted behind the globe, its front in
 * front of it.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, G = 46, N = 3, ZS = [-15, 0, 15], GAP = 4, BW = 3, PEEL = 12, RISE = 6, FAV = 1;
const REST = [0.15, 0.55, 0];
const disc = (x, y, r, n = 24) => circ(Math.max(r, 0.01), n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  const big = R + GAP + PEEL + 2;
  fit(C, [[-big, -big, G + 15 + RISE], [big, big, G - 15], [big, -big, G], [-big, big, G], [0, 0, 0], [0, 0, G + R]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const arc = (r, z, a0, a1, n = 36) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(P(r * Math.cos(a), r * Math.sin(a), z)); } return pts; };
  const F0 = -Math.PI / 4, F1 = (3 * Math.PI) / 4;

  // the stand: a foot and a stem
  put(solid(g), prism(P, front, disc(0, 0, 22, 40), disc(0, 0, 20, 40), 0, 4));
  put(solid(g), prism(P, front, disc(0, 0, 3, 16), disc(0, 0, 2, 16), 4, G - R + 3));
  const layers = [];
  const backG = mk("g", {}, g);
  for (let k = 0; k < N; k++) layers.push({ k, back: mk("path", { class: "nf lo" }, backG), t: tween(REST[k]), last: NaN });
  // the globe: an outline, the equator and two latitudes on its near side
  const pts = [];
  for (let i = -10; i <= 10; i++) { const t = (i / 10) * Math.PI / 2; pts.push(...ringAt(P, disc(0, 0, R * Math.cos(t), 72), G + R * Math.sin(t))); }
  const globe = mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  // lines on the globe: only the part on the near hemisphere
  const V = [0.612, 0.612, 0.5];
  const vis = (f) => { let d = "", run = []; for (let i = 0; i <= 96; i++) { const q = f((i / 96) * Math.PI * 2); if (q[0] * V[0] + q[1] * V[1] + q[2] * V[2] > 0) run.push(P(q[0], q[1], q[2] + G)); else { if (run.length > 1) d += open(run); run = []; } } return run.length > 1 ? d + open(run) : d; };
  let lat = "";
  for (const z of [-20, 0, 20]) { const r = Math.sqrt(R * R - z * z); lat += vis((a) => [r * Math.cos(a), r * Math.sin(a), z]); }
  for (const f of [0, Math.PI / 2]) lat += vis((t) => [R * Math.cos(t) * Math.cos(f), R * Math.cos(t) * Math.sin(f), R * Math.sin(t)]);
  mk("path", { class: "nf lo", d: lat }, g);
  for (const L of layers) L.front = mk("path", { class: "sil" }, g);

  function geo(k, t) { const z = G + ZS[k] + RISE * t, r = Math.sqrt(R * R - ZS[k] * ZS[k]) + GAP + PEEL * t; return [r, z]; }
  function draw(L, t) {
    if (t === L.last) return;
    L.last = t;
    const [r, z] = geo(L.k, t);
    L.back.setAttribute("d", open(arc(r, z, F1, F0 + 2 * Math.PI)) + open(arc(r, z + BW, F1, F0 + 2 * Math.PI)));
    L.front.setAttribute("d", poly(arc(r, z, F0, F1).concat(arc(r, z + BW, F1, F0))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const L of layers) { draw(L, tval(L.t, now)); if (!tdone(L.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each band's rest front point, nearest in screen y, within the globe's width
  const mids = layers.map((L) => { const [r, z] = geo(L.k, REST[L.k]); return P(r * Math.SQRT1_2, r * Math.SQRT1_2, z + BW / 2); });
  const cx = P(0, 0, G)[0], half = Math.abs(P(big, -big, G)[0] - cx);
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > half) return -1;
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    layers.forEach((L, k) => {
      const d = Math.abs(k - a), t = a < 0 ? REST[k] : d === 0 ? 1 : d === 1 ? 0.2 : 0;
      tset(L.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      L.front.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "layer " + (N - a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiweather",
  means: "A globe wrapped in three cloud layers: the layer under the pointer peels away from the globe, the others loosen a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 215], [200, 185], [200, 240], null],
  mount,
});
