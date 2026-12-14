/**
 * Bottle-top dispenser: a square reagent bottle with the dispenser screwed on
 * its neck, a valve block, the glass barrel with its plunger and cap, and the
 * delivery spout swinging out from the block. The pointer on the bench is
 * where to dispense: the spout swings to face it, the plunger rises with the
 * volume set by its distance, and a jet arcs from the nozzle down to it.
 * At rest the spout faces front, no jet, and the cap is bright. The slider is
 * the spring's stiffness.
 *
 * The pattern: a continuous aim and a level (spotlights' spring); the hit is
 * on the bench plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, ringAt, run, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 30, ZB = 54, ZN = 70, ZV = 88, ZBR = 100, ZBT = 132, AZ = 90, SL = 46, FRONT = Math.PI / 4;
const REST = { a: FRONT + 0.5, lift: 4 };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-B0, -B0, 0], [B0, B0, 0], [B0, -B0, 0], [-B0, B0, 0], [0, 0, ZBT + 28], [48, 48, 0], [92, 0, 0], [0, 92, 0]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (r, z0, z1, b = 1) => { const s = solid(g); put(s, prism(P, front, circ(r, 32), circ(r - b, 32), z0, z1)); return s; };

  // the bottle: body, tapering shoulder, neck
  const [bo, bi] = rings(-B0, -B0, B0, B0, 10, 1.6);
  put(solid(g), prism(P, front, bo, bi, 0, ZB));
  const foot = rrect(-B0, -B0, B0, B0, 10, 4), top = circ(10, 32), inner = circ(8.6, 32);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZB).concat(ringAt(P, top, ZN)))), crease: open(ringAt(P, run(inner, front), ZN)) });
  cyl(10, ZN - 1, ZN + 6);
  cyl(13, ZN + 6, ZV - 2, 1.2);
  const [vo, vi] = rings(-13, -11, 13, 11, 4, 1);
  put(solid(g), prism(P, front, vo, vi, ZV - 2, ZBR));
  // the barrel, plunger rod and cap (rod and cap move)
  cyl(9, ZBR, ZBT, 1.2);
  const rod = solid(g), cap = solid(g);
  // the spout and the jet
  const spout = mk("path", { class: "sil" }, g), nozzle = mk("path", { class: "sil" }, g), jet = mk("path", { class: "nf hi" }, g);

  function tube(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [-e[1], e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const ring = (c) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  }

  const ang = spring(REST.a, { k: 100 * value, c: 18 * Math.sqrt(value) }), lift = spring(REST.lift, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const jt = tween(0);
  let land = 60, key = "";
  function draw(now) {
    const j = tval(jt, now), k = [ang.x, lift.x, j, land].map((x) => x.toFixed(2)).join();
    if (k === key) return;
    key = k;
    const c = Math.cos(ang.x), s = Math.sin(ang.x), at = (r, z) => [r * c, r * s, z];
    const z = ZBT + lift.x;
    put(rod, prism(P, front, circ(3.2, 20), circ(2.4, 20), ZBT - 2, z));
    put(cap, prism(P, front, circ(11, 32), circ(9.8, 32), z, z + 9));
    spout.setAttribute("d", tube(at(8, AZ), at(SL, AZ), 3.2));
    nozzle.setAttribute("d", tube(at(SL, AZ + 1), at(SL + 1.5, AZ - 9), 2.6));
    const pts = [];
    for (let i = 0; i <= 24 * j; i++) { const t = i / 24; pts.push(P(...at(SL + 1.5 + (land - SL - 1.5) * t, (AZ - 10) * (1 - t * t) + 34 * t * (1 - t)))); }
    jet.setAttribute("d", pts.length > 1 ? open(pts) : "");
  }
  const B = register(stage, (dt, now) => { const a = stepS(ang, dt), b = stepS(lift, dt); draw(now); return a || b || !tdone(jt, now); });
  bag.add(B.unregister);

  function set(p) {
    const now = performance.now();
    if (!p) { ang.t = REST.a; lift.t = REST.lift; tset(jt, 0, now, 0); read.textContent = "rest"; }
    else {
      const [x, y] = p, r = Math.hypot(x, y);
      let a = Math.atan2(y, x), da = Math.atan2(Math.sin(a - FRONT), Math.cos(a - FRONT));
      if (Math.abs(da) < 0.6) da = da < 0 ? -0.6 : 0.6;
      ang.t = FRONT + clamp(da, -1.3, 1.3);
      land = clamp(r, 60, 92);
      const vol = clamp((land - 60) / 32, 0, 1) * 9 + 1;
      lift.t = vol * 1.9;
      tset(jt, 1, now, 0);
      read.textContent = vol.toFixed(1) + " ml";
    }
    cap.sil.classList.toggle("hi", !p);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y); set(r > 110 ? null : [x, y]); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { ang.k = lift.k = 100 * v; ang.c = lift.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bottletop",
  means: "A bottle-top dispenser: the plunger rises and a jet arcs from the swinging spout down to where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 302], [297, 305], [103, 305], null],
  mount,
});
