/**
 * Diving weights: a rack of five lead diving weights, each a tapered plate
 * with a lifting eye and a bolt, over a hook on a rail held by two footed
 * posts. The pointer adds load along the rail: every weight up to it drops
 * onto its hook, the rest rise clear, staggered out from the pointer. At
 * rest two hang on their hooks, the last one bright, and three wait above.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is each
 * weight's rest centre on screen, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, XS = [-36, -18, 0, 18, 36], RZ = 54, HZ = 43, PH = 26, Y0 = 2.5, Y1 = 6, LIFT = 18, FAV = 1;
const REST = [0, 0, 0.6 * LIFT, 0.85 * LIFT, LIFT];

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-60, -10, 0], [60, 10, 0], [60, -10, 0], [-60, 10, 0], [-56, 0, RZ + 4], [56, 0, RZ + 4], [-36, Y1, HZ + LIFT + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const part = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // far post and foot, the rail, the hooks
  part(-61, -10, -49, 10, 4, 1, 0, 3);
  part(-57.5, -3, -52.5, 3, 2.5, 0.8, 3, RZ + 4);
  part(-54, -2, 54, 2, 2, 0.6, RZ, RZ + 3.5);
  let hooks = "";
  for (const x of XS) hooks += open([P(x, 0, RZ), P(x, 0, HZ + 3), P(x, 1.5, HZ + 0.6), P(x, 3.8, HZ + 1.4), P(x, 4.4, HZ + 3.4)]);
  mk("path", { class: "nf", d: hooks }, g);

  const plates = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    return { k, x, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN };
  });
  // near post and foot
  part(49, -10, 61, 10, 4, 1, 0, 3);
  part(52.5, -3, 57.5, 3, 2.5, 0.8, 3, RZ + 4);

  function profile(x, y, top) {
    const b = top - PH, pts = [[-7.5, b], [7.5, b], [5.5, top], [-5.5, top]];
    return fillet(pts, [2.5, 2.5, 3, 3], 4).map(([u, z]) => [x + u, y, z]);
  }
  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    const top = HZ - 2 + lift, near = profile(s.x, Y1, top), far = profile(s.x, Y0, top);
    s.sil.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    const eye = [], bolt = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; eye.push(P(s.x + 2.4 * Math.cos(a), (Y0 + Y1) / 2, top + 2.6 + 2.4 * Math.sin(a))); bolt.push(P(s.x + 1.6 * Math.cos(a), Y1, top - 8 + 1.6 * Math.sin(a))); }
    s.cr.setAttribute("d", poly(near.map((p) => P(...p))) + poly(eye) + poly(bolt) + seg(P(s.x - 5, Y1, top - 20), P(s.x + 5, Y1, top - 20)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    plates.forEach((s) => { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const cx = XS.map((x) => P(x, Y1, HZ - 2 - PH / 2)[0]);
  function hit([sx, sy]) {
    const [, cy0] = P(-36, Y1, HZ + LIFT + 6), [, cy1] = P(36, Y1, HZ - PH - 8);
    if (sx < cx[0] - 30 || sx > cx[N - 1] + 30 || sy < cy0 - 40 || sy > cy1 + 40) return -1;
    let best = 0;
    cx.forEach((c, k) => { if (Math.abs(sx - c) < Math.abs(sx - cx[best])) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    plates.forEach((s, k) => {
      const z = a < 0 ? REST[k] : k <= a ? 0 : Math.min(LIFT, LIFT * (0.55 + 0.15 * (k - a)));
      tset(s.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) * 8 + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "divingweights",
  means: "A rack of lead diving weights: the pointer adds load, each weight up to it drops onto its hook, the rest rise clear.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[127, 132], [221, 179], [252, 194], null],
  mount,
});
