/**
 * Plate spinning rig: a weighted bench with five tall rods of different
 * heights, a plate balanced on the tip of each, a mark on every rim. The
 * pointer picks a rod by where it is along the bench: its plate whirls round
 * and levels out, the plates beside it spin up a little after, staggered from
 * it. At rest the plates have slowed and wobble at uneven tilts, one bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (toaster); the hit is the nearest
 * rod by its fixed screen x.
 */
const {
  Cam, circ, clamp, fit, hull, poly, prism, proj, rad, rings, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid, facing,
} = HL;

const N = 5, STEP = 21, HT = [56, 66, 61, 72, 54], TILT = [24, 15, 28, 19, 22], AX = [30, 140, 250, 80, 200], RPM = [96, 120, 108, 132, 90], FAV = 3, PR = 9.5;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const X1 = (N - 1) * STEP;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-12, -10, 0], [X1 + 12, 10, 0], [-12, 10, 0], [X1 + 12, -10, 0], [0, -10, HT[0] + 6], [3 * STEP, -10, HT[3] + 6], [3 * STEP, 10, HT[3] + 6], [X1, 10, HT[4] + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-12, -9, X1 + 12, 9, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 6));

  // a tilted plate: local (u, v, h) turned by phi about a level axis at psi, then lifted to the rod's tip
  const tip = (u, v, h, phi, psi, x, z) => {
    const ax = Math.cos(psi), ay = Math.sin(psi), c = Math.cos(phi), s = Math.sin(phi);
    const dot = u * ax + v * ay;
    const cx = ay * h, cy = -ax * h, cz = ax * v - ay * u;
    return P(x + u * c + cx * s + ax * dot * (1 - c), v * c + cy * s + ay * dot * (1 - c), z + h * c + cz * s);
  };
  const plates = [];
  for (let k = 0; k < N; k++) {
    const x = k * STEP, grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, 0, 1.6, 12), disc(x, 0, 1, 12), 6, 8));
    put(solid(grp), prism(P, front, disc(x, 0, 0.8, 12), null, 8, HT[k]));
    const pl = solid(grp), mark = flatDot(grp, C, 1.4, "dot m");
    plates.push({ k, x, pl, mark, tilt: tween(TILT[k]), spin: tween(k * 1.3), to: k * 1.3, last: "" });
  }
  function draw(p, tl, sn) {
    const key = tl.toFixed(3) + "," + sn.toFixed(3);
    if (key === p.last) return;
    p.last = key;
    const phi = rad(tl), psi = rad(AX[p.k]), z = HT[p.k] + 0.4, ring = (r, h) => circ(r, 28).map((q) => tip(q.u, q.v, h, phi, psi, p.x, z));
    put(p.pl, { sil: poly(hull(ring(4, 0).concat(ring(PR, 2.6)))), crease: poly(ring(6.4, 1.3)) });
    place(p.mark, tip((PR - 1.4) * Math.cos(sn), (PR - 1.4) * Math.sin(sn), 2.4, phi, psi, p.x, z));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of plates) { draw(p, tval(p.tilt, now), tval(p.spin, now)); if (!tdone(p.tilt, now) || !tdone(p.spin, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const xs = plates.map((p) => P(p.x, 0, HT[p.k])[0]), yT = P(3 * STEP, -10, HT[3] + 10)[1] - 6, yB = P(X1, 10, 0)[1] + 8;
  function hit([sx, sy]) {
    if (sy < yT || sy > yB || sx < xs[0] - 22 || sx > xs[N - 1] + 22) return -1;
    let b = 0;
    xs.forEach((x, k) => { if (Math.abs(sx - x) < Math.abs(sx - xs[b])) b = k; });
    return b;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const p of plates) {
      const d = a < 0 ? 9 : Math.abs(p.k - a), delay = from < 0 ? 0 : Math.abs(p.k - from) * stag;
      tset(p.tilt, a < 0 ? TILT[p.k] : TILT[p.k] * clamp(d * 0.45, 0, 1), now, delay);
      if (a >= 0 && d < 3) { p.to += Math.PI * 2 * (d === 0 ? 2 : 0.5 / d); tset(p.spin, p.to, now, delay); }
      p.pl.sil.classList.toggle("hi", p.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : RPM[a] + " rpm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "platespinner",
  means: "A plate spinning rig: the plate on the rod under the pointer whirls and levels, its neighbours spin up a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 110], [200, 99], [262, 140], null],
  mount,
});
