/**
 * Hot desks: a long shared table with five places on either side and a low
 * screen down its middle, before a wall of lockers. The pointer runs along
 * the table and fills it: the laptops open up to where it stands and the
 * stools slide out, in turn from the pointer. At rest the first two places
 * are taken, the near laptop bright. The slider is the stagger.
 *
 * The pattern: a count along a row (riffle), read on the table's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, mk, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const N = 5, L = 144, D = 112, TOP = 23, X0 = 12, STEP = 24, YM = 64, REST = 1, OPEN = 1.85, LW = 17, LD = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, 0, 62], [L, 0, 0], [0, D, 0], [L, D, -4], [L, 0, 56]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, 0, 0, L, D, -4, 0, 6, 1.4);

  // the locker wall: eight bays of three doors, each with its vents and pull, on a plinth
  box(g, 6, 4, L - 6, 18, 0, 4);
  box(g, 5, 3, L - 5, 19, 4, 58);
  const bay = (L - 14) / 8;
  let d = "", vents = "";
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const x = 7 + i * bay, z = 6 + j * 17, q = [[x + 0.8, z], [x + bay - 0.8, z], [x + bay - 0.8, z + 15.6], [x + 0.8, z + 15.6]].map(([a, h]) => P(a, 19, h));
    d += poly(fillet(q, [1, 1, 1, 1]));
    vents += seg(P(x + 5, 19, z + 12.4), P(x + bay - 5, 19, z + 12.4)) + seg(P(x + bay - 3.4, 19, z + 6), P(x + bay - 3.4, 19, z + 9));
  }
  line(g, d); line(g, vents);
  // one locker for each pair of places: its door swings open as they fill
  const doors = [2, 1, 2, 0, 1].map((j, i) => ({ x: 7.8 + (i + 1 + (i > 2)) * bay, z: 6 + j * 17, el: line(g, "", "sil"), last: NaN }));
  // two plants on top of the lockers
  for (const x of [26, 112]) {
    for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42, b = P(x, 11, 62), t = [b[0] + 19 * Math.sin(a), b[1] - 17 * Math.cos(a)], n = [Math.cos(a) * 2.8, Math.sin(a) * 2.8], m = [(b[0] + t[0]) / 2, (b[1] + t[1]) / 2]; line(g, poly(fillet([b, [m[0] + n[0], m[1] + n[1]], t, [m[0] - n[0], m[1] - n[1]]], [0.5, 4, 0.8, 4])), ""); }
    const pot = circ(5.5, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + 11 })), s = solid(g);
    put(s, prism(P, front, pot, circ(4.6, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + 11 })), 58, 64));
  }

  const back = mk("g", {}, g), mid = mk("g", {}, g), near = mk("g", {}, g);
  for (const [x, y] of [[X0 + 4, 46], [X0 + N * STEP - 4, 46], [X0 + 4, 82], [X0 + N * STEP - 4, 82]]) box(mid, x - 2, y - 2, x + 2, y + 2, 0, TOP - 3, 1.2, 0.6);
  box(mid, X0 - 2, 40, X0 + N * STEP + 2, 88, TOP - 3, TOP, 4, 1.2);
  const seats = [];
  const laps = mk("g", {}, mid), screen = mk("g", {}, mid), laps2 = mk("g", {}, mid);
  box(screen, X0 + 4, YM - 1, X0 + N * STEP - 4, YM + 1, TOP, TOP + 8, 0.9, 0.5);
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const x = X0 + (i + 0.5) * STEP, hinge = YM + s * 5, p = s < 0 ? laps : laps2;
    box(p, x - LW / 2, Math.min(hinge, hinge + s * LD), x + LW / 2, Math.max(hinge, hinge + s * LD), TOP, TOP + 1.2, 1.2, 0.9);
    const stool = mk("g", {}, s < 0 ? back : near), cyl = (r, z0, z1, b) => { const e = solid(stool), q = (k) => circ(k, 28).map((c) => ({ ...c, u: c.u + x, v: c.v + YM + s * 25 })); put(e, prism(P, front, q(r), b ? q(r - b) : null, z0, z1)); };
    cyl(5, 0, 1.4, 0.8); cyl(1.1, 1.4, 13); cyl(6.6, 13, 16, 1);
    seats.push({ i, s, x, hinge, stool, lid: line(p, "", "sil"), face: line(p, ""), t: tween(i < REST ? 1 : 0), last: NaN });
  }

  function draw(e, t) {
    if (t === e.last) return;
    e.last = t;
    const a = t * OPEN, at = (w, r) => P(e.x + w, e.hinge + e.s * r * Math.cos(a), TOP + 1.8 + r * Math.sin(a)), h = LW / 2;
    const thick = [[-h, 0], [h, 0], [h, LD], [-h, LD]].map(([w, r]) => at(w, r));
    e.lid.setAttribute("d", poly(fillet(thick, [0.5, 0.5, 2, 2])));
    e.face.setAttribute("d", e.s > 0 && a > 0.9 ? poly(fillet([[-h + 1.6, 1.8], [h - 1.6, 1.8], [h - 1.6, LD - 1.6], [-h + 1.6, LD - 1.6]].map(([w, r]) => at(w, r)), [0.8, 0.8, 0.8, 0.8])) : "");
    const o = P(0, 0, 0), q = P(0, e.s * 14 * t, 0);
    e.stool.setAttribute("transform", `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`);
  }
  function swing(q, t) {
    if (t === q.last) return;
    q.last = t;
    const w = bay - 1.6, a = t * 1.75, at = (r, z) => P(q.x + r * Math.cos(a), 19 + r * Math.sin(a), q.z + z);
    q.el.setAttribute("d", t < 0.01 ? "" : poly(fillet([at(0, 0), at(w, 0), at(w, 15.6), at(0, 15.6)], [1, 1, 1, 1])) + seg(at(w - 2.6, 6), at(w - 2.6, 9)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const e of seats) { draw(e, tval(e.t, now)); if (e.s > 0) swing(doors[e.i], tval(e.t, now)); if (!tdone(e.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -1;
  function fill(n) {
    if (n === act) return;
    act = n;
    const now = performance.now(), c = n || REST;
    for (const e of seats) {
      tset(e.t, e.i < c ? 1 : 0, now, Math.abs(e.i - c + 1) * stag);
      e.lid.classList.toggle("hi", e.i === c - 1 && e.s > 0);
    }
    read.textContent = n ? n * 2 + " seats" : "rest";
    B.wake();
  }
  fill(0);
  bag.add(pointer(stage, { move: (p) => fill(clamp(Math.floor((unproj(C, p[0], p[1], TOP)[0] - X0) / STEP) + 1, 1, N)), leave: () => fill(0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotdesking",
  means: "A long shared table before a locker wall: laptops, lockers and stools open up to the pointer, so the desks fill as it moves.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 90],
  tour: [[126, 143], [180, 180], [234, 215], null],
  mount,
});
