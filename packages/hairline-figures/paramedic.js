/**
 * Paramedic response: a motorbike, two spoked wheels, engine, tank, seat,
 * fork and bars, a beacon on a mast, and three hard cases at the back: two
 * side panniers and a top box. The pointer picks a case: its lid swings
 * open on its hinge, the other lids lift a little, staggered from it. At
 * rest the top box stands ajar, bright. The slider is the stagger.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 14, REST = [6, 28, 4], OPEN = 80, FAV = 1;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a case: body footprint, lid height, and the hinge it swings on
const CASES = [
  { x0: 6, y0: -22, x1: 30, y1: -9, z0: 14, z1: 34, axis: "x", hy: -22, sgn: -1 },
  { x0: 6, y0: -10, x1: 28, y1: 10, z0: 36, z1: 48, axis: "y", hx: 6, sgn: -1 },
  { x0: 6, y0: 9, x1: 30, y1: 22, z0: 14, z1: 34, axis: "x", hy: 22, sgn: 1 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-6, -34, 0], [102, 34, 0], [102, -24, 0], [-6, 34, 0], [4, -6, 70], [-10, 0, 62], [80, 0, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const wheel = (cx) => {
    const pts = [], rim = [], hub = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pts.push(P(cx + R * c, -3, R + R * s), P(cx + R * c, 3, R + R * s));
      rim.push(P(cx + (R - 4) * c, 3, R + (R - 4) * s));
      hub.push(P(cx + 3 * c, 3, R + 3 * s));
    }
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
    mk("path", { class: "nf lo", d: poly(rim) + poly(hub) }, g);
  };
  const bar = (a, b, r) => { const p = []; for (const [x, y, z] of [a, b]) for (const [dx, dz] of [[r, r], [-r, r], [r, -r], [-r, -r]]) for (const dy of [-r, r]) p.push(P(x + dx, y + dy, z + dz)); mk("path", { class: "sil", d: poly(hull(p)) }, g); };

  const lids = CASES.map(() => null);
  const caseAt = (k) => { const c = CASES[k]; box(g, c.x0, c.y0, c.x1, c.y1, c.z0, c.z1, 3, 1.2); lids[k] = { k, s: solid(g), a: tween(REST[k]), last: NaN }; };
  caseAt(0);
  wheel(16); wheel(86);
  box(g, 34, -7, 60, 7, 10, 30, 4, 1.4);
  bar([30, 0, 30], [40, 0, 16], 2);
  box(g, 8, -6, 32, 6, 32, 35, 2, 0.8);
  box(g, 26, -8, 56, 8, 35, 40, 4, 1.2);
  box(g, 52, -9, 74, 9, 32, 44, 6, 1.4);
  bar([86, 0, 14], [76, 0, 54], 1.8);
  box(g, 82, -4, 88, 4, 42, 48, 2, 0.8);
  box(g, 73, -15, 78, 15, 52, 55, 1.5, 0.6);
  bar([2, -6, 34], [2, -6, 58], 1);
  box(g, -1, -9, 5, -3, 58, 64, 2.5, 0.8);
  caseAt(1);
  caseAt(2);

  function drawLid(L, deg) {
    if (deg === L.last) return;
    L.last = deg;
    const c = CASES[L.k], t = (deg * Math.PI) / 180 * c.sgn, co = Math.cos(t), si = Math.sin(t), zh = c.z1;
    const rot = (x, y, z) => c.axis === "x"
      ? [x, c.hy + (y - c.hy) * co - (z - zh) * si, zh + (y - c.hy) * si + (z - zh) * co]
      : [c.hx + (x - c.hx) * co + (z - zh) * si, y, zh - (x - c.hx) * si + (z - zh) * co];
    const ring = rrect(c.x0, c.y0, c.x1, c.y1, 3, 4), inner = rrect(c.x0 + 1.2, c.y0 + 1.2, c.x1 - 1.2, c.y1 - 1.2, 2, 4);
    const pts = [];
    for (const q of ring) for (const z of [zh, zh + 4]) pts.push(P(...rot(q.u, q.v, z)));
    L.s.sil.setAttribute("d", poly(hull(pts)));
    L.s.cr.setAttribute("d", poly(inner.map((q) => P(...rot(q.u, q.v, zh + 4)))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const L of lids) { drawLid(L, tval(L.a, now)); if (!tdone(L.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = CASES.map((c) => P((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, c.z1));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.hypot(m[0] - sx, m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    lids.forEach((L, k) => {
      const dd = Math.abs(k - a), deg = a < 0 ? REST[k] : dd === 0 ? OPEN : dd === 1 ? 14 : 6;
      tset(L.a, deg, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      L.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : OPEN + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "paramedic",
  means: "A paramedic motorbike with two panniers and a top box: the case under the pointer swings its lid open, the others lift a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[139, 143], [161, 105], [185, 120], null],
  mount,
});
