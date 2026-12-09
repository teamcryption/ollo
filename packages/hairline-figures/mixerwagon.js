/**
 * Mixer wagon: a feed mixer wagon, a flared tub on a chassis with two wheels
 * and a drawbar, and on the tub's near side a discharge door that slides
 * along its rail over the opening. The pointer sets how far it is open: along
 * the wagon from the back to the drawbar, the door slides further aside. At
 * rest it stands a little open, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide on one spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 10, Z1 = 36, DX0 = -24, DW = 16, DZ0 = 19, DZ1 = 31, MAX = 18, REST = 4;
const yAt = (z) => 11 + (6 * (z - Z0)) / (Z1 - Z0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-33, -17, 0], [46, 17, 0], [-33, 17, 0], [46, -17, 0], [-33, -17, Z1], [33, 17, Z1], [-33, 17, Z1], [33, -17, Z1], [0, 0, Z1 + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (x, y0, y1) => {
    const ring = (y, r) => circ(r, 28).map((q) => P(x + q.u, y, 8 + q.v));
    mk("path", { class: "sil", d: poly(hull(ring(y0, 8).concat(ring(y1, 8)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(y1 + 0.1, 3.5)) }, g);
  };
  wheel(8, -15, -12);
  const [cr, ci] = rings(-30, -9, 30, 9, 3, 1);
  put(solid(g), prism(P, front, cr, ci, 6, Z0));
  const foot = rrect(-27, -11, 27, 11, 6, 6), top = rrect(-33, -17, 33, 17, 8, 6), inner = rrect(-31, -15, 31, 15, 6, 6);
  const tub = solid(g);
  put(tub, { sil: poly(hull(ringAt(P, foot, Z0).concat(ringAt(P, top, Z1)))), crease: open(ringAt(P, run(inner, front), Z1)) });
  // the auger's tip, standing up out of the feed
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), Z1 + 1, Z1 + 2.4));
  put(solid(g), prism(P, front, circ(1.8, 16), null, Z1 + 2.4, Z1 + 7.5));
  // the door's plane is the tub's slanted near side
  const F = (x, z, off) => P(x, yAt(z) + off, z);
  const face = (x0, z0, x1, z1, r, off) => rrect(x0, z0, x1, z1, r, 4).map((q) => F(q.u, q.v, off));
  mk("path", { class: "nf lo", d: poly(face(DX0, DZ0, DX0 + DW, DZ1, 1.5, 0.15)) }, g);
  mk("path", { class: "nf lo", d: seg(F(DX0 - 2, DZ1 + 1.6, 0.2), F(DX0 + DW + MAX + 2, DZ1 + 1.6, 0.2)) }, g);
  const door = solid(g);
  door.sil.classList.add("hi");
  wheel(8, 12, 15);
  mk("path", { class: "nf sil", d: seg(P(30, -4, 8), P(44, 0, 6)) + seg(P(30, 4, 8), P(44, 0, 6)) }, g);
  put(solid(g), prism(P, front, circ(2.2, 16).map((q) => ({ ...q, u: q.u + 44 })), null, 4.5, 6.5));

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let last = NaN;
  function draw() {
    const d = sp.x;
    if (Math.abs(d - last) < 0.01) return;
    last = d;
    const x0 = DX0 - 1 + d, x1 = DX0 + DW + 1 + d;
    door.sil.setAttribute("d", poly(hull(face(x0, DZ0 - 1, x1, DZ1 + 1, 2, 0.4).concat(face(x0, DZ0 - 1, x1, DZ1 + 1, 2, 1.6)))));
    door.cr.setAttribute("d", seg(F(x0 + 2, DZ1 + 1, 1.6), F(x1 - 2, DZ1 + 1, 1.6)) + seg(F(x1 - 3, DZ0 + 3, 1.7), F(x1 - 3, DZ1 - 3, 1.7)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function slide(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; }
    else { sp.t = Math.round(clamp(((p[0] + 30) / 70) * MAX, 0, MAX)); read.textContent = sp.t * 3 + " cm"; }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); slide(x > -50 && x < 60 && Math.abs(y) < 45 ? [x, y] : null); },
    leave: () => slide(null),
  }));
  bag.add(() => svg.replaceChildren());
  slide(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "mixerwagon",
  means: "A feed mixer wagon, a flared tub on two wheels: the discharge door on its side slides open as the pointer moves along it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 216], [318, 235], [100, 190], null],
  mount,
});
