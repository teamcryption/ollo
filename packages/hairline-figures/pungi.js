/**
 * Pungi: a snake charmer's gourd pipe standing in its turned stand, two reed
 * pipes below the round gourd and a mouthpiece neck above it. The pointer is
 * where the tune is aimed: the whole pipe leans toward it on a spring, further
 * the further the pointer is, and the gourd is bright. At rest it leans a
 * little to the left, its mouthpiece lip bright. The slider is the most lean.
 *
 * The pattern: a continuous aim (spotlights' spring, on a tilt vector); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VIEW = [Math.cos(Math.PI / 6) / Math.SQRT2, Math.cos(Math.PI / 6) / Math.SQRT2, 0.5];
const REST = [-0.6, 0.8], REST_DEG = 10, NS = 28;
// parts as lathe profiles: [h, r] pairs, and a local offset
const PIPE = [[2, 3.2], [44, 3.2]], NECK = [[78, 4.4], [108, 3.8]], LIP = [[106, 5.8], [112, 5.8]];
const GOURD = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [38 + 46 * t, 4 + 17 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.9)]; });

function rot([x, y, z], tx, ty) {
  const f = Math.hypot(tx, ty);
  if (f < 1e-6) return [x, y, z];
  const kx = -ty / f, ky = tx / f, c = Math.cos(f), s = Math.sin(f), kv = kx * x + ky * y;
  return [x * c + ky * z * s + kx * kv * (1 - c), y * c - kx * z * s + ky * kv * (1 - c), z * c + (kx * y - ky * x) * s];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = null;
  const C = Cam(45, 0.5, 2.35);
  const parts = [{ prof: PIPE, o: [2.9, -2.9] }, { prof: PIPE, o: [-2.9, 2.9] }, { prof: GOURD, o: [0, 0], band: 54 }, { prof: NECK, o: [0, 0] }, { prof: LIP, o: [0, 0], cap: 112 }];
  const pts = [[-26, -26, -5], [26, 26, -5], [26, -26, -5], [-26, 26, -5]];
  for (let a = 0; a < 8; a++) {
    const f = (26 * Math.PI) / 180, tx = f * Math.cos(a * Math.PI / 4), ty = f * Math.sin(a * Math.PI / 4);
    for (const q of [[0, 0, 112], [21, 0, 62], [-21, 0, 62], [0, 21, 62], [0, -21, 62]]) pts.push(rot(q, tx, ty));
  }
  fit(C, pts, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(26, 64), circ(24.4, 64), -5, 0));
  put(solid(g), prism(P, front, circ(9.5, 40), circ(8.2, 40), 0, 5));
  for (const p of parts) { p.g = mk("g", {}, g); p.sil = mk("path", { class: "sil" }, p.g); p.cr = mk("path", { class: "nf lo" }, p.g); }
  const lip = parts[4], gourd = parts[2];
  const r0 = (REST_DEG * Math.PI) / 180;
  const sx = spring(REST[0] * r0), sy = spring(REST[1] * r0);
  let lastKey = "";

  const ringAtH = (p, h, r, tx, ty) => Array.from({ length: NS }, (_, i) => {
    const t = (i / NS) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const w = rot([p.o[0] + r * c, p.o[1] + r * s, h], tx, ty), n = rot([c, s, 0], tx, ty);
    return { p: P(...w), f: n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] > 0, d: w[0] + w[1] };
  });

  function draw() {
    const tx = sx.x, ty = sy.x, key = tx.toFixed(4) + "," + ty.toFixed(4);
    if (key === lastKey) return;
    lastKey = key;
    for (const p of parts) {
      const all = [];
      for (const [h, r] of p.prof) for (const q of ringAtH(p, h, r, tx, ty)) all.push(q.p);
      p.sil.setAttribute("d", poly(hull(all)));
      let cr = "";
      if (p.band) { const ring = ringAtH(p, p.band, 20.2, tx, ty); cr = open(run(ring, (q) => q.f).map((q) => q.p)); }
      if (p.cap) cr = poly(ringAtH(p, p.cap, 4.2, tx, ty).map((q) => q.p));
      p.cr.setAttribute("d", cr);
      p.depth = rot([p.o[0], p.o[1], 20], tx, ty);
    }
    // the two reeds: the nearer one after the farther, both under the gourd
    const [a, b] = parts;
    if (a.depth[0] + a.depth[1] > b.depth[0] + b.depth[1]) b.g.after(a.g); else a.g.after(b.g);
  }

  const B = register(stage, (dt) => { const m1 = stepS(sx, dt), m2 = stepS(sy, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    let deg = REST_DEG;
    if (over) {
      const [x, y] = over, d = Math.hypot(x, y) || 1;
      deg = MAX * clamp(d / 80, 0.15, 1);
      const f = (deg * Math.PI) / 180;
      sx.t = (x / d) * f; sy.t = (y / d) * f;
    } else { sx.t = REST[0] * r0; sy.t = REST[1] * r0; }
    gourd.sil.classList.toggle("hi", !!over);
    lip.sil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(deg) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x, y) < 120 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { MAX = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pungi",
  means: "A snake charmer's gourd pipe in its stand: it leans toward the pointer, further the further away the pointer is.",
  rules: [1, 3, 5, 8],
  range: [12, 20, 26],
  tour: [[290, 305], [110, 300], [240, 260], null],
  mount,
});
