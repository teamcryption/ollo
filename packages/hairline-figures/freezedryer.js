/**
 * Freeze dryer: a bench cabinet with a round drum chamber on top, an acrylic
 * hood with a knob closing the drum, and four round-bottom flasks hung from
 * ports round the drum. The pointer picks a flask by where it hangs: it tilts
 * out on its port, the flasks beside it tilt a little, staggered from it, and
 * the hood lifts. At rest one flask is tilted out, bright. The slider is the
 * stagger.
 *
 * The pattern: one of a few round a ring; the pick is the flask whose resting
 * body is nearest the pointer on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, ringAt, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 35, CY = 25, DR = 18, Z0 = 32, Z1 = 52, PZ = 44, PR = 23, BR = 7, LIFT = 14, FAV = 1;
const AL = [-20, 25, 70, 115].map((d) => (d * Math.PI) / 180), REST = 0.7, FAVT = 0.3;
const TAU = Math.PI * 2;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[8, 4, 0], [62, 46, 0], [62, 4, 0], [8, 46, 0], [CX, CY, Z1 + LIFT + 16], [CX + 34, CY - 12, 30], [CX - 14, CY + 34, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [kr, ki] = rings(8, 4, 62, 46, 4, 1.6);
  put(solid(g), prism(P, front, kr, ki, 0, Z0));
  let vents = "";
  for (const z of [6, 9, 12]) vents += seg(P(20, 46, z), P(50, 46, z));
  mk("path", { d: vents, class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(CX, CY, DR), disc(CX, CY, DR - 1.5), Z0, Z1));
  const hood = mk("path", { class: "" }, g), seam = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "" }, g);

  /** a rod from a to b, radius r, as a hull */
  const tube = (a, b, r) => {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d); d = d.map((x) => x / n);
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], pts = [];
    for (const c of [a, b]) for (let i = 0; i < 14; i++) { const t = (i / 14) * TAU, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); pts.push(P(q(0), q(1), q(2))); }
    return poly(hull(pts));
  };
  const ball = (c, r) => {
    const pts = [];
    for (let a = 0; a <= 8; a++) for (let b = 0; b < 16; b++) { const la = -Math.PI / 2 + (a * Math.PI) / 8, lo = (b / 16) * TAU; pts.push(P(c[0] + r * Math.cos(la) * Math.cos(lo), c[1] + r * Math.cos(la) * Math.sin(lo), c[2] + r * Math.sin(la))); }
    return poly(hull(pts));
  };
  const geo = (k, tau) => {
    const a = AL[k], o = [CX + PR * Math.cos(a), CY + PR * Math.sin(a), PZ], d = [Math.cos(a) * Math.cos(tau), Math.sin(a) * Math.cos(tau), -Math.sin(tau)];
    const at = (s) => [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
    return { o, neckEnd: at(7.5), body: at(7 + BR - 0.5) };
  };
  // flasks far to near: by how much each faces the viewer
  const order = AL.map((a, k) => k).sort((i, j) => Math.cos(AL[i] - Math.PI / 4) - Math.cos(AL[j] - Math.PI / 4));
  const flasks = [];
  for (const k of order) {
    const a = AL[k], fg = mk("g", {}, g);
    mk("path", { d: tube([CX + (DR - 1) * Math.cos(a), CY + (DR - 1) * Math.sin(a), PZ], [CX + PR * Math.cos(a), CY + PR * Math.sin(a), PZ], 2.6) }, fg);
    flasks[k] = { k, neck: mk("path", { class: "" }, fg), body: mk("path", { class: "sil" }, fg), t: tween(k === FAV ? FAVT : REST), last: NaN };
  }
  const hz = tween(0);
  let lastH = NaN;

  function draw(now) {
    const h = tval(hz, now);
    if (h !== lastH) {
      lastH = h;
      const base = Z1 + h, pts = ringAt(P, disc(CX, CY, DR + 0.5, 36), base);
      for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(CX, CY, (DR + 0.5) * Math.cos(t), 36), base + 4 + 11 * Math.sin(t))); }
      hood.setAttribute("d", poly(hull(pts)));
      seam.setAttribute("d", poly(ringAt(P, disc(CX, CY, DR + 0.5, 40), base + 4)));
      knob.setAttribute("d", poly(hull(ringAt(P, disc(CX, CY, 3, 16), base + 15).concat(ringAt(P, disc(CX, CY, 3, 16), base + 19)))));
    }
    for (const f of flasks) {
      const tau = tval(f.t, now);
      if (tau === f.last) continue;
      f.last = tau;
      const q = geo(f.k, tau);
      f.neck.setAttribute("d", tube(q.o, q.neckEnd, 2));
      f.body.setAttribute("d", ball(q.body, BR));
    }
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(hz, now) || flasks.some((f) => !tdone(f.t, now)); });
  bag.add(B.unregister);

  const mids = AL.map((_, k) => P(...geo(k, REST).body));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    flasks.forEach((f) => {
      const d = Math.abs(f.k - a), t = a < 0 ? (f.k === FAV ? FAVT : REST) : d === 0 ? 0.05 : d === 1 ? 0.45 : REST;
      tset(f.t, t, now, from < 0 ? 0 : Math.abs(f.k - from) * stag);
      f.body.classList.toggle("hi", f.k === (a < 0 ? FAV : a));
    });
    tset(hz, a < 0 ? 0 : LIFT, now, 0);
    read.textContent = a < 0 ? "rest" : (0.04 + 0.03 * a).toFixed(2) + " mbar";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "freezedryer",
  means: "A freeze dryer: the flask under the pointer tilts out on its port, its neighbours follow, and the acrylic hood lifts.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[124, 172], [165, 194], [273, 175], null],
  mount,
});
