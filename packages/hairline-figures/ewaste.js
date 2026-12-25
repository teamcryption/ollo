/**
 * E-waste cage: a wire-mesh collection cage on a pallet, split in three
 * bays, holding old monitors and phones, each bay under its own hinged lid.
 * The pointer picks a bay: its lid swings up on its back hinge for a drop,
 * and the lids beside it lift a little, staggered from it. At rest the
 * middle lid stands ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * rest centre by screen x.
 */
const {
  Cam, fillet, facing, fit, poly, prism, proj, rad, rings, ringAt, rrect, seg, open, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, BW = 30, D = 30, Z0 = 4, ZT = 40, FAV = 1, ITEMS = [23, 17, 31], REST = 32;
const X1 = N * BW;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-3, -3, 0], [X1 + 3, D + 3, 0], [X1 + 3, -3, 0], [-3, D + 3, 0], [0, 0, ZT + D], [X1, 0, ZT + D]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(p);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  box(g, -3, -3, X1 + 3, D + 3, 0, Z0, 2.5, 1.2);
  // the back of the cage: posts and rails behind the load
  const back = [];
  for (let x = 0; x <= X1; x += 6) back.push(seg(P(x, 0, Z0), P(x, 0, ZT)));
  for (let y = 6; y < D; y += 6) back.push(seg(P(0, y, Z0), P(0, y, ZT)));
  back.push(seg(P(0, 0, ZT), P(X1, 0, ZT)), seg(P(0, 0, ZT), P(0, D, ZT)));
  mk("path", { class: "nf lo", d: back.join("") }, g);
  // the load: an old monitor and phones per bay, placed differently in each
  const load = [[4, 6, 0], [9, 3, 1], [2, 8, 0]];
  for (let k = 0; k < N; k++) {
    const x0 = k * BW, [mx, my, side] = load[k];
    const mon = box(g, x0 + mx, my, x0 + mx + 16, my + 13, Z0, Z0 + 14, 2.5, 1);
    mk("path", { class: "nf lo", d: poly(rrect(x0 + mx + 2, Z0 + 2.5, x0 + mx + 14, Z0 + 11.5, 1.5, 3).map((q) => P(q.u, my + 13, q.v))) }, mon.g);
    for (let j = 0; j < 2; j++) {
      const px = x0 + (side ? 4 + j * 6 : 18 + j * 5), py = my + 17 + j * 4;
      const ph = box(g, px, py, px + 6, py + 1.6, Z0 + (side ? 0 : 1), Z0 + 11, 0.7, 0.3);
      mk("path", { class: "nf lo", d: poly(rrect(px + 1, Z0 + 2.5, px + 5, Z0 + 9.5, 0.6, 2).map((q) => P(q.u, py + 1.6, q.v))) }, ph.g);
    }
  }
  // the front mesh and the cage's outline
  const mesh = [];
  for (let x = 6; x < X1; x += 6) mesh.push(seg(P(x, D, Z0), P(x, D, ZT)));
  for (let y = 6; y < D; y += 6) mesh.push(seg(P(X1, y, Z0), P(X1, y, ZT)));
  for (const z of [Z0 + 12, Z0 + 24]) mesh.push(seg(P(0, D, z), P(X1, D, z)), seg(P(X1, 0, z), P(X1, D, z)));
  mk("path", { class: "nf lo", d: mesh.join("") }, g);
  const [fr] = rings(0, 0, X1, D, 2, 0.8);
  const cage = prism(P, front, fr, fr, Z0, ZT);
  mk("path", { class: "nf sil", d: cage.sil }, g);
  mk("path", { class: "nf", d: [BW, 2 * BW].map((x) => seg(P(x, D, Z0), P(x, D, ZT)) + seg(P(x, 0, ZT), P(x, D, ZT))).join("") }, g);

  // the lids, hinged along the back top rail
  const lids = [];
  for (let k = 0; k < N; k++) lids.push({ k, x0: k * BW + 0.8, x1: (k + 1) * BW - 0.8, el: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g), a: tween(k === FAV ? REST : 0), last: NaN });
  function drawLid(l, deg) {
    if (deg === l.last) return;
    l.last = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), at = (x, y) => P(x, y * c, ZT + 0.5 + y * s);
    const corners = [[l.x0, 0], [l.x1, 0], [l.x1, D], [l.x0, D]];
    l.el.setAttribute("d", poly(fillet(corners.map(([x, y]) => at(x, y)), [1.5, 1.5, 3, 3], 3)));
    l.cr.setAttribute("d", open([at(l.x0 + 3, D - 4), at(l.x1 - 3, D - 4)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    lids.forEach((l) => { drawLid(l, tval(l.a, now)); if (!tdone(l.a, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = lids.map((l) => P((l.x0 + l.x1) / 2, D / 2, ZT));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 36 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    lids.forEach((l, k) => {
      const dd = Math.abs(k - a);
      tset(l.a, a < 0 ? (k === FAV ? REST : 0) : dd === 0 ? 100 : 14, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : ITEMS[a] + " items";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ewaste",
  means: "An e-waste cage of old monitors and phones in three bays: the lid over the bay under the pointer swings up for a drop.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 128], [200, 153], [250, 178], null],
  mount,
});
