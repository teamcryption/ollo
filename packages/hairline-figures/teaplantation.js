/**
 * Tea plantation: three round hills combed in rings of clipped tea hedge,
 * with a picker's hut at their foot. The pointer picks the row it is over:
 * that hedge grows, the rows above and below it grow less, each a little
 * later. At rest one row on the tallest hill stands proud, bright. The
 * slider is the stagger between rows.
 *
 * The pattern: one of many (riffle), on stacked rings; the hit is on each
 * ring's own rest top.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HILLS = [{ x: 44, y: 42, r: 39, n: 7 }, { x: 106, y: 38, r: 31, n: 5 }, { x: 46, y: 103, r: 27, n: 4 }];
const FAV = { h: 0, k: 2 }, H0 = 4.8, STEP = 5.3, GROW = [9.5, 7, 5, 3];
const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const restH = (h, k) => H0 + (h === FAV.h ? [0, 1.5, 4, 1.5, 0, 0, 0][k] : 0) + (h === 1 ? 0.8 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, 20, -5], [20, 0, 0], [145, 20, 0], [20, 136, 0], [125, 136, -5], [145, 116, -5], [44, 42, 60], [44, 42, 54]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sr = rrect(0, 0, 145, 136, 42, 14), si = rrect(2, 2, 143, 134, 40, 14);
  put(solid(g), prism(P, front, sr, si, -5, 0));

  const hills = HILLS.map((c, h) => {
    const rows = [];
    let z = 0;
    for (let k = 0; k < c.n; k++) {
      const r = c.r - k * STEP, hh = restH(h, k), el = mk("path", { class: "sil" }, g), leaf = mk("path", { class: "nf lo" }, g);
      z += hh;
      rows.push({ h, k, r, top: z, el, leaf, t: tween(hh) });
    }
    return { ...c, rows, last: "" };
  });

  function draw(c, now) {
    const hs = c.rows.map((q) => tval(q.t, now)), key = hs.join();
    if (key === c.last) return;
    c.last = key;
    let z = 0;
    c.rows.forEach((q, k) => {
      const h = hs[k], a = z;
      z += h;
      // a clipped hedge: a full side and a rounded shoulder
      const body = [[q.r, Math.max(0, a - 1)], [q.r + 0.5, a + h * 0.5], [q.r - 0.5, z - 1.2], [q.r - 2, z]];
      q.el.setAttribute("d", poly(hull(body.flatMap(([r, zz]) => ringAt(P, disc(c.x, c.y, r), zz)))));
      // the bushes' scalloped tops, just inside the shoulder
      const n = Math.max(6, Math.round(q.r * 0.62)), pts = [];
      for (let i = 0; i < n * 6; i++) {
        const t = (i / (n * 6)) * Math.PI * 2, s = Math.abs(Math.sin((t * n) / 2));
        pts.push(P(c.x + (q.r - 3.6 + 1.5 * s) * Math.cos(t), c.y + (q.r - 3.6 + 1.5 * s) * Math.sin(t), z));
      }
      // and the bushes' rounded faces along its near side
      const side = run(disc(c.x, c.y, q.r, n * 8), front).map((s) => P(s.u, s.v, a + h * (0.3 + 0.42 * Math.abs(Math.sin((Math.atan2(s.nv, s.nu) * n) / 2)))));
      q.leaf.setAttribute("d", poly(pts) + open(side));
    });
  }

  // the hut: a raised deck, plank walls, a steep hipped roof of thatch
  const hut = (pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((p) => P(...p))) }, g);
  const [dr, di] = rings(93, 88, 129, 118, 2, 1);
  put(solid(g), prism(P, front, dr, di, 0, 3));
  const [wr] = rings(98, 92, 123, 111, 1.2, 0.5);
  put(solid(g), prism(P, front, wr, null, 3, 18));
  hut([[123, 106, 3], [123, 106, 14], [123, 98, 14], [123, 98, 3]], "nf");
  hut([[104, 111, 8], [104, 111, 14], [115, 111, 14], [115, 111, 8]], "nf lo");
  const eave = ringAt(P, rings(93, 87, 128, 116, 3, 1)[0], 16), ridge = [P(105, 101.5, 33), P(116, 101.5, 33)];
  mk("path", { class: "sil", d: poly(hull([...eave, ...ridge])) }, g);
  mk("path", { class: "nf lo", d: seg(P(127, 115, 17.5), ridge[1]) + seg(P(94.5, 115, 17.5), ridge[0]) + seg(P(127, 88.5, 17.5), ridge[1]) }, g);

  const all = hills.flatMap((c) => c.rows);
  const B = register(stage, (_dt, now) => { for (const c of hills) draw(c, now); return all.some((q) => !tdone(q.t, now)); });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    for (const c of [...hills].reverse()) for (const q of [...c.rows].reverse()) {
      const [x, y] = unproj(C, sx, sy, q.top - 2);
      if (Math.hypot(x - c.x, y - c.y) < q.r + 3) return q;
    }
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -8 || y < -8 || x > 153 || y > 144) return null;
    const d = (c) => Math.hypot(x - c.x, y - c.y) - c.r;
    return hills.reduce((a, b) => (d(b) < d(a) ? b : a)).rows[0];
  }
  let act;
  function choose(q) {
    if (q === act) return;
    act = q;
    const now = performance.now();
    for (const o of all) {
      const d = q && o.h === q.h ? Math.abs(o.k - q.k) : 9;
      tset(o.t, q ? H0 + (GROW[d] || 0) * Math.min(1.1, 0.25 + o.r / 32) : restH(o.h, o.k), now, q ? Math.min(d, 4) * stag : 0);
      o.el.classList.toggle("hi", q ? o === q : o.h === FAV.h && o.k === FAV.k);
    }
    read.textContent = q ? Math.round(q.r * 1.2) + " kg" : "rest";
    B.wake();
  }
  choose(null);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "teaplantation",
  means: "Three hills combed in rows of tea beside a picker's hut: the row under the pointer grows, and the rows around it follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[142, 146], [283, 156], [118, 192], null],
  mount,
});
