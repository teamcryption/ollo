/**
 * Ball coffee roaster: an iron sphere with a small charging door, on an axle
 * held by two posts over a brazier, a crank on the axle's near end. The
 * pointer's place across the roaster turns the crank: the sphere rolls on its
 * axle, its seams and door going round with it. At rest the sphere is bright;
 * once the pointer takes the crank, the crank is. The slider is how far one
 * sweep turns it.
 */
const { Cam, circ, clamp, fit, hull, open, poly, proj, rrect, spring, stepS, disposer, mk, pointer, register } = HL;
const R3 = (ring, z) => ring.map((q) => [q.u, q.v, z]);
const box = (x0, y0, x1, y1, r, z0, z1, b = 2) => { const a = rrect(x0, y0, x1, y1, r, 4); return { pts: R3(a, z0).concat(R3(a, z1)), cr: R3(rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.5), 4), z1) }; };
const rod = (a, b, r) => { const pts = []; for (const c of [a, b]) for (const q of circ(r, 10)) pts.push([c[0] + q.u, c[1] + q.v, c[2]], [c[0], c[1] + q.u, c[2] + q.v], [c[0] + q.u, c[1], c[2] + q.v]); return pts; };
const CX = 45, CY = 25, CZ = 50, R = 24, V = [0.612, 0.612, 0.5], REST = 0.15;
const dot3 = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [90, 50, 0], [90, 0, 12], [0, 50, 12], [CX, CY, CZ + R], [100, CY + 14, CZ + 14], [0, CY, 56]], 200, 166);
  const P = proj(C), pp = (p) => P(...p);
  const sil = (parent, pts, cls = "sil") => mk("path", { class: cls, d: poly(hull(pts.map(pp))) }, parent);
  const g = mk("g", {}, svg);

  // the brazier and its coals
  const tray = box(0, 0, 90, 50, 8, 0, 10, 2.5);
  sil(g, tray.pts);
  mk("path", { class: "nf lo", d: poly(tray.cr.map(pp)) }, g);
  let fl = "";
  [[28, 18, 5], [40, 30, 6], [54, 20, 5.5], [64, 32, 4.5], [32, 36, 4]].forEach(([x, y, r]) => { fl += poly(R3(circ(r, 18).map((q) => ({ u: q.u + x, v: q.v + y })), 10).map(pp)); });
  mk("path", { class: "nf lo", d: fl }, g);

  // far post and axle stub, the sphere, then the near stub, post and crank
  sil(g, rod([8, CY, 10], [8, CY, 56], 2.4));
  sil(g, rod([4, CY, CZ], [CX - R + 2, CY, CZ], 1.5));
  const sphere = [];
  for (let i = 1; i < 12; i++) for (let j = 0; j < 24; j++) { const a = (i / 12) * Math.PI, b = (j / 24) * Math.PI * 2; sphere.push([CX + R * Math.cos(a), CY + R * Math.sin(a) * Math.cos(b), CZ + R * Math.sin(a) * Math.sin(b)]); }
  sphere.push([CX + R, CY, CZ], [CX - R, CY, CZ]);
  const ball = sil(g, sphere);
  const seams = mk("path", { class: "nf lo" }, g), door = mk("path", { class: "nf" }, g);
  sil(g, rod([CX + R - 2, CY, CZ], [86, CY, CZ], 1.5));
  sil(g, rod([82, CY, 10], [82, CY, 56], 2.4));
  const arm = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN;
  const pt = (u, th) => [CX + R * Math.cos(u), CY + R * Math.sin(u) * Math.cos(th), CZ + R * Math.sin(u) * Math.sin(th)];
  function render(v) {
    if (v === last) return;
    last = v;
    const a = clamp(v * reach, 0, 1) * Math.PI * 3;
    let d = "";
    for (let k = 0; k < 3; k++) {
      const th = a + (k * Math.PI) / 3;
      let run = [];
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * Math.PI * 2;
        const q = [CX + R * Math.cos(u), CY + R * Math.sin(u) * Math.cos(th), CZ + R * Math.sin(u) * Math.sin(th)];
        if (dot3([q[0] - CX, q[1] - CY, q[2] - CZ]) > 0.5) run.push(P(...q)); else { if (run.length > 1) d += open(run); run = []; }
      }
      if (run.length > 1) d += open(run);
    }
    seams.setAttribute("d", d);
    const th = a + Math.PI / 6, c = pt(Math.PI / 2, th);
    if (dot3([c[0] - CX, c[1] - CY, c[2] - CZ]) > 6) {
      const ring = circ(0.3, 16).map((q) => pt(Math.PI / 2 + q.u, th + q.v));
      door.setAttribute("d", poly(ring.map(pp)));
    } else door.setAttribute("d", "");
    const end = [88, CY + 14 * Math.cos(a + 1), CZ + 14 * Math.sin(a + 1)];
    arm.setAttribute("d", poly(hull(rod([88, CY, CZ], end, 1.6).map(pp))));
    grip.setAttribute("d", poly(hull(rod(end, [end[0] + 9, end[1], end[2]], 2).map(pp))));
  }
  render(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); render(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(CX, CY, 30);
  let on = null;
  function aim(v) {
    on = v;
    sp.t = v === null ? REST : v;
    ball.classList.toggle("hi", v === null);
    arm.classList.toggle("hi", v !== null);
    grip.classList.toggle("hi", v !== null);
    read.textContent = v === null ? "rest" : Math.round(15 + 45 * v * reach) + "rpm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(Math.abs(sx - mid[0]) < 125 && Math.abs(sy - mid[1]) < 110 ? clamp((sx - mid[0] + 105) / 210, 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; render(sp.x); if (on !== null) aim(on); }, destroy: bag.dispose };
}

hairline({
  name: "ballroaster",
  means: "A ball coffee roaster: across the roaster the crank turns and the iron sphere rolls on its axle above the brazier.",
  rules: [1, 3, 4, 5],
  range: [0.4, 1, 1],
  tour: [[130, 155], [205, 150], [280, 160], null],
  mount,
});
