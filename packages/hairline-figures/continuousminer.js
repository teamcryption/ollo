/**
 * Continuous miner: a low crawler machine on two tracks, its conveyor tail
 * reaching up behind, and at the front a boom carrying the wide cutter drum,
 * picks set round it. The pointer's height over the machine is where the
 * seam is: the boom raises the drum toward it, or sumps it to the floor. At
 * rest the drum sits down at the floor, bright. The slider is the boom's
 * top angle.
 *
 * The pattern: one continuous angle on a spring, read from the pointer's
 * screen height against the boom pivot's fixed screen point.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 66, PZ = 16, BL = 26, RD = 8.5, REST = -10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let topA = value;
  const C = Cam(45, 0.5, 2.6);
  const ext = [[-20, -22, 0], [70, -22, 0], [70, 22, 0], [-20, 22, 0], [-20, 0, 30]];
  for (const e of [-12, 40]) for (const y of [-22, 22]) ext.push([PX + BL * Math.cos(rad(e)) + RD, y, PZ + BL * Math.sin(rad(e)) + RD], [PX + BL * Math.cos(rad(e)), y, PZ + BL * Math.sin(rad(e)) - RD]);
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  /** A flat slab in the x–z plane tilted by t about (x, z), from u0 to u1 along it, y0 to y1 across, th thick. */
  function slab(x, z, t, u0, u1, y0, y1, th, r) {
    const c = Math.cos(t), s = Math.sin(t), lay = (ring, h) => ring.map((q) => P(x + q.u * c - h * s, q.v, z + q.u * s + h * c));
    const o = rrect(u0, y0, u1, y1, r, 6), i = rrect(u0 + 1.2, y0 + 1.2, u1 - 1.2, y1 - 1.2, r - 1.2, 6);
    return { sil: poly(hull(lay(o, -th / 2).concat(lay(o, th / 2)))), crease: poly(lay(i, th / 2)) };
  }
  const track = (y0, y1) => { const t = box(2, y0, 66, y1, 0, 12, 6, 1.4); mk("path", { class: "nf lo", d: open([P(8, y1, 3), P(60, y1, 3)]) }, t.g); };

  // far to near: the conveyor tail, the far track, the body and its canopy, the near track
  put(solid(g), slab(4, 18, rad(-158), 0, 26, -7, 7, 3, 2));
  track(-20, -13);
  box(0, -14, 68, 14, 6, 20, 5, 1.5);
  box(44, 4, 60, 13, 20, 27, 3, 1.1);
  track(13, 20);
  const boom = solid(g), drum = solid(g), picks = mk("path", { class: "nf lo" }, drum.g);
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const t = rad(a);
    put(boom, slab(PX, PZ, t, -4, BL, -9, 9, 6, 3));
    const cx = PX + BL * Math.cos(t), cz = PZ + BL * Math.sin(t);
    const ring = (y) => Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * Math.PI * 2; return P(cx + RD * Math.cos(q), y, cz + RD * Math.sin(q)); });
    put(drum, { sil: poly(hull(ring(-21).concat(ring(21)))), crease: open([P(cx - 1, -20, cz + RD * 0.7), P(cx - 1, 20, cz + RD * 0.7)]) });
    let d = "";
    for (let k = 0; k < 7; k++) for (const q of [0.25, 0.9]) {
      const y = -18 + k * 6 + (q > 0.5 ? 3 : 0), ang = q + k * 0.5, nx = Math.cos(ang), nz = Math.sin(ang);
      if (0.61 * nx + 0.5 * nz > 0.2) d += seg(P(cx + RD * nx, y, cz + RD * nz), P(cx + (RD + 1.8) * nx, y, cz + (RD + 1.8) * nz));
    }
    picks.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let on = null;
  function aim(p) {
    let a = REST;
    if (p) { const c = P(PX, 0, PZ); a = clamp((c[1] - p[1]) * 0.4, -12, topA); }
    sp.t = a;
    const act = !!p;
    if (act !== on) { on = act; boom.sil.classList.toggle("hi", act); drum.sil.classList.toggle("hi", !act); }
    read.textContent = act ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { topA = v; sp.t = Math.min(sp.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "continuousminer",
  means: "A continuous miner on its tracks: the boom raises the cutter drum toward the pointer's height, or sumps it to the floor.",
  rules: [1, 3, 5, 8],
  range: [20, 30, 40],
  tour: [[285, 143], [296, 113], [280, 230], null],
  mount,
});
