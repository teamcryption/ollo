/**
 * Box mangle: an old laundry mangle, a long bed on two trestles with three
 * rollers lying across it, a heavy plank box riding on the rollers and a
 * crank wheel with a handle at the near end. The pointer's place along the
 * bed is where the box rolls to, on a spring; the rollers and the wheel turn
 * with it, and the read-out gives how far it has travelled. At rest the box
 * sits off-centre and the wheel is bright. The slider is how stiffly the box
 * follows.
 *
 * The pattern: a continuous slide (terrain's spring, on one position); the
 * hit is on the fixed plane of the bed's top.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 100, W = 36, BT = 26, R = 4, AZ = BT + R, BL = 44, BZ0 = AZ + R, BZ1 = BZ0 + 20, REST = 14, MIN = 3, MAX = X1 - BL - 3;
const RX = [24, 50, 76], WX = X1 + 4, WY = W / 2, WZ = 30, WR = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [WX + 10, W, 0], [WX + 10, 0, 0], [0, W, 0], [MIN, 0, BZ1], [WX, WY, WZ + WR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const circle = (f, n = 32) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));

  box(3, 3, 10, W - 3, 2, 0.8, 0, BT - 5);
  box(X1 - 10, 3, X1 - 3, W - 3, 2, 0.8, 0, BT - 5);
  const bed = box(0, 0, X1, W, 3, 1.2, BT - 5, BT);
  // three rollers lying across the bed, each with a mark on its near end that turns
  const rollers = RX.map((x) => {
    const s = solid(g);
    const ring = (y) => circle((a) => P(x + R * Math.cos(a), y, AZ + R * Math.sin(a)), 24);
    s.sil.setAttribute("d", poly(hull(ring(1).concat(ring(W - 1)))));
    const mark = mk("path", { class: "nf lo" }, s.g);
    return { x, mark };
  });
  const boxS = solid(g), planks = mk("path", { class: "nf lo" }, boxS.g);
  const wheel = solid(g), handle = solid(g);
  wheel.sil.setAttribute("d", poly(hull(circle((a) => P(WX, WY + WR * Math.cos(a), WZ + WR * Math.sin(a))).concat(circle((a) => P(WX + 3, WY + WR * Math.cos(a), WZ + WR * Math.sin(a)))))));
  // the wheel's stand: a post under it to the floor
  box(WX - 1, WY - 2.5, WX + 4, WY + 2.5, 1.5, 0.6, 0, WZ - WR + 1).g.before(wheel.g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(bx) {
    if (bx === last) return;
    last = bx;
    const [o, i] = rings(bx, 1, bx + BL, W - 1, 3, 1.2);
    put(boxS, prism(P, front, o, i, BZ0, BZ1));
    let d = "";
    for (const z of [BZ0 + 7, BZ0 + 13.5]) d += seg(P(bx + 2, W - 1, z), P(bx + BL - 2, W - 1, z));
    d += seg(P(bx + BL - 1, 4, BZ1 - 7), P(bx + BL - 1, W - 4, BZ1 - 7)) + seg(P(bx + BL - 1, 4, BZ1 - 13.5), P(bx + BL - 1, W - 4, BZ1 - 13.5));
    planks.setAttribute("d", d);
    const turn = -bx / R;
    for (const r of rollers) {
      const a = turn;
      r.mark.setAttribute("d", poly(circle((t) => P(r.x + R * Math.cos(t), W - 1, AZ + R * Math.sin(t)), 20)) + seg(P(r.x, W - 1, AZ), P(r.x + (R - 1) * Math.cos(a), W - 1, AZ + (R - 1) * Math.sin(a))));
    }
    const wa = bx / 7;
    let wd = poly(circle((a) => P(WX + 3, WY + (WR - 3) * Math.cos(a), WZ + (WR - 3) * Math.sin(a)))) + poly(circle((a) => P(WX + 3, WY + 2 * Math.cos(a), WZ + 2 * Math.sin(a)), 12));
    for (let k = 0; k < 5; k++) { const a = wa + (k / 5) * Math.PI * 2; wd += seg(P(WX + 3, WY + 2 * Math.cos(a), WZ + 2 * Math.sin(a)), P(WX + 3, WY + (WR - 3) * Math.cos(a), WZ + (WR - 3) * Math.sin(a))); }
    wheel.cr.setAttribute("d", wd);
    const hy = WY + (WR - 2) * Math.cos(wa), hz = WZ + (WR - 2) * Math.sin(wa);
    handle.sil.setAttribute("d", poly(hull(circle((a) => P(WX + 3, hy + 1.6 * Math.cos(a), hz + 1.6 * Math.sin(a)), 12).concat(circle((a) => P(WX + 11, hy + 1.6 * Math.cos(a), hz + 1.6 * Math.sin(a)), 12)))));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the bed's top, which never moves; the box centres under it
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BT);
    if (x < -10 || x > X1 + 10 || y < -16 || y > W + 16) return -1;
    return clamp(Math.round(x - BL / 2), MIN, MAX);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    sp.t = a < 0 ? REST : a;
    boxS.sil.classList.toggle("hi", a >= 0);
    wheel.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : Math.round((a - MIN) * 2.5) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "boxmangle",
  means: "A box mangle: the heavy box rolls along the rollers to where the pointer is, turning the rollers and the crank wheel.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1.6],
  tour: [[220, 179], [150, 160], [270, 190], null],
  mount,
});
