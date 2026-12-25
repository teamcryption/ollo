/**
 * Van conversion: a panel van cut open along its near side and roof, cab at
 * the front, showing the fit-out: a bed across the back, a kitchen counter
 * with sink and hob against the far wall, and a bench behind the cab. The
 * pointer along the van says how far the build has come: every module behind
 * it sits in place, those ahead hang lifted, waiting to go in, staggered from
 * the pointer. At rest the van is finished, the kitchen bright.
 *
 * The pattern: a threshold along a row (riffle), hit on the fixed floor plane.
 */
const {
  Cam, fit, facing, circ, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, clamp, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 56, W = 30, FZ = 10, WZ = 34, UP = 28, FAV = 1;
const MODS = [
  { x0: 3, x1: 22, y0: 3, y1: 27, h: 8 },
  { x0: 25, x1: 40, y0: 3, y1: 13, h: 13 },
  { x0: 42, x1: 54, y0: 16, y1: 27, h: 7 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [BX + 16, W, 0], [BX + 16, 0, 0], [0, W, 0], [0, 0, WZ + 2], [40, 3, FZ + 13 + UP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, y) => { const p = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; p.push(P(cx + 6 * Math.cos(t), y, 6 + 6 * Math.sin(t))); } return poly(p); };
  for (const cx of [12, 60]) mk("path", { d: disc(cx, 1.5), class: "lo" }, g);
  // the walls: far side with a window, rear with its door seam, floor
  const fw = solid(g); put(fw, prism(P, front, ...rings(0, 0, BX, 2.5, 1.2, 0.6), FZ, WZ));
  mk("path", { d: poly([P(28, 2.5, 22), P(50, 2.5, 22), P(50, 2.5, 30), P(28, 2.5, 30)]), class: "nf lo" }, fw.g);
  const rw = solid(g); put(rw, prism(P, front, ...rings(0, 0, 2.5, W, 1.2, 0.6), FZ, WZ));
  mk("path", { d: seg(P(2.5, W / 2, FZ + 2), P(2.5, W / 2, WZ - 2)), class: "nf lo" }, rw.g);
  put(solid(g), prism(P, front, ...rings(0, 0, BX, W, 3, 1.2), 5, FZ));

  // the modules, each a solid redrawn at its lift
  const mods = MODS.map((m, k) => ({ ...m, k, s: solid(g), z: tween(0), last: NaN }));
  function shape(m, z) {
    const z0 = FZ + z, s = prism(P, front, ...rings(m.x0, m.y0, m.x1, m.y1, 2, 0.9), z0, z0 + m.h);
    if (m.k === 0) s.crease += poly(ringAt(P, rrect(m.x0 + 1, m.y0 + 1, m.x1 - 1, m.y1 - 1, 2, 4), z0 + m.h)) + poly(ringAt(P, rrect(m.x0 + 2, m.y0 + 3, m.x0 + 8, m.y1 - 3, 2, 4), z0 + m.h + 0.1));
    if (m.k === 1) {
      s.crease += poly(ringAt(P, rrect(27, 5, 32, 11, 1.5, 4), z0 + m.h));
      s.crease += poly(ringAt(P, circ(2, 12).map((q) => ({ ...q, u: q.u + 36, v: q.v + 8 })), z0 + m.h));
      s.crease += seg(P(32.5, m.y1, z0 + 2), P(32.5, m.y1, z0 + m.h - 2));
    }
    if (m.k === 2) s.crease += seg(P(m.x0, m.y0 + 3, z0 + m.h), P(m.x1, m.y0 + 3, z0 + m.h));
    return s;
  }
  // the near side, cut down to a low sill; the cab; the near wheels
  put(solid(g), prism(P, front, ...rings(0, W - 2.5, BX, W, 1.2, 0.6), FZ, FZ + 4));
  const foot = rrect(BX, 0, BX + 16, W, 5, 6), top = rrect(BX, 2, BX + 7, W - 2, 3, 6), tin = rrect(BX + 1.2, 3.2, BX + 5.8, W - 3.2, 2, 6);
  const cab = solid(g);
  put(cab, { sil: poly(hull(ringAt(P, foot, 5).concat(ringAt(P, rrect(BX, 0, BX + 15, W, 5, 6), 18), ringAt(P, top, WZ)))), crease: open(ringAt(P, run(tin, front), WZ)) });
  mk("path", { d: poly([P(BX + 3, W, 20), P(BX + 12, W, 19), P(BX + 7, W, 31), P(BX + 3, W, 31)]) + seg(P(BX + 15, 4, 19), P(BX + 15, W - 4, 19)), class: "nf lo" }, cab.g);
  for (const cx of [12, 60]) mk("path", { d: disc(cx, W - 1.5), class: "sil" }, g);

  function draw(m, z) {
    if (z === m.last) return;
    m.last = z;
    put(m.s, shape(m, z));
  }
  const B = register(stage, (_dt, now) => {
    let mv = false;
    mods.forEach((m) => { draw(m, tval(m.z, now)); if (!tdone(m.z, now)) mv = true; });
    return mv;
  });
  bag.add(B.unregister);

  let cur = -2;
  function setDone(n, at) {
    if (n === cur) return;
    const now = performance.now();
    cur = n;
    mods.forEach((m, k) => {
      tset(m.z, n < 0 || k < n ? 0 : UP - 4 * (k - n), now, Math.abs(k - at) * stag);
      m.s.sil.classList.toggle("hi", n < 0 ? k === FAV : k === clamp(n, 0, 2));
    });
    read.textContent = n < 0 ? "rest" : Math.round((n / 3) * 100) + "%";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, FZ);
    if (x < -8 || x > BX + 18 || y < -10 || y > W + 12) return setDone(-1, 0);
    const n = mods.filter((m) => (m.x0 + m.x1) / 2 < x).length;
    setDone(n, clamp(n, 0, 2));
  }
  setDone(-1, 0);
  bag.add(pointer(stage, { move, leave: () => setDone(-1, 0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "camperconversion",
  means: "A panel van cut open to show its fit-out: modules behind the pointer sit in place, those ahead hang lifted, waiting to go in.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 90],
  tour: [[175, 175], [200, 195], [235, 215], null],
  mount,
});
