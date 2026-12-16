/**
 * Dictation machine: a cabinet dictaphone, a rounded cabinet under a deck, a
 * wax cylinder lying on its mandrel between two bearings, a guide rod behind
 * it, the reproducer riding the cylinder's top, and a speaking tube running
 * from the reproducer to a mouthpiece hung on the cabinet's front. The pointer
 * along the cylinder is where the stylus should be: the reproducer travels on
 * a spring and the cylinder turns as it goes. At rest it sits a third of the
 * way in, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous position (terrain's spring, along one axis); the
 * hit is on a fixed plane through the cylinder's top.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -17, X1 = 17, R = 6.5, ZC = 40.5, TOPZ = ZC + R, XS = -13, XE = 13, REST = -6, SECS = 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-27, -15, 0], [27, 15, 0], [27, -15, 0], [-27, 15, 0], [-23, -12, 52], [14, 23, 0], [8, 10, 64]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-24, -13, 24, 13, 4, 1.4, 0, 28);
  box(-27, -15, 27, 15, 3, 1, 28, 31);
  box(-24.2, -12.2, -21.8, -9.8, 0.8, 0.4, 31, 50);
  box(-22.5, -2, -19.5, 2, 0.8, 0.5, 31, 42);

  // the cylinder: two end rings in the y–z plane, hulled; the near end and the turning marks inside
  const end = (x, r) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return P(x, r * Math.cos(a), ZC + r * Math.sin(a)); });
  const cyl = mk("path", { class: "sil", d: poly(hull(end(X0, R).concat(end(X1, R)))) }, g);
  mk("path", { class: "nf lo", d: poly(end(X1, R - 1.6)) }, g);
  const marks = mk("path", { class: "nf lo" }, g);

  box(20.8, -12.2, 23.2, -9.8, 0.8, 0.4, 31, 50);
  box(-24, -12, 24, -10, 0.8, 0.4, 50, 52);
  box(19.5, -2, 22.5, 2, 0.8, 0.5, 31, 42);

  // the reproducer on the cylinder's top, its link to the rod, the tube, the hook and the mouthpiece
  const car = solid(g), link = mk("path", { class: "nf" }, g), tube = mk("path", { class: "nf" }, g);
  car.sil.classList.add("hi");
  mk("path", { class: "nf", d: seg(P(14, 13, 24), P(14, 18.5, 24)) }, g);
  const ring = (r, z) => circ(r, 24).map((q) => P(14 + q.u, 19 + q.v, z));
  const mouth = solid(g);
  mouth.sil.setAttribute("d", poly(hull(ring(1.8, 24).concat(ring(4.2, 14)))));
  mouth.cr.setAttribute("d", poly(ring(3.4, 14)));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const x = sp.x;
    if (Math.abs(x - last) < 1e-3) return;
    last = x;
    const [o, i] = rings(x - 4, -4, x + 4, 4, 1.6, 0.7);
    put(car, prism(P, front, o, i, TOPZ + 1, TOPZ + 7));
    link.setAttribute("d", seg(P(x, -4, TOPZ + 4), P(x, -11, 51)));
    const b = [[x, 0, TOPZ + 7], [x + 4, 12, TOPZ + 20], [14, 24, 40], [14, 19, 24]], pts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      pts.push(P(...[0, 1, 2].map((j) => w.reduce((s, wk, n) => s + wk * b[n][j], 0))));
    }
    tube.setAttribute("d", open(pts));
    // the cylinder turns with the travel: three marks along it, drawn where they face us
    let d = "";
    for (let k = 0; k < 3; k++) {
      const a = (x - XS) * 0.35 + (k * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
      if (0.612 * c + 0.5 * s > 0.15) d += seg(P(X0 + 1, R * c, ZC + R * s), P(X1 - 1, R * c, ZC + R * s));
    }
    marks.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane through the cylinder's top, read along x
  function retarget(x) {
    sp.t = x ?? REST;
    read.textContent = x == null ? "rest" : Math.round(((x - XS) / (XE - XS)) * SECS) + " s";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, TOPZ);
      retarget(x < -34 || x > 34 || y < -26 || y > 26 ? null : clamp(x, XS, XE));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dictaphone",
  means: "A dictation machine: the reproducer travels along the wax cylinder to the pointer, and the cylinder turns as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[178, 96], [226, 119], [200, 106], null],
  mount,
});
