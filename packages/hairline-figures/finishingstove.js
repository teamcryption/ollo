/**
 * Finishing stove: a bookbinder's round stove, a drum on a plinth with a
 * heating ring on its top plate, and six finishing tools laid round it, brass
 * heads resting on the ring and wooden handles reaching out like spokes. The
 * pointer picks a tool by its bearing: that tool lifts its head off the ring,
 * its neighbours a little, staggered from it. At rest one tool is raised,
 * bright. The slider is the stagger, in ms.
 *
 * The pattern: one of many round a ring (cloches' riffle, by angle); the hit is
 * on a fixed plane through the tools' resting height.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, HR = 14, HZ = 35, ER = 52, EZ = 43, LIFT = 13, FAV = 1, TEMP = [140, 165, 190, 175, 150, 120];
const disc = (r, n = 40) => circ(r, n);
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
function rodD(P, a, b, r, n = 12) {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = norm([d[1], -d[0], 0]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const pts = [];
  for (const e of [a, b]) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
    pts.push(P(e[0] + u[0] * c + v[0] * s, e[1] + u[1] * c + v[1] * s, e[2] + u[2] * c + v[2] * s));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  const ext = [];
  for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; ext.push([Math.cos(t) * 55, Math.sin(t) * 55, 0], [Math.cos(t) * 55, Math.sin(t) * 55, EZ + 8], [Math.cos(t) * HR, Math.sin(t) * HR, HZ + LIFT + 4]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(26), disc(24.5), 0, 3));
  const body = solid(g);
  put(body, prism(P, front, disc(22), disc(20.8), 3, 28));
  // the stoking door on the drum's front, as two creases
  const arc = (z) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = rad(25 + i * 5); pts.push(P(Math.cos(t) * 22.1, Math.sin(t) * 22.1, z)); } return "M" + pts.map((q) => q.join(",")).join("L"); };
  mk("path", { class: "nf lo", d: arc(8) + arc(17) }, body.g);
  put(solid(g), prism(P, front, disc(27), disc(25.5), 28, 31));
  put(solid(g), prism(P, front, disc(17), disc(15.6), 31, 34));
  mk("path", { class: "nf lo", d: poly(disc(11.5, 32).map((q) => P(q.u, q.v, 34))) }, g);

  // the tools, far to near
  const tools = [];
  for (let k = 0; k < N; k++) {
    const t = rad(k * 60 + 20), c = Math.cos(t), s = Math.sin(t);
    tools.push({ k, c, s, depth: c + s, z: tween(k === FAV ? LIFT * 0.7 : 0), last: NaN });
  }
  [...tools].sort((a, b) => a.depth - b.depth).forEach((tl) => {
    tl.grp = mk("g", {}, g);
    tl.handle = mk("path", { class: "sil" }, tl.grp);
    tl.shank = mk("path", {}, tl.grp);
    tl.head = mk("path", {}, tl.grp);
  });
  function draw(tl, L) {
    if (L === tl.last) return;
    tl.last = L;
    const H = [tl.c * HR, tl.s * HR, HZ + L * 1.3], E = [tl.c * ER, tl.s * ER, EZ + L * 0.35];
    const at = (f) => [H[0] + (E[0] - H[0]) * f, H[1] + (E[1] - H[1]) * f, H[2] + (E[2] - H[2]) * f];
    tl.handle.setAttribute("d", rodD(P, at(0.42), E, 2.8));
    tl.shank.setAttribute("d", rodD(P, at(0.06), at(0.43), 1, 8));
    tl.head.setAttribute("d", rodD(P, at(-0.02), at(0.07), 3.4));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const tl of tools) { draw(tl, tval(tl.z, now)); if (!tdone(tl.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, HZ + 4), r = Math.hypot(x, y);
    if (r < 6 || r > 60) return -1;
    const a = ((Math.atan2(y, x) * 180) / Math.PI - 20 + 360 + 30) % 360;
    return Math.floor(a / 60) % N;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const tl of tools) {
      const dd = a < 0 ? 9 : Math.min(Math.abs(tl.k - a), N - Math.abs(tl.k - a));
      const z = a < 0 ? (tl.k === FAV ? LIFT * 0.7 : 0) : dd === 0 ? LIFT : dd === 1 ? 4 : 0;
      const df = from < 0 ? 0 : Math.min(Math.abs(tl.k - from), N - Math.abs(tl.k - from));
      tset(tl.z, z, now, df * stag);
      tl.handle.classList.toggle("hi", tl.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : TEMP[a] + "°C";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "finishingstove",
  means: "A bookbinder's finishing stove with six tools round its ring: the tool the pointer bears on lifts its head off the ring.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[217, 183], [307, 165], [110, 140], null],
  mount,
});
