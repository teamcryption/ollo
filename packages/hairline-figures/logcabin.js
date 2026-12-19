/**
 * Log cabin: seven courses of round logs saddle-notched at the corners, their
 * ends standing past the walls, with a plank door, a window and a low roof
 * with a stone chimney. The pointer picks a course: the logs lift apart there,
 * the joints beside it opening less and later. At rest the roof stands a
 * little off the top course and one log is bright. The slider is the gap.
 *
 * The pattern: one of many in a stack (riffle); the hit is on the two near
 * walls' fixed planes, against the courses' closed heights.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, D = 5, R = 2.6, X = 54, Y = 40, E = 6, ZB = 2, REST = [0, 0, 0, 0, 0, 1.2, 0, 4], FAV = 4, STEP = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open1 = value;
  const C = Cam(45, 0.5, 2.52);
  const H = ZB + N * D + 2.5;
  fit(C, [[-10, -10, 0], [64, -10, 0], [64, 52, 0], [-10, 52, 0], [-6, 20, H + 46], [60, 20, H + 42]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const round = (pts, r = 1.4) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  // a log lying along an axis: the hull of its two round ends, and the near end's own edge
  const ringX = (x, y, z, r = R) => Array.from({ length: 20 }, (_, i) => P(x, y + r * Math.cos(i * Math.PI / 10), z + r * Math.sin(i * Math.PI / 10)));
  const ringY = (x, y, z, r = R) => Array.from({ length: 20 }, (_, i) => P(x + r * Math.cos(i * Math.PI / 10), y, z + r * Math.sin(i * Math.PI / 10)));
  const log = (k, alongX, at, from, to) => {
    const z = ZB + R + k * D + (alongX ? 0 : D / 2), par = mk("g", {}, g);
    const a = alongX ? ringX(from, at, z) : ringY(at, from, z), b = alongX ? ringX(to, at, z) : ringY(at, to, z);
    const s = mk("path", { class: "sil", d: poly(hull(a.concat(b))) }, par);
    const c = alongX ? ringX(to, at, z, R - 0.9) : ringY(at, to, z, R - 0.9);
    mk("path", { class: "nf lo", d: poly(c) }, par);
    courses[k].parts.push(par);
    return s;
  };
  const courses = Array.from({ length: N + 1 }, (_, k) => ({ k, parts: [], sil: [], gap: tween(REST[k]), last: NaN }));

  box(g, -8, -8, 62, 50, 0, ZB, 5, 1.4);
  box(g, 7, Y + 7, 23, Y + 11.5, 0, ZB, 0.8, 0.6);
  for (let k = 0; k < N; k++) { log(k, true, 0, -E, X + E); log(k, false, 0, -E, Y + E); }
  // the near walls: each long log, the cross log notched over it, then the ends that stand past the corner
  for (let k = 0; k < N; k++) {
    const c = courses[k];
    if (k < 4) c.sil.push(log(k, true, Y, -E, 8), log(k, true, Y, 22, X + E)); else c.sil.push(log(k, true, Y, -E, X + E));
    if (k) log(k - 1, false, X, Y + R, Y + E);
    c.sil.push(log(k, false, X, -E, Y + E));
    log(k, true, Y, X + R, X + E);
  }
  // the door stands on the floor; the window rides with its course
  box(g, 8, Y - 1, 22, Y + 2.6, ZB, ZB + 20, 0.6, 0.6);
  mk("path", { class: "nf lo", d: [12.6, 17.4].map((x) => seg(P(x, Y + 2.6, ZB + 1), P(x, Y + 2.6, ZB + 18.6))).join("") }, g);
  const win = mk("g", {}, g);
  box(win, X + 1, 12, X + 3.4, 28, ZB + 13, ZB + 26, 0.6, 0.6);
  mk("path", { class: "nf lo", d: round([[X + 3.4, 14, ZB + 15], [X + 3.4, 26, ZB + 15], [X + 3.4, 26, ZB + 24], [X + 3.4, 14, ZB + 24]]) + seg(P(X + 3.4, 20, ZB + 15), P(X + 3.4, 20, ZB + 24)) }, win);
  courses[3].parts.push(win);

  // the roof: a low gable over a log-filled end, with its chimney
  const up = mk("g", {}, g), zr = H + 15, ze = H - 1, ym = Y / 2, a = -8, b = X + 8, f = Y + 8, e = -8, t = 2.6;
  courses[N].parts.push(up);
  mk("path", { class: "sil", d: round([[a, ym, zr + t], [b, ym, zr + t], [b, e, ze], [a, e, ze]]) }, up);
  mk("path", { class: "sil", d: round([[X, e + 4, ze - 0.5], [X, f - 4, ze - 0.5], [X, ym, zr]]) }, up);
  mk("path", { class: "nf lo", d: [4.5, 9].map((z) => seg(P(X, 4 + z * 1.4 - 2, ze + z), P(X, 36 - z * 1.4 + 2, ze + z))).join("") }, up);
  const rs = mk("path", { class: "sil", d: round([[a, ym, zr + t], [a, f, ze], [a, f, ze - t], [b, f, ze - t], [b, ym, zr], [b, e, ze - t], [b, e, ze], [b, ym, zr + t]]) }, up);
  mk("path", { class: "nf lo", d: open([P(a, f, ze), P(b, f, ze), P(b, ym, zr + t)]) + [0.34, 0.67].map((k) => seg(P(a + 1, lerp(ym, f, k), lerp(zr + t, ze, k)), P(b - 1, lerp(ym, f, k), lerp(zr + t, ze, k)))).join("") }, up);
  courses[N].sil.push(rs);
  box(up, 8, 20, 17, 29, zr - 4, zr + 11, 1, 1);
  box(up, 7, 19, 18, 30, zr + 11, zr + 13.4, 1, 0.8);

  const B = register(stage, (_dt, now) => {
    let sum = 0, moving = false;
    for (const c of courses) {
      sum += tval(c.gap, now);
      if (!tdone(c.gap, now)) moving = true;
      if (sum === c.last) continue;
      c.last = sum;
      for (const p of c.parts) p.setAttribute("transform", `translate(0 ${(-sum * kz).toFixed(2)})`);
    }
    return moving;
  });
  bag.add(B.unregister);

  const [cx, cy] = P(X + R, Y + R, ZB), [qx, qy] = P(X + R, Y + R + 1, ZB), slope = Math.abs((qy - cy) / (qx - cx));
  function hit([sx, sy]) {
    const dx = Math.abs(sx - cx), z = (cy - slope * dx - sy) / kz;
    if (dx > 165 || z < -14 || z > N * D + 40) return -1;
    return clamp(Math.floor(z / D), 1, N);
  }
  let act = -2;
  function set(i, force) {
    if (i === act && !force) return;
    const now = performance.now(), from = i >= 0 ? i : act;
    act = i;
    let lift = 0;
    for (const c of courses) {
      const d = i <= c.k ? c.k - i : i - c.k - 1;
      const z = i < 0 ? REST[c.k] : c.k === 0 ? 0 : open1 * [1, 0.45, 0.2, 0.1][Math.min(3, d)];
      if (c.k <= i) lift += z;
      tset(c.gap, z, now, from < 0 ? 0 : Math.abs(c.k - from) * STEP);
      for (const s of c.sil) s.classList.toggle("hi", c.k === (i < 0 ? FAV : i));
    }
    read.textContent = i < 0 ? "rest" : Math.round(lift * 5) + " cm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { open1 = v; set(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "logcabin",
  means: "A cabin of notched logs: the courses lift apart at the one under the pointer, opening less the farther they are.",
  rules: [1, 2, 3, 5],
  range: [5, 7.5, 9],
  tour: [[110, 190], [280, 200], [200, 110], null],
  mount,
});
