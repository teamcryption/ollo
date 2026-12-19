/**
 * Shut the box: a low wooden tray with nine numbered flaps standing on a rail
 * along its back edge and a dice well in front. The pointer picks a flap by
 * where it is along the row: that flap and every flap before it flip down
 * flat onto the tray, spreading out from the one under the pointer, and the
 * read-out gives the points still standing. At rest two flaps are already
 * shut and one leans half over, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the flap whose
 * rest centre is nearest the pointer's screen x.
 */
const {
  Cam, fillet, fit, hull, open, poly, prism, proj, rings, rrect, unproj, tdone, tset, tval, tween, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, STEP = 8.5, W = 6.6, H = 15, T = 1.4, X0 = 6, XL = X0 * 2 + (N - 1) * STEP, Y1 = 40, TOP = 7, YH = 7.5;
const REST = [0, 0, 90, 0, 0, 0, 90, 0, 0], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, 0, 0], [XL, Y1, 0], [XL, 0, 0], [0, Y1, 0], [0, YH, TOP + H], [XL, YH, TOP + H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the tray: one rounded solid, its rim as the crease, a dice well in front
  const [tr, ti] = rings(0, 0, XL, Y1, 6, 2.2);
  const tray = solid(g);
  put(tray, prism(P, front, tr, ti, 0, TOP));
  mk("path", { class: "nf lo", d: poly(rrect(10, 27, 40, 36, 4, 6).map((q) => P(q.u, q.v, TOP))) }, tray.g);
  // the rail the flaps hang from, behind them
  const [rr, ri] = rings(2.5, 3.5, XL - 2.5, 5.8, 1, 0.5);
  put(solid(g), prism(P, front, rr, ri, TOP, TOP + 3));

  const outline = fillet([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], [0.6, 0.6, 2.2, 2.2], 4);
  const flaps = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g);
    flaps.push({ k, x: X0 + k * STEP, s, a: tween(REST[k]), last: NaN });
  }
  function draw(f, deg) {
    if (deg === f.last) return;
    f.last = deg;
    const t = (deg * Math.PI) / 180, sn = Math.sin(t), cs = Math.cos(t);
    const face = (off) => outline.map(([u, s]) => [f.x + u, YH + s * sn - off * cs, TOP + 0.3 + s * cs + off * sn]);
    const A = face(0), Bk = face(T);
    f.s.sil.setAttribute("d", poly(hull(A.concat(Bk).map((p) => P(...p)))));
    f.s.cr.setAttribute("d", open(Bk.filter((_, i) => i >= 10).map((p) => P(...p))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    flaps.forEach((f) => { draw(f, tval(f.a, now)); if (!tdone(f.a, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const cx = flaps.map((f) => P(f.x, YH, TOP + H / 2)[0]);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -4 || x > XL + 4 || y < -26 || y > Y1 + 4) return -1;
    let best = 0;
    cx.forEach((v, k) => { if (Math.abs(v - sx) < Math.abs(cx[best] - sx)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let pts = 0;
    flaps.forEach((f, k) => {
      const deg = a < 0 ? REST[k] : k <= a ? 90 : 0;
      if (a >= 0 && k > a) pts += k + 1;
      tset(f.a, deg, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      f.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : pts + " pts";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "shutthebox",
  means: "A shut-the-box tray: the flap under the pointer and every flap before it flip down flat, and the points left standing are counted.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[180, 95], [227, 119], [280, 145], null],
  mount,
});
