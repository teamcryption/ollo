/**
 * Pickup tower: a tall parcel kiosk on a plinth, a wide header cap on top,
 * a screen with a card slot and keypad on its face, and one pickup bay at
 * waist height behind a door that slides up. A parcel waits on the bay's
 * floor. The pointer on the tower's face opens it: the door slides up into
 * the tower, then the parcel slides forward out of the bay, after it. At
 * rest the door stands a little open, bright, the parcel's foot showing.
 * The slider is how far the parcel slides out.
 *
 * The hit is read on the tower's face plane (y = YF), which never moves.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 52, YF = 32, H = 86, BX0 = 6, BX1 = 46, BZ0 = 20, BZ1 = 46, KX0 = 9, KX1 = 33, KZ = 21.6, KH = 15;
const AJAR = 7, OPEN = BZ1 - BZ0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-3, -3, 0], [W + 3, YF + 3, 0], [W + 3, -3, 0], [-3, YF + 3, 0], [-2, -2, H + 10], [W + 2, -2, H + 10], [KX0, YF + 21, KZ]], 200, 164);
  const P = proj(C), front = facing(C);
  const onFace = (y) => (q) => P(q.u, y, q.v);
  const g = mk("g", {}, svg);

  // plinth, body, header cap: three rounded solids, bottom to top
  put(solid(g), prism(P, front, ...rings(-3, -3, W + 3, YF + 3, 7, 1.6), 0, 4));
  const body = solid(g);
  put(body, prism(P, front, ...rings(0, 0, W, YF, 6, 1.6), 4, H));
  put(solid(g), prism(P, front, ...rings(-2, -2, W + 2, YF + 2, 7, 1.6), H, H + 10));

  // the face: screen, card slot, keypad, and the bay's mouth with its floor rails running back
  let d = poly(rrect(9, 58, 43, 78, 2.5, 3).map(onFace(YF)));
  d += seg(P(30, YF, 53), P(40, YF, 53));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    d += poly(rrect(11 + c * 5, 49 + r * 4, 14 + c * 5, 51.4 + r * 4, 0.6, 2).map(onFace(YF)));
  }
  d += poly(rrect(BX0 - 1.4, BZ0 - 1.4, BX1 + 1.4, BZ1 + 1.4, 2.4, 3).map(onFace(YF)));
  mk("path", { class: "nf lo", d }, body.g);
  mk("path", { d: poly(rrect(BX0, BZ0, BX1, BZ1, 1.4, 3).map(onFace(YF))) }, body.g);
  mk("path", { class: "nf lo", d: seg(P(BX0 + 2, YF, KZ), P(BX0 + 2, YF - 12, KZ)) + seg(P(BX1 - 2, YF, KZ), P(BX1 - 2, YF - 6, KZ)) }, body.g);

  // the parcel, then the door over it
  const parcel = solid(g), tape = mk("path", { class: "nf lo" }, parcel.g);
  const door = mk("g", {}, g);
  const dsil = mk("path", { class: "sil" }, door), dline = mk("path", { class: "nf lo" }, door);
  const ps = tween(0), dz = tween(AJAR);
  let lastP = NaN, lastD = NaN;

  function drawParcel(s) {
    if (s === lastP) return;
    lastP = s;
    const y0 = YF - 10 + s, y1 = YF - 1 + s, xm = (KX0 + KX1) / 2;
    put(parcel, prism(P, front, ...rings(KX0, y0, KX1, y1, 1.4, 0.8), KZ, KZ + KH));
    tape.setAttribute("d", seg(P(xm, y0 + 0.6, KZ + KH), P(xm, y1, KZ + KH)) + seg(P(xm, y1, KZ + KH), P(xm, y1, KZ + 2)));
  }
  function drawDoor(o) {
    if (o === lastD) return;
    lastD = o;
    const z0 = BZ0 + o;
    if (BZ1 - z0 < 0.6) { dsil.setAttribute("d", ""); dline.setAttribute("d", ""); return; }
    dsil.setAttribute("d", poly(rrect(BX0, z0, BX1, BZ1, Math.min(1.2, (BZ1 - z0) / 2), 3).map(onFace(YF + 0.3))));
    dline.setAttribute("d", BZ1 - z0 > 5 ? seg(P(BX0 + 14, YF + 0.3, z0 + 2.6), P(BX1 - 14, YF + 0.3, z0 + 2.6)) : "");
  }

  const B = register(stage, (_dt, now) => {
    drawParcel(tval(ps, now));
    drawDoor(tval(dz, now));
    return !tdone(ps, now) || !tdone(dz, now);
  });
  bag.add(B.unregister);

  /** Whether the point is on the tower's face, read on the face plane, which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + YF * s) / c, Y = x * s + YF * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    return x >= 0 && x <= W && z >= 4 && z <= H + 10 ? 1 : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    tset(dz, a < 0 ? AJAR : OPEN, now, a < 0 ? 160 : 0);
    tset(ps, a < 0 ? 0 : out, now, a < 0 ? 0 : 160);
    dsil.classList.toggle("hi", a < 0);
    parcel.sil.classList.toggle("hi", a >= 0);
    read.textContent = a < 0 ? "rest" : "30 s";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { out = v; if (act >= 0) { tset(ps, out, performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "vendinglocker",
  means: "A parcel pickup tower: the pointer on its face slides the bay door up, then the waiting parcel slides out to you.",
  rules: [1, 2, 5, 6],
  range: [6, 14, 20],
  tour: [[215, 110], [178, 152], [200, 200], null],
  mount,
});
