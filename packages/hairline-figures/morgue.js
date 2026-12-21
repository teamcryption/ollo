/**
 * Lab sample freezer: a tall upright freezer on two front feet, a control
 * strip with three lamps across its top, its door swung wide on the left
 * hinge showing the gasket, and six sample racks stacked in the opening, each
 * a tray of vials. The pointer picks a rack by its height: that rack slides
 * out to show its vials, the racks beside it slide a little, staggered from
 * it. At rest one rack is half out, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single column (riffle); the hit is on the
 * racks' rest fronts, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 40, D = 30, Z0 = 4, Z1 = 96, N = 6, RZ = 13, RS = 11.5, RH = 9, OUT = 26;
const REST = [0, 4, 15, 0, 2, 0], FAV = 2, DOOR = 118 * (Math.PI / 180);
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  const dx = W * Math.cos(DOOR), dy = W * Math.sin(DOOR);
  fit(C, [[dx - 4, D + dy, 0], [W, D + OUT + 2, 0], [0, 0, Z1 + 2], [W, 0, Z1 + 2], [W, D + OUT, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  blk(g, 3, D - 6, 9, D - 1, 0, Z0 + 1, 1.5, 0.6);
  blk(g, W - 9, D - 6, W - 3, D - 1, 0, Z0 + 1, 1.5, 0.6);
  blk(g, 0, 0, W, D, Z0, Z1, 3, 1.2);
  const face = (x0, z0, x1, z1) => poly([P(x0, D, z0), P(x1, D, z0), P(x1, D, z1), P(x0, D, z1)]);
  mk("path", { class: "nf lo", d: face(4, 10, W - 4, 84) + face(4, 87, W - 4, 93) }, g);
  [0, 1, 2].forEach((k) => { const c = mk("circle", { class: "dot off", r: 1.3 }, g); const [x, y] = P(W - 9 - k * 5, D, 90); c.setAttribute("cx", x); c.setAttribute("cy", y); });
  // the door, swung open on its left hinge; we see its inner face and gasket
  const [dr, di] = rings(0, 0, W, 4, 2, 0.8);
  put(solid(g), prism(P, front, turn(dr, DOOR, 0, D), turn(di, DOOR, 0, D), Z0 + 2, Z1 - 2));
  const L = (u, z) => P(u * Math.cos(DOOR), D + u * Math.sin(DOOR), z);
  mk("path", { class: "nf lo", d: poly([L(4, 12), L(W - 4, 12), L(W - 4, Z1 - 8), L(4, Z1 - 8)]) + seg(L(8, 30), L(8, 70)) }, g);

  const racks = [];
  for (let k = 0; k < N; k++) racks.push({ k, z: RZ + k * RS, s: solid(g), vials: mk("path", { class: "nf lo" }, g), o: tween(REST[k]), last: NaN });

  function draw(r, out) {
    if (out === r.last) return;
    r.last = out;
    const [o, i] = rings(6, D - 0.5, W - 6, D + out + 1.6, 1.5, 1.1);
    put(r.s, prism(P, front, o, i, r.z, r.z + RH));
    let d = "";
    for (let y = D + 4; y < D + out - 1; y += 5) for (let x = 10; x <= W - 10; x += 5) d += poly(ringAt(P, circ(1.6, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), r.z + RH - 1));
    d += seg(P(16, D + out + 1.6, r.z + 4.5), P(W - 16, D + out + 1.6, r.z + 4.5));
    r.vials.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    racks.forEach((r) => { draw(r, tval(r.o, now)); if (!tdone(r.o, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => P(W / 2, D, r.z + RH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 14 && Math.abs(mids[best][0] - sx) < 50 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const dd = Math.abs(k - a), t = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 6 : 0;
      tset(r.o, clamp(t, 0, OUT), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "rack " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "morgue",
  means: "An upright lab sample freezer with its door open: the rack at the pointer's height slides out to show its vials.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[219, 150], [219, 182], [219, 215], null],
  mount,
});
