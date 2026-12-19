/**
 * Massing model: an architect's study model on a base board. A wide podium
 * on columns, a long bar laid across it and a stepped tower on top, each
 * with its own facade rhythm, and a few model trees. The pointer picks a
 * volume: it slides out along its own axis and the others slide the other
 * way, staggered from it. At rest the three sit slightly off each other,
 * the tower bright. The slider is how far they slide.
 *
 * The pattern: one of a stack; the hit is on the outlines at rest.
 */
const {
  Cam, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 96, Z0 = 4;
// axis: the world axis it slides on; nx, nz: facade bays and floors
const VOL = [
  { box: [14, 26, 80, 70], z: [Z0, 20], axis: 0, bay: 7.3, floors: 1, rest: 3, dir: 1 },
  { box: [30, 8, 60, 86], z: [20, 38], axis: 1, bay: 0, floors: 3, rest: -2, dir: 1 },
  { box: [24, 28, 54, 56], z: [38, 84], axis: 0, bay: 7, floors: 6, rest: 2, dir: 1 },
];
const CAP = { box: [28, 32, 43, 52], z: [84, 94] };

function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let slide = value;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, 0], [B0, B0, 0], [B0, 0, 0], [0, B0, 0], [30, 32, 94]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, B0, B0, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, Z0));

  function tree(x, y, r) {
    const [cx, cy] = P(x, y, Z0 + r + 4), pts = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push([cx + r * 1.84 * Math.cos(a), cy + r * 1.84 * Math.sin(a)]); }
    mk("path", { class: "nf", d: seg(P(x, y, Z0), P(x, y, Z0 + 5)) }, g);
    mk("path", { d: poly(pts) }, g);
  }
  function volume(v) { v.el = solid(g); v.lines = mk("path", { class: "nf lo" }, v.el.g); v.s = tween(v.rest); v.last = NaN; }
  const vols = VOL.map((v) => ({ ...v }));
  tree(72, 12, 4.4); tree(84, 17, 5);
  volume(vols[0]);
  tree(12, 82, 5); tree(20, 87, 4);
  volume(vols[1]);
  volume(vols[2]);
  const cap = solid(vols[2].el.g);

  const moved = (v, b, s) => v.axis ? [b[0], b[1] + s, b[2], b[3] + s] : [b[0] + s, b[1], b[2] + s, b[3]];
  function draw(v, s) {
    const [x0, y0, x1, y1] = moved(v, v.box, s), [z0, z1] = v.z, [r, i] = rings(x0, y0, x1, y1, 1.8, 1.3);
    put(v.el, prism(P, front, r, i, z0, z1));
    let d = "";
    const m = 3, lo = z0 + 2.5, hi = z1 - 3.5, fh = (hi - lo) / v.floors;
    // floor lines on both faces, then the bays between them
    for (let k = 0; k <= v.floors; k++) {
      const z = lo + k * fh;
      d += seg(P(x0 + m, y1, z), P(x1 - m, y1, z)) + seg(P(x1, y1 - m, z), P(x1, y0 + m, z));
    }
    if (v.bay) {
      const nx = Math.round((x1 - x0 - 2 * m) / v.bay), ny = Math.round((y1 - y0 - 2 * m) / v.bay);
      for (let k = 0; k <= nx; k++) { const x = x0 + m + (k * (x1 - x0 - 2 * m)) / nx; d += seg(P(x, y1, lo), P(x, y1, hi)); }
      for (let k = 0; k <= ny; k++) { const y = y0 + m + (k * (y1 - y0 - 2 * m)) / ny; d += seg(P(x1, y, lo), P(x1, y, hi)); }
    }
    v.lines.setAttribute("d", d);
    if (v === vols[2]) {
      const [a, b, c, e] = moved(v, CAP.box, s), [cr, ci] = rings(a, b, c, e, 1.6, 1.2);
      put(cap, prism(P, front, cr, ci, CAP.z[0], CAP.z[1]));
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const v of vols) {
      const s = tval(v.s, now);
      if (s !== v.last) { draw(v, s); v.last = s; }
      if (!tdone(v.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each volume's outline in its rest pose, the upper ones first
  const outs = vols.map((v) => {
    const [r] = rings(...moved(v, v.box, v.rest), 1.8, 1);
    return hull(ringAt(P, r, v.z[0]).concat(ringAt(P, r, v.z[1] + (v === vols[2] ? 6 : 0))));
  });
  function hit([sx, sy]) {
    for (let k = outs.length - 1; k >= 0; k--) if (inside(outs[k], sx, sy)) return k;
    return -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    vols.forEach((v, k) => {
      const s = a < 0 ? v.rest : k === a ? slide : -slide * (Math.abs(k - a) === 1 ? 0.6 : 0.3);
      tset(v.s, s, now, from < 0 ? 0 : Math.abs(k - from) * 50);
      const on = k === (a < 0 ? 2 : a);
      v.el.sil.classList.toggle("hi", on);
      if (k === 2) cap.sil.classList.toggle("hi", on);
    });
    const v = vols[a];
    read.textContent = a < 0 ? "rest" : Math.round(((v.box[2] - v.box[0]) * (v.box[3] - v.box[1]) * (v.z[1] - v.z[0])) / 80) * 10 + " m³";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { slide = v; }, destroy: bag.dispose };
}

hairline({
  name: "massingmodel",
  means: "An architect's massing model: the volume under the pointer slides out along its axis and the others slide the other way.",
  rules: [1, 2, 3, 5],
  range: [8, 15, 20],
  tour: [[216, 125], [147, 196], [252, 217], null],
  mount,
});
