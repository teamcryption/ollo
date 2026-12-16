/**
 * Endoscope: a control handle standing on the desk, an angulation wheel on
 * its side, and the insertion tube running out from its foot along the desk,
 * ending in a jointed bending section and a lens tip. The tip bends toward
 * the pointer, joint by joint, on a spring. At rest it curls a little to one
 * side, its tip bright. The slider is the most it will bend.
 *
 * The pattern: a continuous aim on a spring, picked on the ground plane; the
 * joints repaint far to near as the curl changes.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = -52, HR = 10, HH = 46, TZ = 4.5, TR = 3.6, BX = 12, NS = 7, SL = 6, REST = 38;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a ring of radius r round centre c, square to the horizontal direction (dx, dy)
const ringH = (P, c, dx, dy, r, n = 22) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2;
  return P(c[0] - dy * r * Math.cos(t), c[1] + dx * r * Math.cos(t), c[2] + r * Math.sin(t));
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[HX - HR, -HR, 0], [HX + HR, HR, 0], [HX - HR, HR, HH], [BX + 44, 0, 0], [BX + 20, 34, 0], [BX + 20, -34, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(HX, 0, HR), disc(HX, 0, HR - 1.8), 0, HH));
  put(solid(g), prism(P, front, disc(HX, 0, 5), disc(HX, 0, 3.8), HH, HH + 6));
  // the angulation wheel on the +y side
  const wc = [HX, HR + 1, 32];
  mk("path", { class: "sil", d: poly(hull(ringH(P, [wc[0], wc[1] - 1, wc[2]], 0, 1, 8).concat(ringH(P, [wc[0], wc[1] + 4, wc[2]], 0, 1, 8)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringH(P, [wc[0], wc[1] + 4, wc[2]], 0, 1, 4)) }, g);
  // the straight run of the tube
  mk("path", { class: "sil", d: poly(hull(ringH(P, [HX + HR - 1, 0, TZ], 1, 0, TR).concat(ringH(P, [BX, 0, TZ], 1, 0, TR)))) }, g);
  const bend = mk("g", {}, g);
  const segs = Array.from({ length: NS }, (_, i) => ({ i, el: mk("path", { class: "sil" }, bend), z: 0 }));
  const tipEl = mk("path", { class: "nf hi" }, g), lens = mk("path", { class: "nf lo" }, g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const a = th.x;
    if (Math.abs(a - last) < 0.05) return;
    last = a;
    let x = BX, y = 0, h = 0;
    const step = rad(a) / NS;
    for (const s of segs) {
      const h1 = h + step, dx = Math.cos(h + step / 2), dy = Math.sin(h + step / 2);
      const x1 = x + dx * SL, y1 = y + dy * SL;
      s.el.setAttribute("d", poly(hull(ringH(P, [x, y, TZ], dx, dy, TR).concat(ringH(P, [x1, y1, TZ], dx, dy, TR)))));
      s.z = (x + x1 + y + y1) / 2;
      x = x1; y = y1; h = h1;
      s.end = [x, y, Math.cos(h), Math.sin(h)];
    }
    segs.slice().sort((p, q) => p.z - q.z).forEach((s) => bend.appendChild(s.el));
    const [ex, ey, dx, dy] = segs[NS - 1].end;
    // the tip's face is drawn only while it faces the viewer
    const show = 0.71 * dx + 0.71 * dy > -0.2;
    tipEl.setAttribute("d", show ? poly(ringH(P, [ex, ey, TZ], dx, dy, TR)) : "");
    lens.setAttribute("d", show ? poly(ringH(P, [ex, ey, TZ], dx, dy, 1.3, 14)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [gx, gy] = unproj(C, p[0], p[1], 0);
      over = gx > BX - 16 && Math.hypot(gx - BX, gy) < 90;
      if (over) th.t = clamp((Math.atan2(gy, gx - BX) * 180) / Math.PI * 1.6, -most, most);
    }
    if (!over) th.t = REST;
    read.textContent = over ? Math.round(th.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "endoscope",
  means: "A flexible endoscope on a desk: its jointed tip bends toward the pointer, joint by joint, and holds the angle.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 130],
  tour: [[189, 257], [319, 225], [250, 280], null],
  mount,
});
