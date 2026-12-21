/**
 * Self-build stages: three pegged plots in a row on one strip of land. The
 * first holds a poured slab, the second a timber frame of posts, plates and
 * roof trusses, the third the finished house with its gable roof, door and
 * windows. The pointer picks a plot: it builds up to a finished house, and
 * the plot beside it moves on one stage, staggered from it. At rest the
 * three stages stand in order and the frame is bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row; the pick is the plot whose rest
 * centre is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = [0, 54, 108], REST = [1, 2, 3], WH = 20, RH = 13, SL = 3, FAV = 1;
const POSTS = [[8, 8], [22, 8], [36, 8], [8, 21], [36, 21], [8, 34], [22, 34], [36, 34]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-6, -6, -3], [158, 50, -3], [158, -6, -3], [-6, 50, -3], [6, 6, SL + WH + RH], [146, 36, SL + WH + RH]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const s = solid(g), [r, i] = rings(-6, -6, 158, 50, 3, 1.4); put(s, prism(P, front, r, i, -3, 0)); }

  const plots = PX.map((x0, k) => {
    mk("path", { d: poly(rrect(x0 + 1, 1, x0 + 43, 43, 1, 2).map((q) => P(q.u, q.v, 0))), class: "nf dash" }, g);
    const slab = solid(g), posts = POSTS.map(() => solid(g)), walls = solid(g);
    const ope = mk("path", { class: "nf" }, g), truss = mk("path", { class: "nf lo" }, g), roof = solid(g);
    return { k, x0, slab, posts, walls, ope, truss, roof, s: tween(REST[k]), last: NaN };
  });

  const box = (el, x0, y0, x1, y1, z0, z1, r, b) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, ri, ii, z0, z1)); };
  const clear = (el) => { el.sil.setAttribute("d", ""); el.cr.setAttribute("d", ""); };
  function draw(p, s) {
    const x = p.x0, f1 = clamp(s, 0, 1), f2 = clamp(s - 1, 0, 1), f3 = clamp(s - 2, 0, 1);
    box(p.slab, x + 6, 6, x + 38, 36, 0, Math.max(0.6, SL * f1), 1.5, 0.8);
    p.posts.forEach((el, i) => {
      const [px, py] = POSTS[i];
      if (f2 < 0.05) clear(el); else box(el, x + px - 1, py - 1, x + px + 1, py + 1, SL, SL + WH * f2, 0.8, 0.3);
    });
    if (f3 < 0.04) clear(p.walls); else box(p.walls, x + 8, 8, x + 36, 34, SL, SL + WH * f3, 1.2, 0.7);
    let t = "";
    if (f2 > 0.05) {
      const zt = SL + WH * f2, zr = zt + RH * f2;
      t += open([P(x + 8, 8, zt), P(x + 36, 8, zt), P(x + 36, 34, zt), P(x + 8, 34, zt), P(x + 8, 8, zt)]);
      for (const gx of [8, 22, 36]) t += open([P(x + gx, 8, zt), P(x + gx, 21, zr), P(x + gx, 34, zt)]);
      t += seg(P(x + 8, 21, zr), P(x + 36, 21, zr));
    }
    p.truss.setAttribute("d", t);
    if (f3 < 0.04) clear(p.roof);
    else {
      const ze = SL + WH, zr = ze + RH * f3;
      const pts = [[x + 5, 6, ze], [x + 39, 6, ze], [x + 39, 36, ze], [x + 5, 36, ze], [x + 5, 21, zr], [x + 39, 21, zr]].map((q) => P(...q));
      put(p.roof, { sil: poly(hull(pts)), crease: open([P(x + 5, 21, zr), P(x + 39, 21, zr), P(x + 39, 36, ze)]) });
    }
    const on = (q, fx) => fx(q);
    p.ope.setAttribute("d", f3 < 0.97 ? "" :
      poly(rrect(x + 14, SL, x + 21, SL + 13, 0.8, 2).map((q) => on(q, (r) => P(r.u, 34, r.v)))) +
      poly(rrect(x + 26, SL + 7, x + 32, SL + 14, 0.8, 2).map((q) => P(q.u, 34, q.v))) +
      poly(rrect(13, SL + 7, 19, SL + 14, 0.8, 2).map((q) => P(x + 36, q.u, q.v))) +
      poly(rrect(24, SL + 7, 30, SL + 14, 0.8, 2).map((q) => P(x + 36, q.u, q.v))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of plots) {
      const s = tval(p.s, now);
      if (s !== p.last) { draw(p, s); p.last = s; }
      if (!tdone(p.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = plots.map((p) => P(p.x0 + 22, 22, 12));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 44 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    plots.forEach((p, k) => {
      const d = Math.abs(k - a), t = a < 0 ? REST[k] : d === 0 ? 3 : d === 1 ? Math.min(3, REST[k] + 1) : REST[k];
      tset(p.s, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const hi = k === (a < 0 ? FAV : a);
      for (const el of [p.slab, p.walls, p.roof, ...p.posts]) el.sil.classList.toggle("hi", hi);
    });
    read.textContent = a < 0 ? "rest" : `p${a + 1} · stage 3`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "housefoundationplot",
  means: "Three self-build plots in a row, slab, frame and finished house: the plot under the pointer builds up to a house.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[129, 146], [200, 170], [270, 205], null],
  mount,
});
