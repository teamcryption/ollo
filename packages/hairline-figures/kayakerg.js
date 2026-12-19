/**
 * Kayak ergometer: a long floor rail with a low seat and a footrest, a fan
 * drum on a post at the front, and a double-bladed paddle shaft held over the
 * seat, tied to the drum by two cords. The pointer is where the stroke goes:
 * the shaft sweeps round on a spring until it points at the pointer, the far
 * blade dipping as it goes. At rest the shaft sits a little turned, the drum
 * face bright.
 * The slider is how quickly the shaft follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (one spring on the sweep angle); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], CX = -16, CZ = 30, HL2 = 34, BL = 15, BW = 5.5, MAX = 0.8, MIN = -0.4, REST = 0.28;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function tube(P, a, b, r, n = 16) {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const ring = (c, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const ra = ring(a, r), rb = ring(b, r), dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ra.concat(rb))), crease: poly(dv > 0 ? ring(b, r * 0.8) : ring(a, r * 0.8)) };
}
const dirOf = (f) => { const tau = -0.35 * f; return [-Math.sin(f) * Math.cos(tau), Math.cos(f) * Math.cos(tau), Math.sin(tau)]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [[-58, -14, 0], [48, 14, 0], [46, 0, 46]];
  for (const f of [MIN, MAX]) for (const s of [-1, 1]) { const d = dirOf(f), L = HL2 + BL * 2; ext.push([CX + s * d[0] * L, s * d[1] * L, CZ + s * d[2] * L + 6]); }
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const add = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  add(-58, -12, -50, 12, 2.5, 0.9, 0, 4);
  add(38, -14, 46, 14, 2.5, 0.9, 0, 4);
  add(-60, -4.5, 48, 4.5, 2.2, 1, 4, 8);
  add(-40, -10, -22, 10, 4.5, 1.6, 8, 14);
  add(-44, -9, -40, 9, 1.6, 0.6, 14, 24);
  add(10, -11, 13, 11, 1.4, 0.5, 8, 21);
  const blades = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const ribs = [mk("path", { class: "nf lo" }, g), mk("path", { class: "nf lo" }, g)];
  const shaft = solid(g), cords = mk("path", { class: "nf lo" }, g);
  add(37, -3, 43, 3, 2, 0.8, 8, 26);
  const drum = solid(g);
  put(drum, tube(P, [36, 0, 36], [46, 0, 36], 11, 40));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const d = dirOf(sp.x), up = unit(cross(cross(d, [0, 0, 1]), d)), ends = [];
    [-1, 1].forEach((s, k) => {
      const root = [CX + s * d[0] * HL2, s * d[1] * HL2, CZ + s * d[2] * HL2], pts = [];
      ends.push(root);
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * Math.PI * 2, a = BL * (1 + Math.cos(t)), w = BW * Math.sin(t) * (0.55 + 0.45 * (1 + Math.cos(t)) / 2);
        pts.push(P(root[0] + s * d[0] * a + up[0] * w, root[1] + s * d[1] * a + up[1] * w, root[2] + s * d[2] * a + up[2] * w));
      }
      blades[k].setAttribute("d", poly(hull(pts)));
      ribs[k].setAttribute("d", open([P(...root), P(root[0] + s * d[0] * BL * 1.7, root[1] + s * d[1] * BL * 1.7, root[2] + s * d[2] * BL * 1.7)]));
    });
    put(shaft, tube(P, ends[0], ends[1], 1.4));
    const at = (s) => P(CX + s * d[0] * HL2 * 0.45, s * d[1] * HL2 * 0.45, CZ + s * d[2] * HL2 * 0.45);
    cords.setAttribute("d", open([at(-1), P(40, 0, 30), at(1)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(f) {
    const on = f !== null;
    sp.t = on ? f : REST;
    shaft.sil.classList.toggle("hi", on);
    for (const b of blades) b.classList.toggle("hi", on);
    drum.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(24 + (Math.abs(f) * 180 / Math.PI) * 0.5) + " spm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - CX, r = Math.hypot(dx, y);
      if (r > 120 || r < 4) return retarget(null);
      let f = Math.atan2(y, dx) - Math.PI / 2;
      f = f - Math.PI * Math.round(f / Math.PI);
      retarget(clamp(f, MIN, MAX));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "kayakerg",
  means: "A kayak ergometer: the double-bladed shaft sweeps round until it points at the pointer, one blade dipping.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[109, 195], [132, 229], [215, 248], null],
  mount,
});
