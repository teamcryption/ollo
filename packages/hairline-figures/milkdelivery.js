/**
 * Doorstep milk: a front door in a wall, two stone steps before it, and an
 * open crate of six milk bottles on the lower step. The pointer picks the
 * bottle under it: that bottle lifts out of the crate, its neighbours lift a
 * little, staggered by distance. At rest one bottle is half out, bright.
 * The slider is the stagger.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CZ = 8, CH = 9, LIFT = 27, FAV = 3, BR = 3.6;
const XS = [26, 34], YS = [28, 37, 46];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 6, 0], [44, 68, 0], [44, 6, 0], [0, 68, 0], [0, 6, 64], [30, 37, CZ + 24 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the wall with its door, then the two steps
  const [wr, wi] = rings(-4, 6, 2, 68, 1.5, 0.6);
  const wall = solid(g);
  put(wall, prism(P, front, wr, wi, 0, 64));
  const door = fillet([[2, 26, 16], [2, 50, 16], [2, 50, 58], [2, 26, 58]].map((p) => P(...p)), [0, 0, 2, 2], 4);
  const panes = [[30, 46, 38, 54], [30, 46, 22, 32]].map(([y0, y1, z0, z1]) => poly(fillet([[2, y0, z0], [2, y1, z0], [2, y1, z1], [2, y0, z1]].map((p) => P(...p)), [1, 1, 1, 1], 3)));
  mk("path", { class: "nf lo", d: poly(door) + panes.join("") }, wall.g);
  const knob = flat(P(2, 29, 37), 1.2);
  mk("path", { class: "nf", d: knob }, wall.g);
  const [s2, s2i] = rings(2, 14, 18, 60, 2, 1);
  put(solid(g), prism(P, front, s2, s2i, 0, 16));
  const [s1, s1i] = rings(2, 12, 44, 62, 3, 1.4);
  const step1 = solid(g);
  put(step1, prism(P, front, s1, s1i, 0, CZ));

  // the crate: walls drawn whole first, bottles inside, then the front band over their feet
  const [cr, ci] = rings(21, 23, 39, 51, 2, 1.2);
  put(solid(g), prism(P, front, cr, ci, CZ, CZ + CH));
  const items = [];
  XS.forEach((x, i) => YS.forEach((y, j) => {
    const grp = mk("g", {}, g);
    items.push({ i, j, x, y, sil: mk("path", { class: "sil" }, grp), cap: mk("path", { class: "nf lo" }, grp), z: tween(0), last: NaN });
  }));
  items.sort((a, b) => a.x + a.y - (b.x + b.y));
  items.forEach((it) => g.appendChild(it.sil.parentNode));
  const band = run(cr, front);
  mk("path", { d: poly(ringAt(P, band, CZ).concat(ringAt(P, band, CZ + CH).reverse())), class: "sil" }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, band, CZ + CH - 3)) }, g);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const z0 = CZ + 1 + lift, pts = [];
    for (const [r, z] of [[BR, 0], [BR, 13], [2.4, 16], [1.7, 18], [1.7, 22]]) pts.push(...ringAt(P, disc(it.x, it.y, r), z0 + z));
    it.sil.setAttribute("d", poly(hull(pts)));
    it.cap.setAttribute("d", open(ringAt(P, run(disc(it.x, it.y, 1.7), front), z0 + 20)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the fixed plane of the bottles' resting shoulders
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CZ + 14);
    let best = null, bd = 7;
    for (const it of items) { const d = Math.hypot(it.x - x, it.y - y); if (d < bd) { bd = d; best = it; } }
    return best;
  }

  let act;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a || act;
    act = a;
    items.forEach((it) => {
      const fav = it.i === 1 && it.j === 1;
      const d = a ? Math.abs(it.i - a.i) + Math.abs(it.j - a.j) : 0;
      const z = a ? (d === 0 ? LIFT : d === 1 ? 8 : 0) : fav ? LIFT * 0.55 : 0;
      tset(it.z, z, now, from ? (Math.abs(it.i - from.i) + Math.abs(it.j - from.j)) * stag : 0);
      it.sil.classList.toggle("hi", a ? it === a : fav);
    });
    read.textContent = a ? "btl " + (a.i * 3 + a.j + 1) : "rest";
    B.wake();
  }
  function flat([x, y], r) { const p = []; for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; p.push([x + r * Math.cos(t), y + r * 0.8 * Math.sin(t)]); } return poly(p); }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "milkdelivery",
  means: "A crate of milk bottles on a doorstep: the bottle under the pointer lifts out, its neighbours lift a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[190, 200], [205, 187], [225, 205], null],
  mount,
});
