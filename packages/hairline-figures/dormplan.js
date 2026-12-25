/**
 * Student flat plan: a six-sided flat with its ceiling off. Five small
 * bedrooms, each a bed and a desk, stand round a shared kitchen with a round
 * table; the sixth side is the way in, with the fridge and the worktop. The
 * bedroom door nearest the pointer swings wide into its room and the others
 * open less the farther round they are, one after the other. At rest one
 * door stands open, bright. The slider is the stagger.
 *
 * The pattern: one of many round a centre (tweens, staggered by distance).
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rrect, run, seg, tdone, tset, tval,
  tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** A ring turned by a radians and moved to (x, y). */
const turn = (ring, x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and its few builders: a turned box, a round, marks on a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const setBar = (s, x, y, a, u0, v0, u1, v1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front,
    turn(rrect(u0, v0, u1, v1, r, 4), x, y, a), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(r - b, 0.2), 4), x, y, a), z0, z1));
  const bar = (p, ...q) => { const s = solid(p); setBar(s, ...q); return s; };
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => bar(p, 0, 0, 0, x0, y0, x1, y1, z0, z1, r, b);
  const disc = (x, y, r, n = 40) => turn(circ(r, n), x, y, 0);
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const top = (z, ring) => poly(ringAt(P, ring, z));
  return { C, P, front, g, line, setBar, bar, box, disc, cyl, top };
}
const RI = 29, RO = 65, RV = 78, H = 9, DH = 25, DW = 18, REST = [78, 0, 14, 0, 0], FAV = 0;
const OPEN = [104, 88, 64, 30], TH = [0, 1, 2, 3, 4].map((k) => rad(105 + 60 * k));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const hex = (R) => fillet([0, 1, 2, 3, 4, 5].map((k) => [R * Math.cos(rad(15 + 60 * k)), R * Math.sin(rad(15 + 60 * k))]), [5, 5, 5, 5, 5, 5], 4)
    .map(([u, v]) => ({ u, v, nu: u / R, nv: v / R }));
  const { C, P, front, g, line, setBar, bar, disc, cyl, top } = kit(svg, 2.06, hex(RV).flatMap((q) => [[q.u, q.v, -4], [q.u, q.v, H]]), 168);
  const slab = solid(g);
  put(slab, { sil: poly(hull(ringAt(P, hex(RV), -4).concat(ringAt(P, hex(RV), 0)))), crease: open(ringAt(P, run(hex(RV - 1.4), front), 0)) });

  // every piece goes in by the depth of its middle, far to near
  const items = [], doors = [];
  const at = (a, u, v, fn) => { const [x, y] = spin(a, u, v); items.push({ d: x + y, fn }); };
  TH.forEach((th, i) => {
    const a = th - Math.PI / 2;
    at(a, 0, RO + 1, () => bar(g, 0, 0, a, -37.5, RO - 1.5, 37.5, RO + 1.5, 0, H, 0.8, 0.6));
    at(a, -7, 54, () => {
      bar(g, 0, 0, a, -25, 46, 11, 61, 0, 6, 2.4, 1);
      bar(g, 0, 0, a, -23, 48, -16, 59, 6, 8.4, 2, 0.8);
      line(g, seg(P(...spin(a, -11, 47), 6), P(...spin(a, -11, 60), 6)));
    });
    at(a, 22, 54, () => bar(g, 0, 0, a, 17, 45, 26, 61, 0, 8, 1, 0.8));
    for (const s of [-1, 1]) at(a, s * 13, RI, () => bar(g, 0, 0, a, s < 0 ? -16.5 : 9.5, RI - 1.4, s < 0 ? -9.5 : 16.5, RI + 1.4, 0, H, 0.7, 0.6));
    const [hx, hy] = spin(a, -9, RI);
    at(a, 0, RI + 3, () => doors.push({ i, hx, hy, a0: a, el: solid(g), a: tween(REST[i]), last: NaN }));
  });
  for (let k = 0; k < 6; k++) { const a = rad(15 + 60 * k); at(a, 54, 0, () => bar(g, 0, 0, a, 34, -1.4, 75, 1.4, 0, H, 0.7, 0.6)); }
  // the kitchen: a round table and its stools, then the fridge, hob and sink by the way in
  at(0, 0, 0, () => { cyl(g, 0, 0, 11, 0, 9); });
  for (let k = 0; k < 5; k++) { const a = rad(15 + 72 * k), x = 17 * Math.cos(a), y = 17 * Math.sin(a); at(0, x, y, () => cyl(g, x, y, 3.4, 0, 5.5, 0.8)); }
  const w = rad(15);
  at(w, 40, 8, () => bar(g, 0, 0, w, 35, 2, 46, 13, 0, 24, 1.4, 0.9));
  at(w, 58, 12, () => {
    bar(g, 0, 0, w, 46.5, 2, 72, 13, 0, 10, 1.2, 0.9);
    line(g, [[50.5, 5], [50.5, 10], [55.5, 5], [55.5, 10]].map(([u, v]) => top(10, turn(circ(1.7, 16), ...spin(w, u, v), 0))).join("")
      + top(10, turn(rrect(60, 4, 69, 11, 1.5, 4), 0, 0, w)));
  });
  items.sort((p, q) => p.d - q.d).forEach((q) => q.fn());
  doors.sort((p, q) => p.i - q.i);

  function spin(a, u, v) { return [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]; }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of doors) {
      const v = tval(d.a, now);
      if (v !== d.last) { d.last = v; setBar(d.el, d.hx, d.hy, d.a0 + rad(v), 0, -0.9, DW, 0.9, 0, DH, 0.5, 0.4); }
      if (!tdone(d.a, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(n) {
    if (n === act) return;
    const now = performance.now(), from = n >= 0 ? n : Math.max(act, 0);
    act = n;
    for (const d of doors) {
      const o = Math.abs(d.i - from);
      tset(d.a, n < 0 ? REST[d.i] : OPEN[o] || 0, now, o * stag);
      d.el.sil.classList.toggle("hi", d.i === (n < 0 ? FAV : n));
    }
    read.textContent = n < 0 ? "rest" : "room " + (n + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) > RV + 10) return setActive(-1);
      const k = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360 - 105) / 60 + 6) % 6;
      setActive(k > 4 ? (x > y ? 4 : 0) : k);
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "dormplan",
  means: "A student flat with its ceiling off, five bedrooms round a shared kitchen: the doors near the pointer swing open.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[311, 205], [95, 195], [200, 115], null],
  mount,
});
