/**
 * Research lab bench: a cabinet bench with a microscope at one end, a
 * pipette stand at the other and a staining rack of glass slides between.
 * The pointer picks a slide by where it is along the rack: that slide lifts
 * high out of the rack, the others lift a little, staggered from it. At rest
 * the slides stand unevenly, one raised, bright. The slider is the stagger.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 136, BD = 40, TZ = 38, N = 6, SX0 = 64, STEP = 6, REST = [3, 0, 12, 1, 5, 0], FAV = 2, LIFT = 32;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-3, -3, 0], [BW + 3, BD + 3, 0], [BW + 3, -3, 0], [-3, BD + 3, 0], [24, 20, 96], [120, 20, 90]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (parent, x, y, r, z0, z1) => { const s = solid(parent); put(s, prism(P, front, disc(x, y, r), disc(x, y, Math.max(r - 0.8, 0.4)), z0, z1)); return s; };
  const tube = (parent, a, b, r, cls) => { const p = hull(ringAt(P, disc(a[0], a[1], r), a[2]).concat(ringAt(P, disc(b[0], b[1], r), b[2]))); return mk("path", { class: cls || "sil", d: poly(p) }, parent); };

  // the bench: cabinet with doors and a drawer, then its top
  const cab = box(g, 2, 2, BW - 2, BD - 2, 0, TZ - 4, 3, 1.2);
  const f = (x, z) => P(x, BD - 2, z);
  mk("path", { class: "nf lo", d: poly([f(8, 4), f(64, 4), f(64, 28), f(8, 28)]) + poly([f(72, 4), f(128, 4), f(128, 28), f(72, 28)]) + seg(f(32, 22), f(40, 22)) + seg(f(96, 22), f(104, 22)) }, cab.g);
  box(g, -3, -3, BW + 3, BD + 3, TZ - 4, TZ, 4, 1.4);

  // the microscope: foot, arm, stage, head, tilted eyepiece and objective
  box(g, 14, 8, 40, 32, TZ, TZ + 4, 4, 1.2);
  box(g, 14, 15, 22, 25, TZ + 4, TZ + 42, 3, 1);
  cyl(g, 18, 26, 4, TZ + 16, TZ + 20);
  box(g, 22, 11, 40, 29, TZ + 16, TZ + 19, 2, 1);
  box(g, 14, 14, 36, 26, TZ + 36, TZ + 46, 4, 1.2);
  tube(g, [32, 20, TZ + 32], [32, 20, TZ + 37], 3);
  tube(g, [20, 20, TZ + 46], [12, 20, TZ + 58], 3.4);

  // the pipette stand, four pipettes of different heights
  box(g, 108, 10, 132, 30, TZ, TZ + 6, 3, 1);
  [[112, 34], [118, 40], [124, 30], [130, 37]].forEach(([x, h]) => { cyl(g, x, 20, 1.4, TZ + 6, TZ + 6 + h - 10); cyl(g, x, 20, 2.6, TZ + 6 + h - 10, TZ + 6 + h); });

  // the staining rack and its slides
  box(g, SX0 - 6, 12, SX0 + (N - 1) * STEP + 6, 30, TZ, TZ + 5, 2.5, 1);
  const slides = [];
  for (let k = 0; k < N; k++) slides.push({ k, x: SX0 + k * STEP, s: solid(g), z: tween(REST[k]), last: NaN });
  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    const [o, i] = rings(s.x - 1, 14, s.x + 1, 28, 0.6, 0.3);
    put(s.s, prism(P, front, o, i, TZ + 2, TZ + 18 + lift));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of slides) { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ + 14);
    if (x < SX0 - 10 || x > SX0 + (N - 1) * STEP + 10 || y < 4 || y > 38) return -1;
    return clamp(Math.round((x - SX0) / STEP), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    slides.forEach((s, k) => {
      const z = a < 0 ? REST[k] : k === a ? LIFT : Math.max(0, 14 - 5 * Math.abs(k - a));
      tset(s.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "slide " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "medicalresearch",
  means: "A lab bench with microscope and pipettes: the slide under the pointer lifts out of the staining rack, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[194, 140], [218, 152], [234, 160], null],
  mount,
});
