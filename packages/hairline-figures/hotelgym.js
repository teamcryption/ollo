/**
 * Hotel gym: two walls of a room with a long mirror, a window, a rack of
 * dumbbells on the side wall and three treadmills facing the mirror. The
 * pointer picks a treadmill by where it stands: its deck tilts up and its
 * belt runs, and the machines beside it tilt a little, staggered from it.
 * At rest the middle one stands inclined, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, front, g, W3, line, rod, box, fy, fx, disc, cyl };
}

const W = 132, D = 100, H = 62, N = 3, TW = 20, Y0 = 30, Y1 = 86, FAV = 1, REST = [2, 7, 0];
const XS = [34, 66, 98];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { P, front, g, line, rod, box, fy, fx, cyl } = kit(svg, 1.72, W, D, H);

  // the mirror on the back wall, the window on the side wall
  line(g, fy(0, 26, 10, 124, 52, 1.4), "");
  for (const [a, b] of [[44, 36], [92, 72], [104, 84]]) rod(g, [[a, 0, 48], [b, 0, 16]], "nf lo");
  line(g, fx(0, 74, 22, 94, 52, 1.2), "");
  rod(g, [[0, 84, 22], [0, 84, 52]], "nf lo");

  // the dumbbell rack
  box(g, 2, 14, 12, 18, 0, 34); box(g, 2, 58, 12, 62, 0, 34);
  for (const z of [12, 24]) {
    box(g, 2, 14, 13, 62, z - 2, z, 1, 0.5);
    for (let k = 0; k < 4; k++) {
      const y = 21 + k * 10;
      rod(g, [[7, y, z + 2.6], [7, y + 6, z + 2.6]]);
      cyl(g, 7, y, 2.6 - k * 0.2, z, z + 5.2 - k * 0.4); cyl(g, 7, y + 6, 2.6 - k * 0.2, z, z + 5.2 - k * 0.4);
    }
  }

  const tms = XS.map((x0, k) => {
    const grp = mk("g", {}, g);
    const deck = solid(grp), belt = line(grp, "", "nf lo");
    const back = mk("g", {}, grp);
    return { k, x0, grp, deck, belt, back, lift: tween(REST[k]), run: tween(0), last: "" };
  });

  function draw(t, lift, ph) {
    const key = lift.toFixed(2) + "," + ph.toFixed(2);
    if (key === t.last) return;
    t.last = key;
    const x0 = t.x0, x1 = x0 + TW;
    const zt = (y) => 6 + lift * (Y1 - y) / (Y1 - Y0);
    const ring = rrect(x0, Y0, x1, Y1, 3, 6), inner = rrect(x0 + 1.2, Y0 + 1.2, x1 - 1.2, Y1 - 1.2, 2, 6);
    const pts = ring.map((q) => P(q.u, q.v, 0)).concat(ring.map((q) => P(q.u, q.v, zt(q.v))));
    put(t.deck, { sil: poly(hull(pts)), crease: open(run(inner, front).map((q) => P(q.u, q.v, zt(q.v)))) });
    let d = "";
    for (let j = 0; j < 9; j++) { const y = Y0 + 8 + ((j * 5.6 + ph) % 46); d += seg(P(x0 + 3, y, zt(y)), P(x1 - 3, y, zt(y))); }
    t.belt.setAttribute("d", d);
    // uprights, handrails and the console ride on the deck's far end
    t.back.replaceChildren();
    const zb = zt(Y0 + 4);
    for (const x of [x0 + 1.5, x1 - 1.5]) { rod(t.back, [[x, Y0 + 4, zb], [x, Y0 + 2, zb + 32]], "sil"); rod(t.back, [[x, Y0 + 3, zb + 24], [x, Y0 + 20, zb + 24]]); }
    box(t.back, x0 - 1, Y0 - 3, x1 + 1, Y0 + 5, zb + 31, zb + 36, 2, 1);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of tms) { draw(t, tval(t.lift, now), tval(t.run, now)); if (!tdone(t.lift, now) || !tdone(t.run, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = tms.map((t) => P(t.x0 + TW / 2, (Y0 + Y1) / 2, 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 22 && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tms.forEach((t, k) => {
      const dd = Math.abs(k - a), delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(t.lift, a < 0 ? REST[k] : dd === 0 ? 13 : dd === 1 ? 4 : 1, now, delay);
      if (k === a) tset(t.run, Math.round(tval(t.run, now)) + 28, now, delay);
      t.deck.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : [8, 12, 10][a] + " km/h";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelgym",
  means: "A hotel gym with three treadmills before a mirror: the one under the pointer tilts up and its belt runs; its neighbours tilt a little.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[163, 192], [202, 211], [241, 231], null],
  mount,
});
