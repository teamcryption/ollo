/**
 * Clinical trial lab: a bench with cabinet doors, four vial racks on its top,
 * each with a different number of capped vials and empty slots, and at its
 * end a lab fridge standing open with shelves and stored racks. The pointer
 * picks a rack by where it stands: it lifts toward the fridge, its
 * neighbours lift a little, staggered from it. At rest one rack is raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), as cloches.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, TZ = 34, FULL = [6, 4, 5, 3], FAV = 2, LIFT = 14;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[-2, -2, 0], [176, -2, 0], [-2, 76, 0], [176, 76, 0], [6, 10, TZ + 6 + 19 + LIFT], [154, 0, 84]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(g, 0, 0, 130, 36, 0, 30, 2, 1);
  let doors = "";
  for (let i = 0; i < 4; i++) { const x0 = i * 32 + 4, x1 = x0 + 26; doors += poly([P(x0, 36, 4), P(x1, 36, 4), P(x1, 36, 26), P(x0, 36, 26)]); }
  mk("path", { d: doors, class: "nf lo" }, g);
  box(g, -2, -2, 132, 38, 30, TZ, 2, 1);

  const racks = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), x0 = 6 + k * 31;
    racks.push({ k, x0, grp, z: tween(k === FAV ? LIFT * 0.7 : 0), last: NaN, body: null });
  }
  function drawRack(r, lift) {
    if (lift === r.last) return;
    r.last = lift;
    r.grp.replaceChildren();
    const z0 = TZ + lift;
    r.body = box(r.grp, r.x0, 10, r.x0 + 26, 26, z0, z0 + 6, 2, 1);
    r.body.sil.classList.toggle("hi", r.k === (act < 0 ? FAV : act));
    let n = 0, holes = "";
    for (const y of [14, 22]) for (let j = 0; j < 3; j++) {
      const x = r.x0 + 5 + j * 8;
      if (n++ < FULL[r.k]) {
        put(solid(r.grp), prism(P, front, disc(x, y, 2.6), disc(x, y, 1.8), z0 + 4, z0 + 16));
        put(solid(r.grp), prism(P, front, disc(x, y, 3.1), disc(x, y, 2.3), z0 + 16, z0 + 19));
      } else holes += poly(ringAt(P, disc(x, y, 2.6), z0 + 6));
    }
    if (holes) mk("path", { d: holes, class: "nf lo" }, r.grp);
  }

  // the fridge, open: shelves and two stored racks, then the door swung out on its left hinge
  const fr = mk("g", {}, g);
  box(fr, 134, 0, 174, 36, 0, 84, 2.5, 1);
  mk("path", { d: poly([P(137, 36, 4), P(171, 36, 4), P(171, 36, 80), P(137, 36, 80)]) }, fr);
  mk("path", { d: [24, 44, 64].map((z) => seg(P(137, 36, z), P(171, 36, z))).join(""), class: "nf lo" }, fr);
  box(fr, 140, 26, 160, 35, 24, 28, 1.2, 0.5); box(fr, 142, 26, 162, 35, 44, 48, 1.2, 0.5);
  box(fr, 134, 36, 137, 74, 2, 82, 1.2, 0.6);
  box(fr, 137, 64, 139, 67, 32, 52, 0.6, 0.25);

  let act = -2;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of racks) { drawRack(r, tval(r.z, now)); if (!tdone(r.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => P(r.x0 + 13, 18, TZ + 10));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? LIFT * 0.7 : 0) : dd === 0 ? LIFT : dd === 1 ? 4 : 0;
      tset(r.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.last = NaN;
    });
    read.textContent = a < 0 ? "rest" : FULL[a] + " vials";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "drugtrial",
  means: "A trial lab bench with vial racks beside an open fridge: the rack under the pointer lifts, and its neighbours lift a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[137, 100], [215, 140], [258, 171], null],
  mount,
});
