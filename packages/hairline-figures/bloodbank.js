/**
 * Blood bank: a tall glass-fronted fridge on a drawer plinth, a rail across
 * its top inside with five blood bags hanging from hooks, each bag holding a
 * different level. The pointer picks a bag by where it is along the fridge:
 * that bag slides forward to the glass and lifts on its hook, its neighbours
 * shift a little after it. At rest one bag hangs forward, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest screen x.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 82, D = 20, H = 90, ZB = 26, ZT = 87, N = 4, STEP = 15, X0 = 14, YB = 7, RAIL = 80;
const REST = [1, 8, 0, 2], LEVEL = [0.7, 0.85, 0.35, 0.55], FAV = 1, FWD = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, H], [0, D, H], [0, 0, H], [W, D, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // plinth with two drawers, then the cabinet's back and far side
  const pl = box(0, 0, W, D, 0, ZB, 4, 1.5);
  const dr = [[3, 27, 15], [3, 15, 3]].map(([z1, z0]) => [P(4, D, z0), P(W - 4, D, z0), P(W - 4, D, z1), P(4, D, z1)]);
  mk("path", { class: "nf lo", d: dr.map((q) => poly(fillet(q, [1.5, 1.5, 1.5, 1.5], 3))).join("") + seg(P(W / 2 - 6, D, 22), P(W / 2 + 6, D, 22)) + seg(P(W / 2 - 6, D, 10), P(W / 2 + 6, D, 10)) }, pl.g);
  box(0, 0, W, 3, ZB, ZT, 1.5, 0.6);
  box(0, 0, 3, D, ZB, ZT, 1.5, 0.6);
  mk("path", { class: "nf lo", d: seg(P(3, YB, RAIL), P(W - 3, YB, RAIL)) }, g);

  // the bags: a pillow profile in the x–z plane, given a thickness along y
  const bags = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    bags.push({ k, x: X0 + k * STEP, grp, hook: mk("path", { class: "nf lo" }, grp), sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), t: tween(REST[k]), last: NaN });
  }
  function profile(b, y, dy) {
    const zt = RAIL - 6 + dy * 0.5, zb = zt - 26;
    const pts = [[-5.5, zt], [5.5, zt], [6, zb + 5], [2, zb], [-2, zb], [-6, zb + 5]];
    return fillet(pts, [1.5, 1.5, 3, 1, 1, 3], 4).map(([u, z]) => [b.x + u, y, z]);
  }
  function draw(b, dy) {
    if (dy === b.last) return;
    b.last = dy;
    const y = YB + dy, near = profile(b, y + 1.6, dy), far = profile(b, y - 1.6, dy);
    const zt = RAIL - 6 + dy * 0.5, zb = zt - 26, lv = zb + 3 + LEVEL[b.k] * 19;
    b.sil.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    b.hook.setAttribute("d", seg(P(b.x, YB, RAIL), P(b.x, y, zt + 2)) + seg(P(b.x, y, zt + 2), P(b.x, y, zt)) + seg(P(b.x, y + 1.6, zb), P(b.x, y + 1.6, zb - 5)));
    b.cr.setAttribute("d", seg(P(b.x - 5.6, y + 1.6, lv), P(b.x + 5.6, y + 1.6, lv)));
  }

  // near side, the top, and the glass door's frame with its handle
  box(W - 3, 0, W, D, ZB, ZT, 1.5, 0.6);
  box(0, 0, W, D, ZT, H, 2, 1);
  const fr = [P(1.5, D, ZB + 1), P(W - 1.5, D, ZB + 1), P(W - 1.5, D, ZT - 1), P(1.5, D, ZT - 1)];
  const gl = [P(5, D, ZB + 4), P(W - 5, D, ZB + 4), P(W - 5, D, ZT - 4), P(5, D, ZT - 4)];
  mk("path", { class: "nf", d: poly(fillet(fr, [2, 2, 2, 2], 3)) }, g);
  mk("path", { class: "nf lo", d: poly(fillet(gl, [1.5, 1.5, 1.5, 1.5], 3)) }, g);
  const [ho, hi] = rings(6, D, 9, D + 2.5, 1, 0.4);
  put(solid(g), prism(P, front, ho, hi, ZB + 22, ZT - 22));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    bags.forEach((b) => { draw(b, tval(b.t, now)); if (!tdone(b.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = bags.map((b) => P(b.x, YB, RAIL - 20));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < STEP * 1.6 && Math.abs(mids[best][1] - sy) < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bags.forEach((b, k) => {
      const d = Math.abs(k - a), t = a < 0 ? REST[k] : d === 0 ? FWD : clamp(9 - 3.5 * d, 0, 6);
      tset(b.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bag " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bloodbank",
  means: "A glass blood bank fridge with bags on hooks: the bag under the pointer slides to the glass, its neighbours shift after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[185, 110], [236, 135], [159, 97], null],
  mount,
});
