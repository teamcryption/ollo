/**
 * Placido disc: a round keratoscope disc on a short handle, its face ringed
 * with concentric circles and a sighting hole through the middle. The pointer
 * is the patient's eye: the disc turns on its handle, on a spring, to face it,
 * clamped so its face stays in view, and the read-out gives the turn in
 * degrees. At rest the disc faces a little left, its sighting hole bright.
 * The slider is how stiff the turn's spring is.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, T = 5, Z0 = 82, REST = rad(62), SPAN = rad(62), N = 72;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = [[0, 0, 0], [8, 8, 0], [-8, -8, 0]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([R * Math.cos(a), R * Math.sin(a), Z0 + R], [R * Math.cos(a), R * Math.sin(a), Z0 - R]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the handle and its collar, then the disc on top of them
  put(solid(g), prism(P, front, disc(0, 0, 7.5), disc(0, 0, 6), 0, Z0 - R + 6));
  put(solid(g), prism(P, front, disc(0, 0, 9.5), disc(0, 0, 8), Z0 - R - 2, Z0 - R + 4));
  const body = mk("path", { class: "sil" }, g);
  const rim = mk("path", { class: "nf lo" }, g);
  const rngs = mk("path", { class: "nf lo" }, g);
  const hole = mk("path", { class: "nf hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function ring(f, off, r, n = N) {
    const c = Math.cos(f), s = Math.sin(f);
    return Array.from({ length: n }, (_, k) => {
      const t = (k / n) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
      return P(off * c - a * s, off * s + a * c, Z0 + b);
    });
  }

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const f = sp.x;
    body.setAttribute("d", poly(hull(ring(f, T / 2, R).concat(ring(f, -T / 2, R)))));
    rim.setAttribute("d", poly(ring(f, T / 2, R - 2)));
    rngs.setAttribute("d", [12, 20, 28, 36, 43].map((r) => poly(ring(f, T / 2, r, 48))).join(""));
    hole.setAttribute("d", poly(ring(f, T / 2, 4, 24)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, 0, Z0);
  let over = false;
  function retarget(p) {
    over = !!p && Math.abs(p[0] - o[0]) < 175 && p[1] > o[1] - 150 && p[1] < o[1] + 150;
    // facing +x+y (45°) looks at the viewer; screen left is +y, so a left pointer turns it up
    sp.t = over ? rad(45) + clamp(-(p[0] - o[0]) / 120, -1, 1) * SPAN : REST;
    read.textContent = over ? `${Math.round(((sp.t - rad(45)) * 180) / Math.PI)}°`.replace("-", "−") : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "placidodisc",
  means: "A Placido disc: a ringed keratoscope disc on a handle; it turns on its handle to face the pointer, and the read-out gives the angle.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[103, 143], [310, 157], [200, 140], null],
  mount,
});
