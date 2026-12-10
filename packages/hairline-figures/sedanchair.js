/**
 * Sedan chair: a carrying chair, a cabin on two long poles under a tapered
 * roof, a side window and a front door. The pointer is where the door should
 * swing: it opens toward it on a spring, and settles back ajar when the
 * pointer leaves. The slider is how quickly it follows.
 *
 * The pattern: one continuous aim (terrain's spring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, D = 26, ZC = 46, HX = W + 1, HY = 3, DW = 20, DZ0 = 8, DZ1 = 40, REST = 24, MAX = 100, REACH = 110;
const rad = Math.PI / 180;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-34, -5, 24], [W + 34, D + 5, 28], [0, D, 0], [W, 0, 0], [W / 2, D / 2, ZC + 14], [HX + DW, HY, DZ1], [HX + DW, HY - 4, DZ0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pole = (y) => { const [r, i] = rings(-34, y - 1.8, W + 34, y + 1.8, 1.8, 0.6); put(solid(g), prism(P, front, r, i, 24, 27.6)); };
  pole(-3.5);
  const [cr, ci] = rings(0, 0, W, D, 4, 1.4);
  put(solid(g), prism(P, front, cr, ci, 0, ZC));
  const [rr, ri] = rings(-2, -2, W + 2, D + 2, 5, 1.4);
  put(solid(g), prism(P, front, rr, ri, ZC, ZC + 3));
  // the roof tapers to a finial
  const foot = rrect(-1, -1, W + 1, D + 1, 5, 6), top = rrect(8, 6, W - 8, D - 6, 4, 6), inner = rrect(9, 7, W - 9, D - 7, 3, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZC + 3).concat(ringAt(P, top, ZC + 10)))), crease: open(ringAt(P, run(inner, front), ZC + 10)) });
  put(solid(g), prism(P, front, disc(W / 2, D / 2, 2.2), null, ZC + 10, ZC + 14));
  // the side window, and the doorway the door uncovers
  mk("path", { class: "nf lo", d: poly(fillet([P(7, D, 18), P(23, D, 18), P(23, D, 36), P(7, D, 36)], [2, 2, 2, 2])) }, g);
  mk("path", { class: "nf lo", d: poly(fillet([P(W, 4, DZ0), P(W, 22, DZ0), P(W, 22, DZ1), P(W, 4, DZ1)], [2, 2, 2, 2])) }, g);
  const door = solid(g);
  door.sil.classList.add("hi");
  const win = mk("path", { class: "nf lo" }, g);
  pole(D + 3.5);

  const DR = rings(0, -0.9, DW, 0.9, 0.8, 0.3);
  const o = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(o.x - drawn) < 0.05) return;
    drawn = o.x;
    const a = (90 - o.x) * rad, c = Math.cos(a), s = Math.sin(a);
    put(door, prism(P, front, turn(DR[0], a, HX, HY), turn(DR[1], a, HX, HY), DZ0, DZ1));
    // the door's window, on whichever face looks at us
    const side = s - c > 0 ? 1 : -1, nx = s * side, ny = -c * side;
    const at = (u, z) => P(HX + c * u + nx, HY + s * u + ny, z);
    win.setAttribute("d", poly(fillet([at(4, 22), at(16, 22), at(16, 35), at(4, 35)], [2, 2, 2, 2])));
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { o.t = REST; read.textContent = "rest"; }
    else {
      const ang = Math.atan2(p[1] - HY, p[0] - HX) / rad;
      o.t = clamp(90 - ang, 8, MAX);
      read.textContent = Math.round(o.t) + "°";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.hypot(x - W / 2, y - D / 2) > REACH ? null : [x, y]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { o.k = 100 * v; o.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sedanchair",
  means: "A sedan chair on its poles: the front door swings open toward the pointer, and settles back ajar when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[220, 160], [270, 190], [200, 215], null],
  mount,
});
