/**
 * Schlenk line: a double glass manifold, vacuum behind and gas in front, held
 * on two uprights over a bench plate, with four double oblique stopcocks
 * hanging under it, each a barrel, a hose barb and a one-armed key. The
 * pointer picks a tap by where it stands: its key turns over between vacuum
 * and gas, and the keys beside it turn a little, staggered from it. At rest
 * the keys sit at different turns and the fourth is bright, half way.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), a tween on an angle.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [24, 48, 72, 96], REST = [0, 180, 0, 90], FAV = 3, ZB = 60, YB0 = 6, YB1 = 17, KEY = 10;
const W = [0.612, 0.612, 0.5];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

/** A round rod from a to b, radius r0 to r1: its hull and the end that faces the camera. */
function rod(P, a, b, r0, r1 = r0, n = 22) {
  const d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const A = ring(a, r0), B = ring(b, r1), toCam = d[0] * W[0] + d[1] * W[1] + d[2] * W[2];
  return { sil: poly(hull(A.concat(B))), cap: poly(toCam > 0 ? B : A) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-8, -12, 0], [128, 26, 0], [128, -12, 0], [-8, 26, 0], [0, -2, 98], [120, -2, 98]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tubeAt = (parent, r, cls = "sil") => { mk("path", { d: r.sil, class: cls }, parent); mk("path", { d: r.cap, class: "nf lo" }, parent); };

  const [br, bi] = rings(-8, -12, 128, 26, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  for (const x of [4, 116]) {
    const [ur, ui] = rings(x - 2.5, -10, x + 2.5, -5, 2, 0.8);
    put(solid(g), prism(P, front, ur, ui, 4, 96));
  }
  // vacuum manifold behind, its stems under it, then the gas manifold in front
  tubeAt(g, rod(P, [-2, -2, 90], [122, -2, 90], 4.5));
  for (const x of XS) tubeAt(g, rod(P, [x, -2, 86], [x, 6, ZB + 2], 1.7));
  tubeAt(g, rod(P, [-2, 4, 78], [122, 4, 78], 4));

  const taps = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    tubeAt(grp, rod(P, [x, 4, 75], [x, 10, ZB + 2], 1.7));
    tubeAt(grp, rod(P, [x, 11, ZB - 2], [x, 15, ZB - 15], 1.6, 1.2));
    tubeAt(grp, rod(P, [x, YB0, ZB], [x, YB1, ZB], 3.6, 2.9));
    tubeAt(grp, rod(P, [x, YB1, ZB], [x, YB1 + 2.6, ZB], 2.3));
    const key = mk("path", { class: "sil" }, grp);
    return { k, x, key, a: tween(REST[k]), last: NaN };
  });

  function draw(t, ang) {
    if (ang === t.last) return;
    t.last = ang;
    const r = (ang * Math.PI) / 180, o = [t.x, YB1 + 2, ZB];
    t.key.setAttribute("d", rod(P, o, [o[0] + KEY * Math.cos(r), o[1], o[2] + KEY * Math.sin(r)], 1.6, 1.9, 14).sil);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of taps) { draw(t, tval(t.a, now)); if (!tdone(t.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, YB1, ZB)), top = P(60, 0, 100)[1] - 10, bot = P(60, 26, 0)[1] + 10;
  function hit([sx, sy]) {
    if (sy < top || sy > bot) return -1;
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let shown = 0;
    taps.forEach((t, k) => {
      const dd = Math.abs(k - a), up = REST[k] >= 90;
      const to = a < 0 ? REST[k] : dd === 0 ? (up ? 0 : 180) : dd === 1 ? REST[k] + (up ? -30 : 30) : REST[k];
      if (dd === 0) shown = to;
      tset(t.a, to, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.key.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${a + 1} · ${shown}°`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "schlenkline",
  means: "A Schlenk line, a glass manifold with four taps: the tap under the pointer turns over between vacuum and gas.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[137, 123], [203, 156], [236, 173], null],
  mount,
});
