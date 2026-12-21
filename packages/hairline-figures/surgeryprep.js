/**
 * Pre-op room: a two-wall cutaway with a long steel scrub trough on the back
 * wall, three tall gooseneck taps over it, a splashback and a knee panel
 * under it, and on the side wall a rail of hooks with surgical gowns hanging.
 * The pointer picks a tap by where it is: that tap runs full, its neighbours
 * trickle after it. At rest the middle tap runs, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row; the hit is the taps' rest centres.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 46, H = 66, S = 2.2, N = 3, TX = [-24, 0, 24], TZ = 36, FAV = 0, REST = [1, 0, 0.25], SECS = [60, 90, 120];
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const tube = (pts, r) => { const o = []; for (let i = 0; i < pts.length - 1; i++) o.push(poly(hull(ball(pts[i], r).concat(ball(pts[i + 1], r))))); return o.join(""); };
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const g = mk("g", {}, svg);
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // the side wall: a hook rail and three gowns hanging from it
  line(g, [[-W, -26, 58], [-W, 34, 58]], "nf");
  for (const y of [-16, 4, 24]) {
    const gown = fillet([[y - 4, 60], [y + 4, 60], [y + 9, 54], [y + 7, 50], [y + 6, 51], [y + 8, 18], [y - 8, 18], [y - 6, 51], [y - 7, 50], [y - 9, 54]], [1, 1, 2, 1, 1, 2, 2, 1, 1, 2], 3);
    mk("path", { d: poly(gown.map(([v, z]) => P(-W + 1.5, v, z))) }, g);
    line(g, [[-W + 1.5, y - 3, 58], [-W + 1.5, y, 54], [-W + 1.5, y + 3, 58]]);
    line(g, [[-W + 1.5, y, 52], [-W + 1.5, y, 20]]);
  }
  // the back wall: splashback, scrub timer without numbers, trough and knee panel
  onY(g, -W, -42, TZ, 42, 60, 2);
  mk("path", { d: poly(circ(4.5, 32).map((q) => P(36 + q.u, -W, 61 + q.v * 0.9))) }, g);
  line(g, [[36, -W, 61], [36, -W, 64.5]]);
  box(g, -40, -W, 40, -W + 4, 4, TZ - 10, 1.5);
  for (const x of TX) onY(g, -W + 4, x - 5, 12, x + 5, 20, 1.5, "nf lo");
  box(g, -42, -W, 42, -W + 22, TZ - 10, TZ, 3);
  mk("path", { class: "nf lo", d: poly(rrect(-39, -W + 3, 39, -W + 19, 4, 6).map((q) => P(q.u, q.v, TZ))) }, g);
  line(g, [[-40, -W + 21.5, TZ - 3], [40, -W + 21.5, TZ - 3]]);

  // the taps: riser, gooseneck, spout; and the water each one runs
  const items = [];
  for (let k = 0; k < N; k++) {
    const x = TX[k], grp = mk("g", {}, g), y0 = -W + 2.5, neck = [[x, y0, TZ], [x, y0, 56]];
    for (let i = 1; i <= 6; i++) { const t = (i / 6) * Math.PI; neck.push([x, y0 + 5 - 5 * Math.cos(t), 56 + 5 * Math.sin(t)]); }
    neck.push([x, y0 + 10, 52]);
    const tap = mk("path", { class: "sil", d: tube(neck, 1.4) }, grp);
    mk("path", { class: "fo", d: tube(neck, 1.4) }, grp);
    box(grp, x + 3, y0 - 1, x + 7, y0 + 2, TZ + 2, TZ + 4, 0.8);
    const water = mk("path", { class: "sil" }, grp), pool = mk("path", { class: "nf lo" }, grp);
    items.push({ k, x, y: y0 + 10, tap, water, pool, f: tween(REST[k]), last: NaN });
  }

  function draw(it, f) {
    if (f === it.last) return;
    it.last = f;
    const z0 = 51, z1 = 51 - f * (51 - TZ - 1);
    it.water.setAttribute("d", f < 0.02 ? "" : tube([[it.x, it.y, z0], [it.x, it.y, z1]], 0.6 + 0.8 * f));
    it.pool.setAttribute("d", f < 0.9 ? "" : poly(circ(2 + 2 * (f - 0.9) * 10, 24).map((q) => P(it.x + q.u, it.y + q.v, TZ + 0.5))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.f, now)); if (!tdone(it.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, it.y, 46));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 32 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const d = Math.abs(k - a), f = a < 0 ? REST[k] : d === 0 ? 1 : 0;
      tset(it.f, f, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      it.tap.classList.toggle("hi", on);
      it.water.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : SECS[a] + "s";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "surgeryprep",
  means: "A pre-op scrub room: the tap under the pointer runs full over the steel trough, its neighbours trickle after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[215, 120], [256, 110], [300, 130], null],
  mount,
});
