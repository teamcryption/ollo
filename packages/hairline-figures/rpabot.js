/**
 * RPA bot: a two-link SCARA arm on a column in the middle of a base plate,
 * with three stations round it: an in-tray of forms on the left, a stamp pad
 * with its hand stamp in front, an out-tray on the right. The arm carries one
 * form under its quill. The pointer picks a station by where it is across the
 * plate: the arm swings over it and the station goes bright. At rest the arm
 * hangs between in-tray and stamp, the carried form bright. The slider is how
 * long the swing takes.
 *
 * The pattern: a discrete choice of three (riffle) driving one arm; the hit is
 * nearest station by screen x, from the stations' fixed centres.
 */
const {
  Cam, circ, fit, prism, proj, rings, rrect, unproj, tdone, tset, tval, tween, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 34, L = 20, OFF = Math.acos(R / (2 * L)), ANG = [90, 45, 0], REST = 66;
const ST = ANG.map((a) => [R * Math.cos((a * Math.PI) / 180), R * Math.sin((a * Math.PI) / 180)]);
const COUNT = [5, 1, 3];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const link = (x0, y0, x1, y1, w, inset) => {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), c = Math.cos(a), s = Math.sin(a);
  const t = (ring) => ring.map((q) => ({ u: x0 + q.u * c - q.v * s, v: y0 + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  return [t(rrect(-w, -w, len + w, w, w, 5)), t(rrect(-w + inset, -w + inset, len + w - inset, w - inset, w - inset, 5))];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let dur = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-16, -16, -3], [48, 48, -3], [48, -16, -3], [-16, 48, -3], [0, 0, 40], [-10, 30, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(-16, -16, 48, 48, 10, 2);
  put(solid(g), prism(P, front, pr, pi, -3, 0));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.8, 32), 0, 3));
  put(solid(g), prism(P, front, circ(5, 32), null, 3, 28));

  // the stations, far to near
  const marks = [];
  const tray = (x, y, n) => {
    const s = solid(g), [r, i] = rings(x - 8, y - 7, x + 8, y + 7, 2.5, 1.2);
    put(s, prism(P, front, r, i, 0, 4));
    const [cr, ci] = rings(x - 6, y - 5, x + 6, y + 5, 1, 0.5);
    for (let k = 0; k < n; k++) put(solid(g), prism(P, front, cr, ci, 3 + k * 1.3, 4.3 + k * 1.3));
    return s;
  };
  marks[0] = tray(ST[0][0], ST[0][1], COUNT[0]);
  marks[2] = tray(ST[2][0], ST[2][1], COUNT[2]);
  {
    const [x, y] = ST[1], s = solid(g), [r, i] = rings(x - 8, y - 8, x + 8, y + 8, 3, 1.2);
    put(s, prism(P, front, r, i, 0, 6));
    const [sr, si] = rings(x - 4, y - 5, x + 4, y + 5, 1.2, 0.6);
    put(solid(g), prism(P, front, sr, si, 6, 9));
    put(solid(g), prism(P, front, disc(x, y, 1.4, 12), null, 9, 14));
    put(solid(g), prism(P, front, disc(x, y, 3.2), disc(x, y, 2.4), 14, 17.5));
    marks[1] = s;
  }

  // the arm: carried form, gripper, quill, two links, elbow cap
  const form = solid(g), pad = solid(g), quill = solid(g), l1 = solid(g), l2 = solid(g), cap = solid(g);
  const yaw = tween(REST, 700 * dur);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const ar = (a * Math.PI) / 180, tx = R * Math.cos(ar), ty = R * Math.sin(ar);
    const ex = L * Math.cos(ar - OFF), ey = L * Math.sin(ar - OFF);
    const [fr, fi] = rings(tx - 6, ty - 4.5, tx + 6, ty + 4.5, 1, 0.5);
    put(form, prism(P, front, fr, fi, 19.6, 20.8));
    put(pad, prism(P, front, disc(tx, ty, 3), disc(tx, ty, 2.2), 20.8, 22.5));
    put(quill, prism(P, front, disc(tx, ty, 1.5, 12), null, 22.5, 34));
    const [a1, b1] = link(0, 0, ex, ey, 5, 1.2), [a2, b2] = link(ex, ey, tx, ty, 4, 1);
    put(l1, prism(P, front, a1, b1, 28, 33));
    put(l2, prism(P, front, a2, b2, 33, 37));
    put(cap, prism(P, front, disc(ex, ey, 3), disc(ex, ey, 2.2), 37, 39));
  }

  const B = register(stage, (_dt, now) => { draw(tval(yaw, now)); return !tdone(yaw, now); });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -20 || x > 54 || y < -20 || y > 54) return -1;
    let b = -1, bd = Infinity;
    ST.forEach(([x0, y0], k) => { const d = Math.abs(P(x0, y0, 0)[0] - sx); if (d < bd) { bd = d; b = k; } });
    return b;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    yaw.dur = 700 * dur;
    tset(yaw, a < 0 ? REST : ANG[a], performance.now(), 0);
    marks.forEach((m, k) => m.sil.classList.toggle("hi", k === a));
    form.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : COUNT[a] + (COUNT[a] === 1 ? " form" : " forms");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { dur = v; }, destroy: bag.dispose };
}

hairline({
  name: "rpabot",
  means: "A process robot arm: it swings over the in-tray, stamp or out-tray under the pointer, carrying one form.",
  rules: [1, 4, 5, 8],
  range: [0.7, 1, 1.4],
  tour: [[134, 172], [200, 186], [266, 172], null],
  mount,
});
