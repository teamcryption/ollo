/**
 * Modular house: four finished modules side by side on one slab, each with its
 * own front and a strip of the shared sloping roof. The pointer picks a module
 * by where it is along the house: that one lifts clear of its bay, showing the
 * dashed outline and the anchor points it sits on, and the others rise a
 * little, staggered from it. At rest one module is part of the way out,
 * bright. The slider is how high the crane takes it.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the resting roof.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, W = 24, STEP = 27, D = 40, LO = 21, HI = 33, SL = 3;
const REST = [0, 1.5, 11, 0], FAV = 2, X1 = (N - 1) * STEP + W;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-5, -5, 0], [X1 + 5, -5, 0], [X1 + 5, D + 13, 0], [-5, D + 13, 0], [0, 0, SL + HI + 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [so, si] = rings(-5, -5, X1 + 5, D + 13, 4, 1.6);
  put(solid(g), prism(P, front, so, si, 0, SL));

  // the bays: what each module leaves behind on the slab
  for (let k = 0; k < N; k++) {
    const x = k * STEP, [b] = rings(x + 1.5, 1.5, x + W - 1.5, D - 1.5, 1, 0.5);
    mk("path", { class: "nf dash", d: poly(b.map((q) => P(q.u, q.v, SL))) }, g);
    for (const [u, v] of [[4, 5], [W - 4, 5], [4, D - 5], [W - 4, D - 5]]) place(flatDot(g, C, 1.2, "dot m"), P(x + u, v, SL));
  }

  const mods = [];
  for (let k = 0; k < N; k++) mods.push({ k, x: k * STEP, grp: mk("g", {}, g), z: tween(REST[k]), last: NaN });
  for (const m of mods) { m.body = solid(m.grp); m.face = mk("path", { class: "nf lo" }, m.grp); m.roof = solid(m.grp); }

  function draw(m, up) {
    if (up === m.last) return;
    m.last = up;
    const z = SL + 0.4 + up, a = m.x, b = m.x + W;
    const side = (x, pts, r) => fillet(pts, pts.map(() => r), 3).map(([y, h]) => P(x, y, z + h));
    const qy = (x0, x1, z0, z1) => poly([P(a + x0, D, z + z0), P(a + x1, D, z + z0), P(a + x1, D, z + z1), P(a + x0, D, z + z1)]);
    const qx = (y0, y1, z0, z1) => poly([P(b, y0, z + z0), P(b, y1, z + z0), P(b, y1, z + z1), P(b, y0, z + z1)]);
    const wall = [[0, 0], [0, HI], [D, LO], [D, 0]];
    put(m.body, { sil: poly(hull(side(a, wall, 0.8).concat(side(b, wall, 0.8)))), crease: "" });
    // four fronts: glazing, a door with a window, a pair of windows, sliding glass
    let d = [
      () => qy(3, 21, 4, 17) + seg(P(a + 12, D, z + 4), P(a + 12, D, z + 17)),
      () => qy(3, 10, 1, 17) + qy(13.5, 21, 8, 17),
      () => qy(3.5, 10.5, 6, 17) + qy(13.5, 20.5, 6, 17),
      () => qy(3, 21, 1, 17) + seg(P(a + 9, D, z + 1), P(a + 9, D, z + 17)) + seg(P(a + 15, D, z + 1), P(a + 15, D, z + 17)),
    ][m.k]();
    // the end that joins the next module has an opening; the last one, a window
    d += m.k < N - 1 ? qx(13, 25, 1, 18) : qx(9, 19, 9, 20) + qx(23, 33, 9, 17);
    m.face.setAttribute("d", d);
    const s = (HI - LO) / D, eave = [[-3, HI + 3 * s], [-3, HI + 3 * s + 2.6], [D + 4, LO - 4 * s + 2.6], [D + 4, LO - 4 * s]];
    const top = (x, y) => P(x, y, z + HI + 2.6 - y * s);
    put(m.roof, {
      sil: poly(hull(side(a - 0.6, eave, 0.8).concat(side(b + 0.6, eave, 0.8)))),
      crease: open([top(a + 0.6, D + 2.8), top(b - 0.8, D + 2.8), top(b - 0.8, -2)]) + seg(top(a + W / 2, D + 2.8), top(a + W / 2, -2)),
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const m of mods) { draw(m, tval(m.z, now)); if (!tdone(m.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    mods.forEach((m, k) => {
      const dd = Math.abs(k - a);
      tset(m.z, a < 0 ? REST[k] : dd === 0 ? lift : dd === 1 ? 4 : 0, now, from < 0 ? 0 : Math.abs(k - from) * 45);
      const on = k === (a < 0 ? FAV : a);
      m.body.sil.classList.toggle("hi", on);
      m.roof.sil.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : (lift / 5).toFixed(1) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, SL + (LO + HI) / 2);
      setActive(x < -10 || x > X1 + 12 || y < -14 || y > D + 34 ? -1 : clamp(Math.floor((x + 1.5) / STEP), 0, N - 1));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; if (act >= 0) setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "modularhouse",
  means: "A house of four modules on one slab: the module under the pointer lifts out of its bay, and the ones beside it rise a little.",
  rules: [1, 2, 3, 5],
  range: [14, 22, 28],
  tour: [[132, 124], [185, 150], [272, 194], null],
  mount,
});
