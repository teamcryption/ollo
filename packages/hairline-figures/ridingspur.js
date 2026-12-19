/**
 * Ridingspur: a riding spur lying on its side, the U-shaped heel band with a
 * strap button at each end, the neck reaching back from the heel and a star
 * rowel turning in the neck's fork. The pointer rolls the rowel: it spins on
 * a spring until a point faces the pointer, and the read-out is how fast it
 * turns on the way. At rest one point is cocked up, the rowel bright. The
 * slider is how far the rowel spins for the same move.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * a fixed radius round the rowel's rest hub, which never moves.
 */
const {
  Cam, clamp, fit, fillet, hull, poly, open, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 24, ARM = 22, ZB = 0, HB = 7, NECK = 30, RO = 15, RI = 5.5, PTS = 8, REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gear = value;
  const C = Cam(45, 0.5, 3.3);
  const HX = R + NECK, HZ = ZB + 16;
  fit(C, [[-ARM - 6, -R - 6, 0], [HX + RO, 0, HZ + RO], [HX + RO, 0, 0], [-ARM, R + 6, 0], [0, R, HB]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // the band: a U ribbon, cut at the heel into a far and a near half
  const band = (t0, t1, y) => {
    const top = [], bot = [];
    const at = (x, yy) => { top.push(P(x, yy, ZB + HB)); bot.push(P(x, yy, ZB)); };
    if (y < 0) at(-ARM, -R);
    for (let i = 0; i <= 12; i++) { const t = t0 + ((t1 - t0) * i) / 12; at(R * Math.cos(t), R * Math.sin(t)); }
    if (y > 0) at(-ARM, R);
    return { d: poly(top.concat(bot.reverse())), edge: open(top) };
  };
  const far = band(-Math.PI / 2, 0, -1), near = band(0, Math.PI / 2, 1);
  const button = (y) => {
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(P(-ARM + 3.5 * Math.cos(a), y, ZB + HB / 2 + 3.5 * Math.sin(a))); }
    return poly(pts);
  };
  mk("path", { d: far.d, class: "sil" }, g);
  mk("path", { d: button(-R - 1.2) }, g);
  mk("path", { d: near.d, class: "sil" }, g);
  mk("path", { d: open([P(R * 0.7, R * 0.7, ZB + HB - 1.6), P(R, 0, ZB + HB - 1.6)]), class: "nf lo" }, g);
  mk("path", { d: button(R + 1.2) }, g);
  // the neck: a tapering shank, rising to a fork round the rowel
  const neck = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; neck.push(P(R - 2, 3 * Math.cos(a), ZB + 4 + 3 * Math.sin(a)), P(HX - 7, 2 * Math.cos(a), HZ - 2 + 2 * Math.sin(a))); }
  mk("path", { d: poly(hull(neck)), class: "sil" }, g);
  const fork = (y) => mk("path", { d: poly(hull([P(HX - 9, y, HZ - 4), P(HX - 9, y, HZ), P(HX + 1.5, y, HZ - 1.5), P(HX + 1.5, y, HZ + 1.5)])), class: "sil" }, g);
  fork(-2.2);
  const back = mk("path", { class: "nf lo" }, g), star = mk("path", { class: "sil" }, g), hub = mk("path", { class: "nf" }, g);
  fork(2.2);
  const a = spring(REST);
  let last = NaN, on = false, prev = REST, rpm = 0, peak = 0;

  const ring = (th, y) => {
    const pts = [];
    for (let k = 0; k < PTS * 2; k++) { const r = k % 2 ? RI : RO, t = th + (k * Math.PI) / PTS; pts.push([HX + r * Math.cos(t), HZ + r * Math.sin(t)]); }
    return fillet(pts, pts.map((_, k) => (k % 2 ? 1.2 : 0.8)), 2).map(([x, z]) => P(x, y, z));
  };
  function draw() {
    if (a.x === last) return;
    last = a.x;
    back.setAttribute("d", poly(ring(a.x, -1.2)));
    star.setAttribute("d", poly(ring(a.x, 1.2)));
    const hp = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; hp.push(P(HX + 2 * Math.cos(t), 2.4, HZ + 2 * Math.sin(t))); }
    hub.setAttribute("d", poly(hp));
  }

  const hubS = P(HX, 0, HZ), ux = P(HX + 1, 0, HZ), uz = P(HX, 0, HZ + 1);
  const B = register(stage, (dt) => {
    const m = stepS(a, dt);
    draw();
    rpm = dt > 0 ? Math.abs(a.x - prev) / dt * 60 / (2 * Math.PI) : 0;
    prev = a.x;
    peak = Math.max(peak, rpm);
    if (on) read.textContent = Math.round(peak) + " rpm";
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    on = p !== null;
    if (on) {
      // the screen direction to the pointer, back into the rowel's x–z plane
      const dx = p[0] - hubS[0], dy = p[1] - hubS[1], ax = [ux[0] - hubS[0], ux[1] - hubS[1]], az = [uz[0] - hubS[0], uz[1] - hubS[1]];
      const det = ax[0] * az[1] - ax[1] * az[0], wx = (dx * az[1] - dy * az[0]) / det, wz = (ax[0] * dy - ax[1] * dx) / det;
      const want = Math.atan2(wz, wx), step = (2 * Math.PI) / PTS;
      let t = want + Math.round((a.t - want) / step) * step;
      t += gear * step * (wx > 0 ? 2 : -2);
      a.t = t;
      peak = 0;
    } else { a.t = REST + Math.round((a.t - REST) / ((2 * Math.PI) / PTS)) * ((2 * Math.PI) / PTS); }
    star.classList.add("hi");
    if (!on) read.textContent = "rest";
    B.wake();
  }
  let lastP = null;
  bag.add(pointer(stage, {
    move: (p) => {
      const near = Math.hypot(p[0] - hubS[0], p[1] - hubS[1]) < 110;
      const key = near ? Math.round(Math.atan2(p[1] - hubS[1], p[0] - hubS[0]) * 8) : null;
      if (key !== lastP) { lastP = key; aim(near ? p : null); }
    },
    leave: () => { lastP = null; aim(null); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { gear = v; }, destroy: bag.dispose };
}

hairline({
  name: "ridingspur",
  means: "A riding spur: the star rowel in the neck's fork spins on a spring until a point faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 2],
  tour: [[330, 96], [372, 196], [280, 200], null],
  mount,
});
