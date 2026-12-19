/**
 * Storage units: a low building of four lock-ups with ribbed roller doors, a
 * flat-bed trolley waiting on the apron. The pointer picks a unit by where it
 * stands: its door rolls up over what is kept inside, and the doors beside it
 * roll part of the way, staggered from it. At rest one door is half up,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by its resting middle.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, W = 31, D = 36, H = 52, X1 = N * W, Y1 = D + 36, ZT = 42, FAV = 1;
const REST = [0.04, 0.62, 0.16, 0], disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-3, Y1, -4], [X1 + 3, -3, -4], [X1 + 3, Y1, -4], [0, 0, H + 3], [0, D, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));

  box(g, -3, -3, X1 + 3, Y1, -4, 0, 3, 1.6);
  box(g, 0, 0, X1, D, 0, H - 4, 1, 0.8);
  box(g, -1.5, -1.5, X1 + 1.5, D + 1.5, H - 4, H, 1.5, 1.8);
  box(g, 84, 10, 100, 24, H, H + 5, 1.6, 1.2);
  // the ribbed end wall
  let ribs = "";
  for (let y = 6; y < D; y += 6) ribs += seg(P(X1, y, 1.5), P(X1, y, H - 6));
  line(g, ribs);

  // what each unit keeps, standing just behind its door
  const keep = [
    (p, x) => { box(p, x + 5, D - 10, x + 14, D - 2, 0, 14); line(p, seg(P(x + 9.5, D - 2, 0.5), P(x + 9.5, D - 2, 13.5))); box(p, x + 6, D - 9, x + 13, D - 3, 14, 25); },
    (p, x) => {
      box(p, x + 5, D - 10, x + 13, D - 4, 0, 15); box(p, x + 6, D - 9, x + 12, D - 5, 15, 26);
      line(p, seg(P(x + 9, D - 4, 0.5), P(x + 9, D - 4, 14.5)));
      box(p, x + 16, D - 5, x + 22.5, D - 1, 0, 8); line(p, seg(P(x + 19.2, D - 1, 0.5), P(x + 19.2, D - 1, 7.5)));
    },
    (p, x) => {
      const y = D - 3, at = (a, z) => P(x + a, y, z), wheel = (a, r) => poly(circ(r, 28).map((q) => at(a + q.u, 5 + q.v)));
      line(p, wheel(8.5, 4.6) + wheel(19.5, 4.6), "nf sil");
      line(p, wheel(8.5, 0.8) + wheel(19.5, 0.8));
      line(p, open([at(8.5, 5), at(11.5, 12), at(18, 12.6), at(13.4, 5), at(8.5, 5)]) + open([at(13.4, 5), at(11, 14.6)]) + open([at(9, 14.6), at(13, 14.6)]) + open([at(19.5, 5), at(17.4, 15.6), at(20, 16.4)]), "nf sil");
    },
    (p, x) => {
      box(p, x + 13, D - 8, x + 20, D - 2, 0, 15); line(p, seg(P(x + 16.5, D - 2, 0.5), P(x + 16.5, D - 2, 14.5)));
      put(solid(p), prism(P, front, disc(x + 7, D - 4, 2.6), null, 0, 1)); line(p, seg(P(x + 7, D - 4, 1), P(x + 7, D - 4, 25)), "nf sil");
      put(solid(p), prism(P, front, disc(x + 7, D - 4, 3), disc(x + 7, D - 4, 2.2), 24, 31));
    },
  ];
  const items = REST.map((r, k) => {
    const x = k * W, p = mk("g", {}, g), x0 = x + 3.5, x1 = x + W - 3.5, q = 7;
    line(p, face(D, x0, 0, x1, ZT), "");
    line(p, open([P(x0, D, 0), P(x0 + q, D, 0.816 * q), P(x1, D, 0.816 * q)]) + seg(P(x0 + q, D, 0.816 * q), P(x0 + q, D, ZT)));
    keep[k](p, x);
    const door = mk("path", { class: "sil" }, p), slat = line(p, "");
    return { k, x0, x1, door, slat, a: tween(r), last: NaN };
  });
  // the trolley with its load
  for (const [x, y] of [[24, 64], [46, 64]]) put(solid(g), prism(P, front, disc(x, y, 1.6), null, 0, 3));
  box(g, 20, 49, 50, 65, 3, 5.4, 1.6, 1);
  line(g, open([P(21, 51, 5), P(21, 51, 20), P(21, 63, 20), P(21, 63, 5)]), "nf sil");
  box(g, 26, 51, 38, 63, 5.4, 15); line(g, seg(P(32, 63, 6), P(32, 63, 14.6)));
  box(g, 40, 53, 48, 62, 5.4, 11.5);

  function draw(it, a) {
    if (a === it.last) return;
    it.last = a;
    const b = a * 37;
    it.door.setAttribute("d", face(D, it.x0, b, it.x1, ZT, 1));
    let d = seg(P((it.x0 + it.x1) / 2 - 3, D, b + 1.8), P((it.x0 + it.x1) / 2 + 3, D, b + 1.8));
    for (let z = b + 3.6; z < ZT - 1; z += 3.6) d += seg(P(it.x0 + 1, D, z), P(it.x1 - 1, D, z));
    it.slat.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P((it.x0 + it.x1) / 2, D, ZT / 2));
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return Math.abs(mids[best][0] - sx) < 30 && Math.abs(mids[best][1] - sy) < 75 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      tset(it.a, a < 0 ? REST[k] : [1, 0.7, 0.4, 0.2][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.door.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "unit " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "storageunits",
  means: "A row of storage units: the roller door under the pointer rolls up over what is kept inside, and its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 134], [222, 174], [261, 193], null],
  mount,
});
