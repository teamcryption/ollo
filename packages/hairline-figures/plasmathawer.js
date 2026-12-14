/**
 * Plasma thawer: a benchtop water-bath thawer, a rounded cabinet with a
 * display window and three buttons on its front, vent slots down its side,
 * and a hinged lid with a handle lip over the bag basket. The pointer lifts
 * the lid: the further back over the cabinet it goes, the wider the lid opens
 * on a spring, showing the basket's bars, and the lid is bright. At rest the
 * lid sits ajar, its handle bright. The slider is the widest opening.
 *
 * The pattern: a continuous lift (terrain's spring, on an angle); the hit is
 * on the plane of the cabinet's top, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 58, H = 40, T = 3.2, REST = 14;
const VIEW = [Math.cos(Math.PI / 6) / Math.SQRT2, Math.cos(Math.PI / 6) / Math.SQRT2, 0.5];
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = null;
  const C = Cam(45, 0.5, 2.22);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, -6, H + D], [W, -6, H + D], [0, D, H], [W, 0, H]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(0, 0, W, D, 7, 2);
  put(solid(g), prism(P, front, bo, bi, 0, H));
  // the front: a display window and three buttons; the side: vent slots
  const onFront = (u, z) => P(u, D, z), onSide = (v, z) => P(W, v, z);
  mk("path", { class: "nf", d: poly(rrect(12, 13, 38, 29, 2.5, 4).map((q) => onFront(q.u, q.v))) }, g);
  for (const x of [50, 60, 70]) mk("path", { class: "nf", d: poly(Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return onFront(x + 3 * Math.cos(t), 21 + 3 * Math.sin(t)); })) }, g);
  mk("path", { class: "nf lo", d: [12, 17, 22, 27].map((z) => seg(onSide(16, z), onSide(42, z))).join("") }, g);
  // the well and the basket's bars, seen when the lid lifts
  mk("path", { class: "nf lo", d: poly(rrect(7, 6, W - 7, D - 7, 4, 4).map((q) => P(q.u, q.v, H))) }, g);
  mk("path", { class: "nf lo", d: [26, 42, 58].map((x) => seg(P(x, 8, H), P(x, D - 9, H))).join("") + seg(P(9, D / 2, H), P(W - 9, D / 2, H)) }, g);
  const lidG = mk("g", {}, g);
  const handle = mk("path", { class: "sil" }), lid = mk("path", { class: "sil" }), lcr = mk("path", { class: "nf lo" });
  lidG.append(lid, lcr, handle);
  const ring = rrect(1, 0.5, W - 1, D - 1, 6, 4), inner = rrect(4, 3.5, W - 4, D - 4, 3.5, 4);
  const sp = spring(rad(REST));
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const ca = Math.cos(a), sa = Math.sin(a);
    const L = (x, y, dz) => P(x, y * ca - dz * sa, H + y * sa + dz * ca);
    const pts = [];
    for (const q of ring) pts.push(L(q.u, q.v, 0), L(q.u, q.v, T));
    lid.setAttribute("d", poly(hull(pts)));
    const up = -sa * VIEW[1] + ca * VIEW[2] > 0;
    lcr.setAttribute("d", poly(inner.map((q) => L(q.u, q.v, up ? T : 0))));
    const hp = [];
    for (const [x, y, dz] of [[30, D - 7, T], [54, D - 7, T], [30, D + 2, T], [54, D + 2, T], [30, D - 7, T + 3], [54, D - 7, T + 3], [30, D + 2, T + 3], [54, D + 2, T + 3]]) hp.push(L(x, y, dz));
    handle.setAttribute("d", poly(hull(hp)));
    if (up) lidG.append(lid, lcr, handle); else lidG.append(handle, lid, lcr);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let deg = REST;
    if (over) deg = 16 + (MAX - 16) * clamp((D + 20 - over[1]) / (D + 45), 0, 1);
    sp.t = rad(deg);
    lid.classList.toggle("hi", !!over);
    handle.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(deg) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      over = x > -12 && x < W + 12 && y > -45 && y < D + 30 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { MAX = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "plasmathawer",
  means: "A benchtop plasma thawer: its basket lid lifts toward the pointer, wider the further back over the cabinet it goes.",
  rules: [1, 3, 5, 8],
  range: [60, 85, 105],
  tour: [[200, 210], [252, 158], [296, 136], null],
  mount,
});
