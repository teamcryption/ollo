/**
 * Hat stretcher: a felt hat turned crown down, and in its band a wooden
 * stretcher block split in two halves, a centre screw between them with a
 * T-handle on top. The pointer turns the handle round the screw: the further
 * round it goes, the wider the halves spread and the oval of the band and
 * crown widens with them. At rest the handle sits a little turned, bright.
 * The slider is how quickly it follows (a stiffer or softer spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W0 = 20, D = 16, SMAX = 9, CZ = 24, BZ = 26, TOPZ = 40, HZ = 50, UREST = 1.3, TAU = Math.PI * 2;
const disc = (r, n = 24) => circ(r, n);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  const Wm = W0 + SMAX / 2;
  fit(C, [[-Wm - 13, -D - 13, 0], [Wm + 13, D + 13, 0], [Wm + 13, -D - 13, 0], [-Wm - 13, D + 13, 0], [0, 0, HZ + 4], [-14, -14, HZ + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the felt hat, crown down: a tapering crown, the brim round its band, the band's opening
  const crown = solid(g), brim = solid(g), band = mk("path", { class: "nf" }, g);
  // the stretcher: the far half, the centre screw, the near half, the handle
  const far = solid(g), shaft = solid(g), threads = mk("path", { class: "nf lo" }, g), near = solid(g), handle = solid(g), boss = solid(g);
  handle.sil.classList.add("hi");
  const [hr, hi] = rings(-14, -2.2, 14, 2.2, 2.2, 0.8);
  put(shaft, prism(P, front, disc(2.2), null, BZ, HZ));
  let t = "";
  for (let z = TOPZ + 1.5; z < HZ - 1; z += 1.8) t += open(ringAt(P, run(disc(2.2), front), z));
  threads.setAttribute("d", t);

  let drawn = NaN;
  function draw(u) {
    if (Math.abs(u - drawn) < 1e-4) return;
    drawn = u;
    const s = (SMAX * u) / TAU, W = W0 + s / 2, gap = 1 + s / 2;
    const foot = rrect(-W + 4, -D + 3.5, W - 4, D - 3.5, 11, 10), lip = rrect(-W, -D, W, D, 14, 10);
    crown.sil.setAttribute("d", poly(hull(ringAt(P, foot, 0).concat(ringAt(P, lip, CZ)))));
    const bo = rrect(-W - 13, -D - 13, W + 13, D + 13, 28, 14), bi = rrect(-W - 11.4, -D - 11.4, W + 11.4, D + 11.4, 26.4, 14);
    put(brim, prism(P, front, bo, bi, CZ, BZ));
    band.setAttribute("d", poly(ringAt(P, lip, BZ)));
    const [fo, fi] = rings(-W + 2.5, -D + 2.5, -gap, D - 2.5, 7, 1.2), [no, ni] = rings(gap, -D + 2.5, W - 2.5, D - 2.5, 7, 1.2);
    put(far, prism(P, front, fo, fi, BZ, TOPZ));
    put(near, prism(P, front, no, ni, BZ, TOPZ));
    const a = u + Math.PI / 4;
    put(handle, prism(P, front, turn(hr, a), turn(hi, a), HZ, HZ + 2.6));
    put(boss, prism(P, front, disc(3.4), disc(2.2), HZ + 2.6, HZ + 4));
  }
  const sp = spring(UREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's bearing round the screw, on the fixed plane of the handle; the turn wraps at the far side
  function aim(o) {
    const u = o ? clamp((((Math.atan2(o[1], o[0]) + (3 * Math.PI) / 4) % TAU) + TAU) % TAU, 0.2, TAU - 0.2) : UREST;
    sp.t = u;
    read.textContent = o ? (56 + (SMAX * u) / TAU / 2).toFixed(1) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], HZ); aim(Math.hypot(x, y) > 90 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hatstretcher",
  means: "A hat stretcher in a felt hat: the pointer turns its centre screw, and the two block halves spread the band wider.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[262, 150], [132, 116], [196, 40], null],
  mount,
});
