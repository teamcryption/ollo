/**
 * Canal houses: five narrow houses shoulder to shoulder on a quay, each with
 * its own gable: stepped, bell, neck, spout and stepped again, with tall
 * windows, a door on its stoop and the hoisting beam under the top. The
 * pointer picks a house: it grows a storey out of the quay, and the others
 * grow less, staggered from it. At rest the tall bell gable is bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the nearest resting
 * facade by screen x, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, HW = 24, X0 = 6, L = X0 * 2 + N * HW, Y0 = 6, D = 40, QUAY = 56, DEEP = 86, Q = 7, LIFT = 26, FAV = 1;
const EAVE = [36, 44, 34, 41, 33], REST = [2, 10, 1, 5, 0];

/** Half a gable, from the eave's outer corner to the top, as [half width, height over the eave]. */
const STEP = [[12, 0], [12, 4], [9, 4], [9, 9], [6, 9], [6, 14], [3, 14], [3, 19]];
const BELL = [[12, 0], [11.6, 3], [9.8, 5.6], [7.4, 8], [5.9, 11], [5.4, 14.4], [4.6, 17.4], [2.6, 19.8], [0.6, 20.6]];
const NECK = [[12, 0], [12, 2], [10, 2.6], [8, 5], [6.4, 8.4], [5.8, 9.4], [5.8, 17], [6.8, 17], [6.8, 18.6], [0.6, 22.4]];
const SPOUT = [[12, 0], [12, 1.6], [3.4, 13], [3.4, 19], [4.4, 19], [4.4, 20.6]];
const STEP2 = [[12, 0], [12, 5], [8, 5], [8, 11], [4, 11], [4, 17]];
const GABLES = [STEP, BELL, NECK, SPOUT, STEP2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[0, 0, 0], [L, 0, 0], [L, DEEP, 0], [0, DEEP, 0], [X0 + 12, D, Q + 36 + 19 + LIFT], [X0 + 36, D, Q + 44 + 20 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the canal, the quay over it, and a low boat lying along the quay
  const [cr, ci] = rings(0, 0, L, DEEP, 5, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, 2.5));
  const [qr, qi] = rings(0, 0, L, QUAY, 2, 1.4);
  put(solid(g), prism(P, front, qr, qi, 2.5, Q));
  const rip = (x, y, w) => open([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => P(x + (w * i) / 8, y + Math.sin((i / 8) * Math.PI * 2) * 0.9, 2.5)));
  mk("path", { class: "nf lo", d: rip(8, 66, 14) + rip(20, 77, 16) + rip(102, 78, 16) + rip(112, 66, 12) }, g);
  const plan = (k) => [[-22, -4], [-25, 0], [-22, 4], [-15, 6], [13, 6], [21, 4], [26, 0], [21, -4], [13, -6], [-15, -6]].map(([u, v]) => [70 + u * k, 70 + v * k]);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const boat = solid(g);
  put(boat, { sil: poly(hull(at(plan(0.86), 2.5).concat(at(plan(1), 6)))), crease: poly(at(plan(0.86), 6)) });
  const cabin = solid(g), [br, bi] = rings(54, 66.4, 76, 73.6, 1.6, 0.8);
  put(cabin, prism(P, front, br, bi, 6, 11));

  const houses = EAVE.map((e, k) => {
    const h = mk("g", {}, g), path = (cls) => mk("path", { class: cls }, h);
    return { k, e, x: X0 + k * HW, body: path("sil"), eave: path("nf lo"), back: path("sil"), sil: path("sil"), pane: path("nf"), bar: path("nf lo"), s: tween(REST[k]), last: NaN };
  });

  function draw(h, s) {
    const { x, k } = h, xm = x + HW / 2, ze = Q + h.e + s, half = GABLES[k], ridge = ze + 15, w = HW / 2 - 0.5;
    // the house behind its facade: two walls and a steep roof running back
    const pts = [];
    for (const y of [Y0, D - 2]) pts.push(P(xm - w, y, Q), P(xm + w, y, Q), P(xm - w, y, ze), P(xm + w, y, ze), P(xm, y, ridge));
    const hl = hull(pts);
    h.body.setAttribute("d", poly(fillet(hl, hl.map(() => 2), 3)));
    h.eave.setAttribute("d", seg(P(xm + w, Y0, ze), P(xm + w, D - 2, ze)));
    // the facade: the gable's outline, cut as a thin plate
    const prof = [[-w, Q - ze]].concat(half.map(([u, z]) => [-Math.min(u, w), z]), half.map(([u, z]) => [Math.min(u, w), z]).reverse(), [[w, Q - ze]]);
    const face = (y) => { const q = prof.map(([u, z]) => P(xm + u, y, ze + z)); return poly(fillet(q, q.map(() => 0.8), 2)); };
    h.back.setAttribute("d", face(D - 2));
    h.sil.setAttribute("d", face(D));
    // storeys count down from the eave, so a grown house shows one more
    const f = (u, z) => P(xm + u, D, z), box = (a, b, c, d) => poly([f(a, c), f(b, c), f(b, d), f(a, d)]);
    let p = "", b = "";
    const rows = [[0, 9], [13, 9.5]].concat(h.e + s > 50.6 ? [[26.5, clamp((h.e + s - 50.6) * 4, 0, 9.5)]] : []);
    for (const [t, hh] of rows) {
      const z1 = ze - 1.5 - t;
      if (z1 - hh < Q + 12.5) continue;
      for (const u of [-8, 1.6]) { p += box(u, u + 6.4, z1 - hh, z1); b += seg(f(u + 3.2, z1 - hh), f(u + 3.2, z1)) + seg(f(u, lerp(z1 - hh, z1, 0.6)), f(u + 6.4, lerp(z1 - hh, z1, 0.6))); }
    }
    // the door on one side, a shop window on the other, and the loft hatch under the beam
    const side = k % 2 ? 1 : -1, d0 = side > 0 ? 2.4 : -8.4;
    p += box(d0, d0 + 6, Q, Q + 11) + (side > 0 ? box(-8.6, -1, Q + 3.4, Q + 10.5) : box(1, 8.6, Q + 3.4, Q + 10.5));
    b += seg(f(d0, Q + 8.4), f(d0 + 6, Q + 8.4)) + seg(f(-w + 1, ze + 0.4), f(w - 1, ze + 0.4));
    p += box(-2, 2, ze + 3, ze + 9);
    p += seg(P(xm, D, ze + 11.4), P(xm, D + 5, ze + 11.4));
    h.pane.setAttribute("d", p);
    h.bar.setAttribute("d", b);
  }
  // the stoops stand on the quay, in front of the doors
  houses.forEach((h, k) => {
    const d0 = h.x + HW / 2 + (k % 2 ? 1.6 : -9.2), [r, i] = rings(d0, D, d0 + 7.6, D + 5, 0.8, 0.6);
    put(solid(g), prism(P, front, r, i, Q, Q + 1.8));
  });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of houses) {
      const s = tval(h.s, now);
      if (s !== h.last) { draw(h, s); h.last = s; }
      if (!tdone(h.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = houses.map((h) => P(h.x + HW / 2, D, Q + h.e / 2));
  function hit([sx, sy]) {
    const d = mids.map((m) => Math.abs(sx - m[0])), i = d.indexOf(Math.min(...d));
    return d[i] < 40 && Math.abs(sy - mids[i][1]) < 92 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    houses.forEach((h, k) => {
      tset(h.s, a < 0 ? REST[k] : [LIFT, 14, 9, 6, 4][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      h.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round((EAVE[a] + 20 + LIFT) / 4) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rowhouses",
  means: "Five narrow canal houses with stepped and bell gables: the one under the pointer grows a storey out of the quay, the others less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[139, 118], [204, 176], [269, 217], null],
  mount,
});
