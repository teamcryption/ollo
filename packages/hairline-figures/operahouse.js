/**
 * Theatre hall: a stage behind a proscenium arch, a curtain in two halves and
 * two curved rows of seats turned to it. The nearer the pointer comes to the
 * stage, the wider the curtain is drawn, its pleats gathering at the sides and
 * the set standing behind it; the seat under the pointer is bright. At rest the
 * curtain is just parted and one seat is bright. The slider is how quickly the
 * curtain follows.
 *
 * The pattern: one continuous opening (a spring) with a falloff from the
 * stage; the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const D = 104, SX = 34, MID = 52, HW = 42, ZS = 12, SPR = 45, RISE = 17, CY = 22, REST = 0.1, FAV = 9, PLEATS = 10;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const arch = (c, w, z0, zs, h) => {
  const p = [[c - w, z0]];
  for (let i = 0; i <= 28; i++) { const a = Math.PI * (1 - i / 28); p.push([c + w * Math.cos(a), zs + h * Math.sin(a)]); }
  return [...p, [c + w, z0]];
};
const wind = (pts, s) => {
  let a = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; });
  return a * s > 0 ? pts : [...pts].reverse();
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[SX, 0, 74], [SX - 5, 0, 74], [D + 6, 0, 0], [0, D, 0], [D + 6, D, -3], [SX, D, 72]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const onX = (x, pts) => pts.map(([y, z]) => P(x, y, z));

  box(g, SX - 5, 0, D + 6, D, -3, 0, 3, 1.1);
  // behind the arch: the set, a moon over two firs and a stepped tower
  const hole = onX(SX, arch(MID, HW, ZS, SPR, RISE));
  line(g, poly(hole), "lo");
  const set = mk("g", {}, g);
  line(set, seg(P(SX - 16, 6, ZS), P(SX - 16, 70, ZS)));
  line(set, poly(onX(SX - 14, circ(6, 32).map((q) => [34 + q.u, 36 + q.v]))), "");
  box(set, SX - 13, 46, SX - 5, 64, ZS, 22);
  box(set, SX - 12, 50, SX - 6, 60, 22, 36);
  line(set, poly(hull([...ringAt(P, rings(SX - 13, 49, SX - 5, 61, 0.8, 0.3)[0], 36), P(SX - 9, 55, 46)])), "sil");
  for (const [y, s] of [[34, 1], [72, 0.85]]) for (const z of [0, 7]) {
    const w = (8 - z * 0.45) * s;
    line(set, poly(onX(SX - 5, [[y - w, ZS + (2 + z) * s], [y + w, ZS + (2 + z) * s], [y, ZS + (15 + z * 1.3) * s]])), "sil");
  }
  // the curtain: two halves of pleats
  const halves = [-1, 1].map((s) => ({ s, cloth: line(g, "", "sil"), folds: line(g, "") }));

  // the proscenium wall, open at the arch
  const wall = rings(SX - 5, 0, SX, D, 1.4, 0.9);
  const solidWall = prism(P, front, wall[0], wall[1], 0, 72);
  const outline = wind(hull([...ringAt(P, wall[0], 0), ...ringAt(P, wall[0], 72)]), 1);
  line(g, poly(outline) + poly(wind(hole, -1)), "sil");
  line(g, solidWall.crease);
  line(g, open(onX(SX, arch(MID, HW + 3.5, 0, SPR, RISE + 3.5))));
  line(g, open(hole), "nf sil");
  // a scallop valance hung across the head of the arch
  const val = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, y = MID - HW + t * 2 * HW; val.push([y, SPR + RISE * Math.sqrt(Math.max(0, 1 - ((y - MID) / HW) ** 2)) - 3 - 3 * Math.abs(Math.sin(t * Math.PI * 6))]); }
  line(g, open(onX(SX, val)));
  box(g, SX, 8, SX + 9, D - 8, 0, ZS, 4, 1.2);

  // the seats: each turned to the stage, its back on the outer side
  const seats = [];
  [[54, 7], [71, 9]].forEach(([r, n], row) => {
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (11.6 / r); seats.push({ a, row, x: 26 + r * Math.cos(a), y: MID + r * Math.sin(a) }); }
  });
  const SEAT = rings(-6, -4.8, 3, 4.8, 1.4, 0.8), BACK = rings(2.4, -5, 5.4, 5, 1.2, 0.5);
  seats.sort((p, q) => p.x + p.y - q.x - q.y).forEach((s) => {
    const T = (r) => turn(r, s.a, s.x, s.y);
    put(solid(g), prism(P, front, T(SEAT[0]), T(SEAT[1]), 0, 5.5));
    s.back = solid(g);
    put(s.back, prism(P, front, T(BACK[0]), T(BACK[1]), 0, 14.5));
  });

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(v) {
    if (Math.abs(v - drawn) < 5e-4) return;
    drawn = v;
    for (const h of halves) {
      // the cloth's width from the jamb at height z: tied back at a third of its height as it opens
      const wide = (z) => { const t = (z - ZS) / 50, tie = Math.exp(-(((t - 0.34) / 0.2) ** 2)); return (HW + 5) * (1 - v * (0.72 + 0.14 * tie - 0.1 * Math.max(0, t - 0.5))); };
      const fold = (f) => { const p = []; for (let i = 0; i <= 14; i++) { const z = ZS + (i / 14) * 52; p.push(P(SX - 3, MID + h.s * (HW + 5 - f * wide(z)), z)); } return p; };
      h.cloth.setAttribute("d", poly([...fold(0), ...fold(1).reverse()]));
      let d = "";
      for (let k = 1; k < PLEATS; k++) d += open(fold(k / PLEATS));
      h.folds.setAttribute("d", d);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let near = seats[FAV];
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 6);
      near = seats.reduce((b, s) => (Math.hypot(s.x - x, s.y - y) < Math.hypot(b.x - x, b.y - y) ? s : b));
      sp.t = clamp(1.15 - Math.hypot(Math.max(0, x - SX - 10), (y - MID) * 0.6) / 95, 0.25, 1);
    } else sp.t = REST;
    for (const s of seats) s.back.sil.classList.toggle("hi", s === near);
    read.textContent = p ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "operahouse",
  means: "A theatre hall: the nearer the pointer comes to the stage, the wider the curtain is drawn under its arch.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[207, 211], [270, 225], [130, 205], null],
  mount,
});
