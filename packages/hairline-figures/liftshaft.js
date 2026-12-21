/**
 * Lift shaft: a four-storey building sliced open from roof to pit. On the left
 * the shaft, with its guide rails, the car on its cables and the counterweight
 * behind it; on the right a landing on every floor, with sliding doors in the
 * shaft wall; on the roof the machine room. The pointer picks a floor by
 * height: the car rides to it, the counterweight runs the other way and the
 * landing's doors part. At rest the car waits at the ground floor, a rider in it, with its doors
 * ajar, bright. The slider is the time the doors wait.
 *
 * The pattern: one of many by height, a tween for the car; the hit reads the
 * building's cut face, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, F = 32, H = N * F, D = 30, SW = 44, W = 92, FAV = 0, CARH = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wait = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[-3, D, -6], [W, -3, -6], [W, D, -6], [4, 4, H + 17], [-3, -3, H + 4]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // the pit slab, the back wall and the shaft's outer wall, cut open toward us
  box(-3, -3, W, D, -6, 0, 2, 1.2);
  box(-3, -3, W, 0, 0, H, 0.6, 0.5);
  box(-3, 0, 0, D, 0, H, 0.6, 0.5);
  // guide rails with a bracket a floor, and the buffer in the pit
  let rail = "";
  for (const x of [5, 8, 36, 39]) rail += seg(P(x, 0.4, 2), P(x, 0.4, H - 2));
  line(rail);
  const cwRope = line("", "nf lo"), cw = solid(g), plates = line("", "nf lo", cw.g), rope = line("", "nf"), car = solid(g), face = line("", "nf lo", car.g);

  // the shaft wall, then the storeys from the ground up: doors, a window, one thing each
  box(SW, 0, SW + 3, D, 0, H, 0.6, 0.5);
  const X = SW + 3, doors = [];
  for (let k = 0; k < N; k++) {
    const z = k * F;
    if (k) box(X, 0, W, D, z - 3, z, 0.6, 0.6);
    line(fx(X, 5, z, 25, z + 23), "");
    doors.push({ leaf: [mk("path", {}, g), mk("path", {}, g)], o: tween(0), last: NaN, z });
    line(fx(X, 26.6, z + 10, 28.4, z + 14, 0.6));
    line(fy(0, 56, z + 11, 80, z + 25));
    line(seg(P(68, 0, z + 11), P(68, 0, z + 25)));
    if (k === 0) { box(58, 12, 78, 22, 0, 10); line(fy(22, 60, 2, 76, 8)); }
    if (k === 1) { box(56, 10, 82, 14, z, z + 12, 1.6); box(56, 14, 82, 24, z, z + 6, 1.8); }
    if (k === 2) {
      for (const [x, y] of [[62, 14], [77, 14]]) { box(x - 4, y - 4, x + 4, y + 4, z, z + 6, 2.4); line(poly(circ(6.5 * 1.66, 24).map((q) => { const c = P(x, y, z + 11.5); return [c[0] + q.u, c[1] + q.v]; })), ""); }
    }
    if (k === 3) { box(56, 10, 82, 24, z, z + 5, 1.6); box(57, 11, 63, 23, z + 5, z + 8, 1.6); }
  }
  // the roof, and the machine room over the shaft with its louvres
  box(-3, -3, W, D, H, H + 4, 2, 1.2);
  box(3, 3, SW, D - 4, H + 4, H + 17, 1.6, 1);
  line([8, 10.5, 13].map((z) => seg(P(9, D - 4, H + z), P(SW - 8, D - 4, H + z))).join(""));

  const at = tween(FAV);
  let last = NaN;
  function ride(t) {
    if (t === last) return;
    last = t;
    const z = t * F + 0.6, c = lerp(H - F + 2, 2, t / (N - 1));
    const [a, i] = rings(3, 7, SW - 3, D - 2, 1.6, 1), [e, j] = rings(13, 1, 31, 5, 0.8, 0.5);
    put(car, prism(P, front, a, i, z, z + CARH));
    const y = D - 2, m = SW / 2;
    const head = circ(2.6 * C.S, 20).map((q) => { const c = P(m + 4, y - 6, z + 18.5); return [c[0] + q.u, c[1] + q.v]; });
    const body = [P(m + 0.6, y - 6, z + 0.4), P(m + 0.6, y - 6, z + 13), P(m + 2, y - 6, z + 15.6), P(m + 6, y - 6, z + 15.6), P(m + 7.4, y - 6, z + 13), P(m + 7.4, y - 6, z + 0.4)];
    face.setAttribute("d", fy(y, 5.4, z + 2, SW - 5.4, z + CARH - 2.6) + seg(P(6, y - 4, z + 10), P(6, 9, z + 10)) + seg(P(SW - 6, y - 4, z + 10), P(SW - 6, 9, z + 10)) + fy(y, m - 15, z + 13, m - 6, z + 20, 0.6) + poly(head) + poly(body));
    rope.setAttribute("d", seg(P(m - 2, 16, z + CARH), P(m - 2, 16, H)) + seg(P(m + 2, 16, z + CARH), P(m + 2, 16, H)));
    put(cw, prism(P, front, e, j, c, c + 20));
    cwRope.setAttribute("d", seg(P(19, 3, c + 20), P(19, 3, H)) + seg(P(25, 3, c + 20), P(25, 3, H)));
    plates.setAttribute("d", [4, 8, 12, 16].map((h) => seg(P(13.6, 5, c + h), P(30.4, 5, c + h))).join(""));
  }
  function part(d, o) {
    if (o === d.last) return;
    d.last = o;
    const w = lerp(9.6, 1.6, o);
    d.leaf[0].setAttribute("d", fx(X, 5, d.z, 5 + w, d.z + 22.4, 0.5));
    d.leaf[1].setAttribute("d", fx(X, 25 - w, d.z, 25, d.z + 22.4, 0.5));
  }
  const B = register(stage, (_dt, now) => {
    ride(tval(at, now));
    let m = !tdone(at, now);
    for (const d of doors) { part(d, tval(d.o, now)); if (!tdone(d.o, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the floor under the pointer, read on the cut face y = D
  function hit([sx, sy]) {
    const u = Math.SQRT1_2 * C.S, x = clamp((sx - P(0, D, 0)[0]) / u, 0, W), z = (P(x, D, 0)[1] - sy) / (P(0, 0, 0)[1] - P(0, 0, 1)[1]);
    return z < -14 || z > H + 34 ? -1 : clamp(Math.floor(z / F), 0, N - 1);
  }
  let act = -2;
  function go(a) {
    if (a === act) return;
    const now = performance.now(), k = a < 0 ? FAV : a, first = act === -2;
    act = a;
    tset(at, k, now, 0);
    doors.forEach((d, j) => tset(d.o, j !== k ? 0 : a < 0 ? 0.6 : 1, now, first || j !== k ? 0 : wait));
    car.sil.classList.add("hi");
    read.textContent = a < 0 ? "rest" : "floor " + (a + 1);
    B.wake();
  }
  go(-1);
  bag.add(pointer(stage, { move: (p) => go(hit(p)), leave: () => go(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wait = v; }, destroy: bag.dispose };
}

hairline({
  name: "liftshaft",
  means: "A building sliced open down its lift shaft: the car rides to the pointer's floor and the landing doors part.",
  rules: [1, 2, 5, 6],
  range: [0, 250, 500],
  tour: [[204, 217], [204, 171], [204, 125], null],
  mount,
});
