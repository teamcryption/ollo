/**
 * First steps: a play mat with a plump floor cushion at each end and a push
 * walker between them, a cart on four wheels with toy blocks in it and a
 * handle rising at the back. The walker rolls along the mat toward the
 * pointer, its wheels turning, and stops short of either cushion. At rest
 * it stands a little in from the left, its handle bright. The slider is
 * how far it may roll.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = 130, MY = 50, Y0 = 13, Y1 = 37, WR = 6.5, REST = 56, LO = 46, HI = 82;
const tube = (a, b, r) => { const pts = []; for (const p of [a, b]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = r * Math.cos(t), s = r * Math.sin(t); pts.push([p[0] + c, p[1] + s, p[2]], [p[0] + c, p[1], p[2] + s], [p[0], p[1] + c, p[2] + s]); } return pts; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, 0], [MX, MY, 0], [MX, 0, 0], [0, MY, 0], [LO - 22, Y0, 44], [HI - 22, Y0, 44]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [mo, mi] = rings(0, 0, MX, MY, 12, 2);
  put(solid(g), prism(P, front, mo, mi, 0, 2));
  const cushion = (x0, x1) => {
    const ft = rrect(x0 + 2, 6, x1 - 2, MY - 6, 8, 6), md = rrect(x0, 4, x1, MY - 4, 10, 6), tp = rrect(x0 + 3, 7, x1 - 3, MY - 7, 7, 6), ti = rrect(x0 + 5, 9, x1 - 5, MY - 9, 5, 6);
    put(solid(g), { sil: poly(hull(ringAt(P, ft, 2).concat(ringAt(P, md, 8), ringAt(P, tp, 13)))), crease: open(ringAt(P, run(ti, front), 13)) });
  };
  cushion(4, 26);
  const wg = mk("g", {}, g);
  cushion(MX - 26, MX - 4);

  // the walker, back to front: far wheels, far upright, cart, blocks, near upright, bar, near wheels
  const mkW = () => ({ rim: mk("path", {}, wg), sp: mk("path", { class: "nf lo" }, wg) });
  const farW = [mkW(), mkW()], farU = mk("path", { class: "sil" }, wg), cart = solid(wg);
  const blocks = [solid(wg), solid(wg), solid(wg)], nearU = mk("path", { class: "sil" }, wg), bar = mk("path", { class: "sil" }, wg);
  const nearW = [mkW(), mkW()];
  const sp = spring(REST);
  let last = NaN;
  function wheel(w, x, y, p) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(x + WR * Math.cos(a), y, WR + WR * Math.sin(a))); }
    w.rim.setAttribute("d", poly(pts));
    const a = -p / WR, s = WR * 0.75;
    w.sp.setAttribute("d", seg(P(x - s * Math.cos(a), y, WR - s * Math.sin(a)), P(x + s * Math.cos(a), y, WR + s * Math.sin(a))) +
      seg(P(x + s * Math.sin(a), y, WR - s * Math.cos(a)), P(x - s * Math.sin(a), y, WR + s * Math.cos(a))));
  }
  function draw(p) {
    if (p === last) return;
    last = p;
    [-9, 9].forEach((dx, i) => { wheel(farW[i], p + dx, Y0 - 1, p); wheel(nearW[i], p + dx, Y1 + 1, p); });
    const [o, i] = rings(p - 14, Y0, p + 14, Y1, 3, 1.2);
    put(cart, prism(P, front, o, i, 6, 17));
    [[-8, -2, 20, 7], [0, 6, 22, 6], [8, 12, 21, 5]].forEach(([a, b, y, h], k) => {
      const [bo, bi] = rings(p + a - 3 + 3 * (k === 1), y - 3, p + a + 3 + 3 * (k === 1), y + 3, 1.2, 0.6);
      put(blocks[k], prism(P, front, bo, bi, 17, 17 + h));
    });
    const top = (y) => [p - 22, y, 42];
    farU.setAttribute("d", poly(hull(tube([p - 12, Y0 + 2, 17], top(Y0 + 2), 1.3).map((q) => P(...q)))));
    nearU.setAttribute("d", poly(hull(tube([p - 12, Y1 - 2, 17], top(Y1 - 2), 1.3).map((q) => P(...q)))));
    bar.setAttribute("d", poly(hull(tube(top(Y0 - 1), top(Y1 + 1), 1.8).map((q) => P(...q)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let act;
  function setTarget(x) {
    const k = x === null ? null : Math.round(clamp((x - LO) / (HI - LO), 0, 1) * 6 * reach);
    if (k === act) return;
    act = k;
    sp.t = k === null ? REST : LO + ((HI - LO) * k) / 6;
    bar.classList.toggle("hi", true);
    read.textContent = k === null ? "rest" : "step " + (k + 1);
    B.wake();
  }
  setTarget(null);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    setTarget(x > -6 && x < MX + 6 && y > -10 && y < MY + 10 ? x : null);
  }
  bag.add(pointer(stage, { move, leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; act = undefined; }, destroy: bag.dispose };
}

hairline({
  name: "babyfirststeps",
  means: "A push walker on a play mat between two cushions: it rolls toward the pointer in steps, wheels turning, and stops short of the cushions.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[258, 224], [158, 174], [200, 195], null],
  mount,
});
