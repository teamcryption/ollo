/**
 * Self-checkout: a kiosk cabinet with a scanner glass on top, a bagging
 * shelf beside it and a screen on a pole. The pointer is the shopper: the
 * screen turns and tilts toward it on springs, and the scanner glass lights.
 * At rest the screen faces the aisle, bright. The slider is how far it turns.
 *
 * The pattern: a continuous aim (spotlights), picked on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = (c, A, B, N, u, v, w) => [0, 1, 2].map((j) => c[j] + A[j] * u + B[j] * v + N[j] * w);
function slab(P, c, A, B, N, ha, hb, ht, r, e) {
  const o = rrect(-ha, -hb, ha, hb, r, 4), i = rrect(-ha + e, -hb + e, ha - e, hb - e, Math.max(0.3, r - e), 4), pts = [];
  for (const s of [-ht, ht]) for (const q of o) pts.push(P(...V(c, A, B, N, q.u, q.v, s)));
  return { sil: poly(hull(pts)), crease: poly(i.map((q) => P(...V(c, A, B, N, q.u, q.v, ht)))) };
}

const POLE = [-12, -10], TOP = 92, REST = [45, 14];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-24, -18, 0], [56, 18, 0], [-24, 18, 0], [56, -18, 0], [-30, -30, TOP + 14], [6, 10, TOP + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-22, -16, 20, 16, 0, 44, 5, 2);
  const scan = box(-15, -10, 8, 11, 44, 46, 2, 1);
  box(22, -14, 54, 14, 0, 6, 4, 1.5);
  box(24, -10, 28, -6, 6, 34, 2, 0.8);
  box(24, -12, 52, 12, 34, 36.5, 4, 1.5);
  box(POLE[0] - 2.5, POLE[1] - 2.5, POLE[0] + 2.5, POLE[1] + 2.5, 46, TOP - 4, 2.4, 0.8);
  const scr = solid(g);
  const yaw = spring(REST[0]), tilt = spring(REST[1]);
  let last = "";

  function draw() {
    const key = yaw.x.toFixed(2) + "," + tilt.x.toFixed(2);
    if (key === last) return;
    last = key;
    const f = rad(yaw.x), t = rad(tilt.x);
    const N = [Math.cos(f) * Math.cos(t), Math.sin(f) * Math.cos(t), Math.sin(t)];
    const A = [-Math.sin(f), Math.cos(f), 0], B = [-Math.cos(f) * Math.sin(t), -Math.sin(f) * Math.sin(t), Math.cos(t)];
    put(scr, slab(P, [POLE[0], POLE[1], TOP], A, B, N, 17, 12, 1.6, 2.5, 1.4));
  }

  const L = register(stage, (dt) => { const a = stepS(yaw, dt), b = stepS(tilt, dt); draw(); return a || b; });
  bag.add(L.unregister);

  function aim(over) {
    if (over) {
      const dx = over[0] - POLE[0], dy = over[1] - POLE[1], d = Math.hypot(dx, dy);
      yaw.t = clamp(REST[0] + amp * (Math.atan2(dy, dx) * 180 / Math.PI - REST[0]), 0, 90);
      tilt.t = clamp(REST[1] + amp * (24 - d * 0.35), -6, 32);
      read.textContent = clamp(Math.round((over[0] + 70) / 16), 1, 9) + " items";
    } else { yaw.t = REST[0]; tilt.t = REST[1]; read.textContent = "rest"; }
    scr.sil.classList.toggle("hi", !over);
    scan.sil.classList.toggle("hi", !!over);
    L.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0); aim(Math.hypot(w[0] - 16, w[1]) < 90 ? w : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "selfcheckout",
  means: "A self-checkout kiosk: the screen turns and tilts toward the pointer while the scanner glass lights up.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[206, 295], [64, 253], [305, 274], null],
  mount,
});
