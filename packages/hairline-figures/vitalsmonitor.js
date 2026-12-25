/**
 * Patient monitor arm: a hospital bed with pillow and blanket, and beside its
 * head a floor column carrying a two-part articulated arm with a monitor on
 * its end, a heart trace on the screen. The pointer's direction from the
 * column swings the arm toward it on a spring, and its distance unfolds the
 * elbow. At rest the arm is half folded, the monitor bright. The slider is
 * how far the arm may swing.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle).
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, prism, proj, rad, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 14, PY = 22, AZ = 82, L1 = 34, L2 = 30, REST = [rad(18), 0.45];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rot = (ring, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = rad(value);
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, -4], [125, 0, -4], [0, 100, -4], [125, 100, -4], [PX, PY, AZ + 6], [PX + 64, PY, 84], [PX + 10, PY + 62, 84], [PX - 4, PY, 60]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const s = solid(g), [a, i] = rings2(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  function rings2(x0, y0, x1, y1, r, b) { return [rrect(x0, y0, x1, y1, r, 4), rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.2, r - b), 4)]; }

  box(0, 0, 125, 100, -4, 0, 4, 2);
  put(solid(g), prism(P, front, disc(PX, PY, 11), disc(PX, PY, 9), 0, 3));
  put(solid(g), prism(P, front, disc(PX, PY, 3), disc(PX, PY, 2), 3, AZ));
  put(solid(g), prism(P, front, disc(PX, PY, 4.5), disc(PX, PY, 3.5), AZ, AZ + 5));
  // the bed
  box(30, 39, 33, 85, 0, 36, 1, 0.5);
  box(33, 40, 112, 84, 0, 12, 2, 1);
  box(34, 41, 111, 83, 12, 19, 3, 1.2);
  box(37, 47, 51, 77, 19, 23.5, 4, 1.5);
  mk("path", { d: open([P(70, 41, 19), P(70, 83, 19), P(70, 83, 12)]), class: "nf lo" }, g);
  box(112, 39, 115, 85, 0, 22, 1, 0.5);

  const a1 = solid(g), j = solid(g), a2 = solid(g), stem = solid(g), mon = solid(g), face = mk("path", { class: "nf lo" }, g);
  mon.sil.classList.add("hi");
  const th = spring(REST[0]), ex = spring(REST[1]);
  let last = "";
  function draw() {
    const t = th.x, e = clamp(ex.x, 0, 1), key = t.toFixed(4) + e.toFixed(4);
    if (key === last) return;
    last = key;
    const bend = (1 - e) * rad(62), b1 = t - bend, b2 = t + bend;
    const jx = PX + L1 * Math.cos(b1), jy = PY + L1 * Math.sin(b1), ex2 = jx + L2 * Math.cos(b2), ey = jy + L2 * Math.sin(b2);
    const arm = (s, x, y, a, L, z0, z1) => put(s, prism(P, front, rot(rrect(-2.4, -2.4, L + 2.4, 2.4, 2.2, 4), x, y, a), rot(rrect(-1.6, -1.6, L + 1.6, 1.6, 1.4, 4), x, y, a), z0, z1));
    arm(a1, PX, PY, b1, L1, AZ + 1, AZ + 4);
    put(j, prism(P, front, disc(jx, jy, 3.4), disc(jx, jy, 2.4), AZ - 2, AZ + 5));
    arm(a2, jx, jy, b2, L2, AZ - 2, AZ + 1);
    put(stem, prism(P, front, disc(ex2, ey, 1.6), disc(ex2, ey, 1), 76, AZ - 2));
    put(mon, prism(P, front, rot(rrect(-2.5, -14, 2.5, 14, 2, 4), ex2, ey, t), rot(rrect(-1.6, -13, 1.6, 13, 1.2, 4), ex2, ey, t), 56, 76));
    const c = Math.cos(t), s = Math.sin(t), W = (v, z) => P(ex2 + 2.6 * c - v * s, ey + 2.6 * s + v * c, z);
    let d = "";
    if (front({ nu: c, nv: s })) {
      d = open([W(-11, 59), W(11, 59), W(11, 73), W(-11, 73), W(-11, 59)]);
      const tr = [[-10, 0], [-4, 0], [-2.5, 2], [-1, -4], [0.5, 7], [2, -3], [3.5, 0], [10, 0]];
      d += open(tr.map(([v, z]) => W(v, 66 + z)));
    }
    face.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m1 = stepS(th, dt), m2 = stepS(ex, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x >= 0 && x <= 125 && y >= 0 && y <= 100) {
        on = true;
        th.t = clamp(Math.atan2(y - PY, x - PX), rad(-10), rad(-10) + reach);
        ex.t = clamp(Math.hypot(x - PX, y - PY) / (L1 + L2), 0.25, 1);
      }
    }
    if (!on) { th.t = REST[0]; ex.t = REST[1]; }
    read.textContent = on ? Math.round((th.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = rad(v); }, destroy: bag.dispose };
}

hairline({
  name: "vitalsmonitor",
  means: "A bedside monitor on an articulated arm: it swings toward the pointer and unfolds over the bed as the pointer moves away.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 90],
  tour: [[209, 249], [150, 230], [300, 225], null],
  mount,
});
