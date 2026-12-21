/**
 * Target audience: a stepped bullseye, four round tiers rising to the centre,
 * with thirteen little standing people spread over its rings. The pointer
 * picks a ring: everyone on it and on the rings inside it rises on a column,
 * staggered out from the pointer, and the person nearest it is bright. At
 * rest the centre person stands raised and bright, the inner ring a little.
 * The slider is how high they rise.
 *
 * The pattern: stepped parts; the hit unprojects onto each tier's own top,
 * innermost first, so a raised tier never hides the ring behind it.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = [60, 43, 27, 12], Z = [3, 6, 9, 12], PCT = [25, 50, 75, 100];
const SPOTS = [[3, 0, 0]].concat([30, 150, 270].map((a) => [2, 19.5, a]), [45, 135, 225, 315].map((a) => [1, 35, a]), [18, 90, 162, 234, 306].map((a) => [0, 51.5, a]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.3);
  const box = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [60 * Math.cos(k * Math.PI / 4), 60 * Math.sin(k * Math.PI / 4), 0]);
  fit(C, box.concat([[0, 0, 12 + 18 + 17], [-36, -36, 3 + 18 + 17]]), 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, cy, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  const sv = Math.sqrt(1 - 0.25);

  const figs = SPOTS.map(([t, r, a], k) => {
    const x = r * Math.cos(a * Math.PI / 180), y = r * Math.sin(a * Math.PI / 180);
    return { k, t, x, y, rest: t === 3 ? 0.6 : t === 2 ? 0.2 : 0, h: null, last: NaN };
  });
  const tier = (i) => { const s = solid(g); put(s, prism(P, front, rrect(-R[i], -R[i], R[i], R[i], R[i], 14), rrect(-R[i] + 1.4, -R[i] + 1.4, R[i] - 1.4, R[i] - 1.4, R[i] - 1.4, 14), i ? Z[i - 1] : 0, Z[i])); };
  const makeFig = (f) => {
    const fg = mk("g", {}, g);
    f.col = solid(fg); f.body = solid(fg); f.head = mk("path", { class: "sil" }, fg); f.h = tween(f.rest * lift);
  };
  // paint order: each tier, then the people standing behind the next tier up; the front half last, far to near
  for (let i = 0; i < 4; i++) {
    tier(i);
    figs.filter((f) => f.t === i && (i === 3 || f.x + f.y < 0)).sort((a, b) => a.x + a.y - (b.x + b.y)).forEach(makeFig);
  }
  figs.filter((f) => f.t < 3 && f.x + f.y >= 0).sort((a, b) => a.x + a.y - (b.x + b.y)).forEach(makeFig);

  function draw(f, h) {
    if (h === f.last) return;
    f.last = h;
    const z0 = Z[f.t], zb = z0 + h, zt = zb + 8;
    if (h > 0.3) put(f.col, prism(P, front, disc(f.x, f.y, 3.8), disc(f.x, f.y, 3), z0, zb));
    else { f.col.sil.setAttribute("d", ""); f.col.cr.setAttribute("d", ""); }
    f.body.sil.setAttribute("d", poly(hull(ringAt(P, disc(f.x, f.y, 3.2), zb).concat(ringAt(P, disc(f.x, f.y, 2.2), zt)))));
    f.body.cr.setAttribute("d", open(ringAt(P, run(disc(f.x, f.y, 1.6), front), zt)));
    const c = P(f.x, f.y, zt + 3.4), rp = (c[1] - P(f.x, f.y, zt + 6.2)[1]) / sv;
    f.head.setAttribute("d", poly(circ(rp, 20).map((q) => [c[0] + q.u, c[1] + q.v])));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    figs.forEach((f) => { draw(f, tval(f.h, now)); if (!tdone(f.h, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    for (let i = 3; i >= 0; i--) {
      const [x, y] = unproj(C, sx, sy, Z[i]);
      if (Math.hypot(x, y) <= R[i]) return { i, x, y };
    }
    return null;
  }

  let key = "";
  function setActive(h) {
    let near = null;
    if (h) figs.filter((f) => f.t === h.i).forEach((f) => { if (!near || Math.hypot(f.x - h.x, f.y - h.y) < Math.hypot(near.x - h.x, near.y - h.y)) near = f; });
    const k = h ? h.i + ":" + near.k : "rest";
    if (k === key) return;
    key = k;
    const now = performance.now();
    figs.forEach((f) => {
      const to = h ? (f.t >= h.i ? (f.t === h.i ? 1 : 0.7) : 0) * lift : f.rest * lift;
      tset(f.h, to, now, h ? Math.hypot(f.x - h.x, f.y - h.y) * 0.9 : 0);
      f.body.sil.classList.toggle("hi", h ? f === near : f.t === 3);
      f.head.classList.toggle("hi", h ? f === near : f.t === 3);
    });
    read.textContent = h ? PCT[h.i] + "%" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; key = "x"; setActive(null); }, destroy: bag.dispose };
}

hairline({
  name: "targetaudience",
  means: "A stepped bullseye with people on its rings: everyone on the ring under the pointer and the rings inside it rises.",
  rules: [1, 2, 3, 5],
  range: [6, 12, 18],
  tour: [[216, 229], [200, 177], [110, 200], null],
  mount,
});
