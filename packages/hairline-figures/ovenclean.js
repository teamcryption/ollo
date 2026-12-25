/**
 * Oven clean: a freestanding cooker on a kitchen floor tile, four burner
 * rings on its hob, knobs along the panel, a door with a window hinged at
 * its foot, three wire racks inside. The pointer picks a rack by height: the
 * door drops flat open and that rack slides right out over it to soak, its
 * neighbours a little, staggered. At rest the door is shut, its handle
 * bright. The slider is the stagger.
 *
 * The pattern: stepped parts picked by their rest centres (riffle).
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, circ, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 44, D = 38, H = 50, DZ0 = 5, DH = 32, OUT = 30, RZ = [13, 22, 31], REST = [0, 0, 0];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-6, -6, -3], [W + 6, -6, -3], [-6, D + DH + 6, -3], [W + 6, D + DH + 6, -3], [0, 0, H + 2], [W, D, H + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [fr, fi] = rings(-6, -6, W + 6, D + DH + 6, 5, 2);
  put(solid(g), prism(P, front, fr, fi, -3, 0));
  const [br, bi] = rings(0, 0, W, D, 4, 1.4);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, H));
  // hob rings, panel knobs and the cavity mouth on the front
  let d = "";
  for (const [x, y] of [[12, 10], [32, 10], [12, 28], [32, 28]]) d += poly(ringAt(P, disc(x, y, 6), H)) + poly(ringAt(P, disc(x, y, 2.5), H));
  for (const x of [10, 18, 26, 34]) d += poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return P(x + 2 * Math.cos(a), D, H - 6 + 2 * Math.sin(a)); }));
  d += seg(P(3, D, DZ0 + DH + 3), P(W - 3, D, DZ0 + DH + 3));
  d += poly(rrect(5, DZ0 + 2, W - 5, DZ0 + DH - 2, 3, 4).map((q) => P(q.u, D, q.v)));
  mk("path", { class: "nf lo", d }, body.g);
  // the door, hinged at its foot: a plate turned about the hinge, window and handle on it
  const door = solid(g), win = mk("path", { class: "nf lo" }, door.g), handle = solid(g), da = tween(0);
  const dRing = rrect(3, 0, W - 3, DH, 3, 4), wRing = rrect(10, 6, W - 10, 24, 3, 4);
  let dLast = NaN;
  function drawDoor(A) {
    if (A === dLast) return;
    dLast = A;
    const a = (A * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    const at = (x, v, t) => P(x, D + v * s + t * c, DZ0 + v * c - t * s);
    put(door, { sil: poly(hull(dRing.map((q) => at(q.u, q.v, 0)).concat(dRing.map((q) => at(q.u, q.v, 2))))), crease: "" });
    win.setAttribute("d", poly(wRing.map((q) => at(q.u, q.v, A < 45 ? 2 : 0))));
    const hp = [];
    for (const x of [10, W - 10]) for (const v of [DH - 4.5, DH - 2]) for (const t of [2, 5]) hp.push(at(x, v, t));
    put(handle, { sil: A > 80 ? "" : poly(hull(hp)), crease: "" });
  }
  const racks = RZ.map((z, k) => {
    const grp = mk("g", {}, g);
    return { k, z, edge: mk("path", { class: "nf sil" }, grp), wire: mk("path", { class: "nf lo" }, grp), o: tween(REST[k]), last: NaN };
  });
  function draw(r, o) {
    if (o === r.last) return;
    r.last = o;
    if (o < 0.5) { r.edge.setAttribute("d", ""); r.wire.setAttribute("d", ""); return; }
    r.edge.setAttribute("d", poly(ringAt(P, rrect(6, D - 1, W - 6, D + o, 2, 4), r.z)));
    let w = "";
    for (let x = 11; x < W - 8; x += 5) w += seg(P(x, D - 1, r.z), P(x, D + o, r.z));
    r.wire.setAttribute("d", w);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of racks) { draw(r, tval(r.o, now)); if (!tdone(r.o, now)) moving = true; }
    drawDoor(tval(da, now));
    return moving || !tdone(da, now);
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => P(W / 2, D + 8, r.z));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 14 && Math.abs(mids[best][0] - sx) < 60 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const dd = Math.abs(k - a), o = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 8 : 3;
      tset(r.o, o, now, (a < 0 ? 0 : 260) + (from < 0 ? 0 : Math.abs(k - from) * stag));
      r.edge.classList.toggle("hi", k === a);
    });
    tset(da, a < 0 ? 0 : 90, now, a < 0 ? 380 : 0);
    handle.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "rack " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ovenclean",
  means: "A cooker: its door drops open and the rack under the pointer slides out over the door to soak, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[181, 156], [181, 176], [181, 196], null],
  mount,
});
