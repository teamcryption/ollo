/**
 * Hydrogen car: a cutaway car, its cabin a dashed ghost, showing two tanks
 * across the rear, a fuel-cell stack in the middle and the motor on the
 * front axle, joined by a pipe along the sill. The pointer picks a part by
 * where it is along the car: that part lifts, and beads of hydrogen run
 * along the pipe from the tanks as far as it. At rest they reach the stack,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; beads spread to the choice.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const L = 64, W = 28, DZ = 13, PY = 26, N = 8, CXS = [14, 34, 53], REACH = [22, 40, 58], KG = ["5.6 kg", "5.2 kg", "4.8 kg"], FAV = 1, LIFT = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 4.0);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [26, 14, 27], [34, 14, DZ + 10 + LIFT]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, y, cz, R) => { const p = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; p.push(P(cx + R * Math.cos(t), y, cz + R * Math.sin(t))); } return p; };
  for (const cx of [13, 51]) mk("path", { d: poly(disc(cx, 1.5, 6, 6)), class: "lo" }, g);
  const [bR, bI] = rings(0, 0, L, W, 8, 1.5);
  put(solid(g), prism(P, front, bR, bI, 4, DZ));
  // the cabin, cut away: a dashed ghost behind the parts
  const foot = rrect(10, 2, 44, W - 2, 6, 6), top = rrect(16, 4.5, 36, W - 4.5, 4, 6);
  mk("path", { d: poly(hull(ringAt(P, foot, DZ).concat(ringAt(P, top, 26)))), class: "nf dash" }, g);
  for (const cx of [13, 51]) mk("path", { d: poly(disc(cx, W - 1.5, 6, 6)), class: "sil" }, g);

  // the parts, each redrawn at its lift
  const tank = (cx, z) => { const a = disc(cx, 4, z + 4.5, 4.5), b = disc(cx, 23, z + 4.5, 4.5); return { sil: poly(hull(a.concat(b))), crease: poly(b) }; };
  const shapes = [
    (z) => { const a = tank(9, z), b = tank(19, z); return { sil: a.sil + b.sil, crease: a.crease + b.crease }; },
    (z) => {
      const [r, i] = rings(28, 6, 40, 22, 2, 0.8), s = prism(P, front, r, i, z, z + 10);
      for (let x = 30; x <= 38; x += 2) s.crease += seg(P(x, 22, z + 2), P(x, 22, z + 8));
      return s;
    },
    (z) => { const a = disc(53, 7, z + 5, 5), b = disc(53, 20, z + 5, 5); return { sil: poly(hull(a.concat(b))), crease: poly(b) + seg(P(53, 20, z + 5), P(53, 23, z + 5)) }; },
  ];
  const parts = shapes.map((f, k) => {
    const s = solid(g);
    if (k === 0) s.extra = mk("path", { class: "sil" }, s.g);
    return { k, f, s, z: tween(k === FAV ? 2 : 0), last: NaN };
  });
  // the pipe along the sill, and the beads on it
  mk("path", { d: seg(P(9, PY, DZ + 0.6), P(55, PY, DZ + 0.6)) + seg(P(19, 23, DZ + 2), P(19, PY, DZ + 0.6)) + seg(P(34, 22, DZ + 2), P(34, PY, DZ + 0.6)) + seg(P(53, 20, DZ + 2), P(53, PY, DZ + 0.6)), class: "nf lo" }, g);
  const beads = [];
  for (let i = 0; i < N; i++) beads.push(flatDot(g, C, 1.3, "dot m"));
  const reach = tween(REACH[FAV]);

  function drawPart(p, z) {
    if (z === p.last) return;
    p.last = z;
    const s = p.f(DZ + z);
    if (p.k === 0) {
      const a = tank(9, DZ + z), b = tank(19, DZ + z);
      p.s.sil.setAttribute("d", a.sil); p.s.cr.setAttribute("d", a.crease + b.crease);
      p.s.extra.setAttribute("d", b.sil); p.s.g.appendChild(p.s.cr);
    } else put(p.s, s);
  }
  let lastR = NaN;
  function drawBeads(r) {
    if (r === lastR) return;
    lastR = r;
    beads.forEach((b, i) => place(b, P(10 + (r - 10) * (i + 0.5) / N, PY, DZ + 0.6)));
  }
  const B = register(stage, (_dt, now) => {
    let m = !tdone(reach, now);
    parts.forEach((p) => { drawPart(p, tval(p.z, now)); if (!tdone(p.z, now)) m = true; });
    drawBeads(tval(reach, now));
    return m;
  });
  bag.add(B.unregister);

  const xs = CXS.map((x) => P(x, 14, DZ + 5)[0]);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ + 5);
    if (x < -4 || x > L + 4 || y < -4 || y > W + 6) return -1;
    let b = 0;
    xs.forEach((v, k) => { if (Math.abs(sx - v) < Math.abs(sx - xs[b])) b = k; });
    return b;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, c = a < 0 ? FAV : a;
    act = a;
    parts.forEach((p, k) => {
      tset(p.z, a < 0 ? (k === FAV ? 2 : 0) : k === a ? LIFT : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.s.sil.classList.toggle("hi", k === c);
      if (p.s.extra) p.s.extra.classList.toggle("hi", k === c);
    });
    tset(reach, REACH[c], now, 0);
    read.textContent = a < 0 ? "rest" : KG[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hydrogencar",
  means: "A cutaway hydrogen car: tanks, fuel-cell stack and motor; the part under the pointer lifts and hydrogen beads run to it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 128], [200, 135], [255, 140], null],
  mount,
});
