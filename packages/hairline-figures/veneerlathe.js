/**
 * Veneer lathe: a peeler log held between two spindles over a bed, turning
 * against the knife, with the veneer sheet peeling off its underside and
 * running out across the table toward the viewer. The pointer pulls the sheet
 * out to where it is: the log turns (a check on its end face rotates) and
 * thins as it goes. At rest the log is bright. The slider is how quickly.
 *
 * The pattern: a continuous pull on a spring; the hit is on the table's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 30, X0 = -34, X1 = 34, R0 = 16, LMAX = 44, REST = 14, YB = 24, ZT = 12;
const radius = (L) => R0 - L * 0.07;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-50, -20, 0], [50, 74, 0], [50, -20, 0], [-50, 74, 0], [0, 0, ZC + R0], [-34, 0, ZC + R0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, r * Math.cos(a), ZC + r * Math.sin(a)); });
  const cyl = (x0, x1, r) => poly(hull(disc(x0, r).concat(disc(x1, r))));
  const block = (x0, y0, x1, y1, z0, z1, r = 3) => { const [a, b] = rings(x0, y0, x1, y1, r, 1); put(solid(g), prism(P, front, a, b, z0, z1)); };

  // bed, far pedestal and spindle, behind the log
  block(-50, -20, 50, 22, 0, 6, 5);
  block(-50, -7, -40, 7, 6, ZC - 3);
  mk("path", { d: cyl(-44, -34, 4.5) }, g);
  const log = solid(g), face = mk("path", { class: "nf lo" }, log.g);
  // the table and the sheet on it, then the near spindle and pedestal
  block(-36, YB, 36, 74, 0, ZT, 4);
  const sheet = solid(g);
  mk("path", { d: cyl(34, 44, 4.5) }, g);
  block(40, -7, 50, 7, 6, ZC - 3);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    const L = (last = sp.x), R = radius(L), th = 0.6 + L / R0;
    log.sil.setAttribute("d", cyl(X0, X1, R));
    const c = Math.cos(th), s = Math.sin(th);
    face.setAttribute("d", poly(disc(X1, R - 0.9)) + poly(disc(X1, R * 0.62)) + seg(P(X1, 5.5 * c, ZC + 5.5 * s), P(X1, (R - 1.6) * c, ZC + (R - 1.6) * s)));
    // the sheet leaves the log low on its near side, falls to the table and runs out
    const ys = R * 0.87, zs = ZC - R * 0.5, zt = ZT + 0.6, a = X0 + 2, b = X1 - 2, e = YB + L;
    const out = [[a, ys, zs], [a, YB, zt], [a, e, zt], [a, e, zt - 0.8], [b, e, zt - 0.8], [b, e, zt], [b, YB, zt], [b, ys, zs]];
    sheet.sil.setAttribute("d", poly(out.map((p) => P(...p))));
    sheet.cr.setAttribute("d", seg(P(a, YB, zt), P(b, YB, zt)) + seg(P(a, e, zt), P(b, e, zt)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT);
    if (x < -52 || x > 52 || y < -22 || y > 82) return null;
    return clamp(y - YB, 0, LMAX);
  }
  function aim(L) {
    sp.t = L ?? REST;
    log.sil.classList.toggle("hi", L === null);
    sheet.sil.classList.toggle("hi", L !== null);
    read.textContent = L === null ? "rest" : Math.round(radius(L) * 24) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "veneerlathe",
  means: "A veneer lathe: the pointer pulls the veneer sheet out across the table, and the log turns and thins as it peels.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[195, 116], [161, 193], [205, 256], null],
  mount,
});
