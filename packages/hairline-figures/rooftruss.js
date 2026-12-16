/**
 * Roof trusses: six webbed timber trusses laid back on two wall plates. The
 * pointer walks along the walls and the trusses stand up from the near end as
 * far as the pointer; the rest stay laid back on one another, staggered from
 * the pointer, and the truss at the pointer is bright. At rest three stand,
 * one is half raised and two lie flat. The slider is the stagger.
 *
 * The pattern: one of many along a row. Tweens per truss; the hit is read on
 * the plane of the wall plates, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, S = 17, L = 64, O = 6, H = 33, ZW = 17, T = 2.2, B0 = 3.2, FLAT = 82, FAV = 3;
const REST = [FLAT, 76, 48, 0, 0, 0];
const XA = -H - 2, XB = (N - 1) * S + 7;

// a truss in its own plane: v along the span, h up it; the outline, then the holes between its webs
const inset = (pts, d) => {
  const n = pts.length, ar = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const sg = ar > 0 ? 1 : -1;
  const ln = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l; return [p[0] - sg * uy * d, p[1] + sg * ux * d, ux, uy]; });
  return ln.map((b, i) => { const a = ln[(i + n - 1) % n], k = a[2] * b[3] - a[3] * b[2], t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / k; return [a[0] + a[2] * t, a[1] + a[3] * t]; });
};
const M = L / 2, up = (v) => H * (1 - Math.abs(v - M) / (M + O));
const OUT = [[-O, 0], [L + O, 0], [M, H]];
const A = [0, 0], Q1 = [M * 0.62, 0], Q2 = [L - M * 0.62, 0], R1 = [M * 0.42, up(M * 0.42)], R2 = [L - M * 0.42, up(M * 0.42)];
const HOLES = [[[-O, 0], Q1, R1], [Q1, [M, H], R1], [Q1, Q2, [M, H]], [Q2, R2, [M, H]], [Q2, [L + O, 0], R2]].map((h) => {
  const r = inset(h, B0 / 2 + 0.4), ar = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  return ar > 0 ? r.reverse() : r;
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[XA, -3, 0], [XB, L + 3, 0], [XA, L + O, ZW], [XB - 5, M, ZW + H], [0, M, ZW + H], [XB, -3, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, z0, x1, y1, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // the floor slab, the two walls with their block courses, and a timber plate on each
  box(XA - 3, -7, -3, XB + 3, L + 7, 0, 3, 1.4);
  for (const y of [0, L]) {
    box(XA, y - 3.5, 0, XB, y + 3.5, ZW - 3, 1, 0.8);
    let d = seg(P(XA + 1, y + 3.5, 7), P(XB - 1, y + 3.5, 7));
    for (let k = 0; k < 9; k++) { const x = XA + 7 + k * 14; if (x < XB - 2) d += seg(P(x, y + 3.5, 0.6), P(x, y + 3.5, 7)); if (x + 7 < XB - 2) d += seg(P(x + 7, y + 3.5, 7), P(x + 7, y + 3.5, ZW - 3.4)); }
    mk("path", { d, class: "nf lo" }, g);
    box(XA, y - 2.4, ZW - 3, XB, y + 2.4, ZW, 0.8, 0.8);
  }

  const items = REST.map((a, i) => {
    const grp = mk("g", {}, g);
    return { i, back: mk("path", {}, grp), face: mk("path", { class: "sil" }, grp), tw: tween(a), drawn: NaN };
  });
  function draw(it, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), x = it.i * S;
    // h runs up the truss, o is its thickness, along the normal that faces the viewer
    const Q = (o) => ([v, h]) => P(x - h * s + o * c, v, ZW + h * c + o * s);
    const shape = (o) => poly(fillet(OUT.map(Q(o)), [1.4, 1.4, 1.4], 4)) + HOLES.map((h) => poly(fillet(h.map(Q(o)), [1, 1, 1], 3))).join("");
    it.back.setAttribute("d", shape(0));
    it.face.setAttribute("d", shape(T));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) {
      const a = tval(it.tw, now);
      if (a !== it.drawn) { draw(it, a); it.drawn = a; }
      if (!tdone(it.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(k) {
    if (k === act) return;
    const now = performance.now(), from = k >= 0 ? k : Math.max(act, 0);
    act = k;
    for (const it of items) {
      const a = k < 0 ? REST[it.i] : it.i >= k ? 0 : it.i === k - 1 ? 58 : FLAT;
      tset(it.tw, a, now, Math.abs(it.i - from) * stag);
      it.face.classList.toggle("hi", it.i === (k < 0 ? FAV : k));
    }
    read.textContent = k < 0 ? "rest" : `${N - k} up`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => setActive(clamp(Math.round(unproj(C, p[0], p[1], ZW)[0] / S), 0, N - 1)),
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rooftruss",
  means: "Six roof trusses laid back on two walls: they stand up one after another, as far along as the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 90],
  tour: [[163, 135], [225, 166], [286, 197], null],
  mount,
});
