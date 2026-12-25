/**
 * Local SEO: a square map tile with two roads and four shops along a street,
 * each with a gable roof, a door, a window and an awning. One map pin stands
 * on a shop's roof. The pointer picks a shop by where it stands along the
 * street: the pin lifts off, arcs over and lands on that roof. At rest the
 * pin marks the second shop, bright. The slider is the arc's height.
 *
 * The pattern: one of many in a single row, picked by screen x.
 */
const {
  Cam, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.3, SH = [[2, 58], [21, 39], [40, 20], [59, 1]], W = 7, HT = [12, 16, 11, 14], RG = 6, REST = 1;
const DIST = ["90 m", "240 m", "410 m", "650 m"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let arc = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-14, -14, -4], [76, -14, -4], [76, 76, -4], [-14, 76, -4], [30, 30, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the tile, with two roads crossing
  box(g, -14, -14, 76, 76, 8, 1.6, -4, 0);
  const road = [];
  for (const c of [76, 88]) road.push(seg(P(c - 76 + 2, 74, 0), P(74, c - 76 + 2, 0)));
  for (const d of [-1, 6]) road.push(seg(P(Math.max(-12, d - 12), Math.max(-12, -12 - d), 0), P(Math.min(74, 74 + d), Math.min(74, 74 - d), 0)));
  mk("path", { class: "nf lo", d: road.join("") }, g);

  // the shops: body, gable roof, door, window, awning
  const top = (k) => HT[k] + RG;
  SH.forEach(([x, y], k) => {
    const grp = mk("g", {}, g), h = HT[k];
    box(grp, x - W, y - W, x + W, y + W, 1.6, 0.8, 0, h);
    const foot = rrect(x - W - 1.2, y - W - 1.2, x + W + 1.2, y + W + 1.2, 1, 4), ridge = rrect(x - W - 1.2, y - 0.4, x + W + 1.2, y + 0.4, 0.3, 2);
    const roof = solid(grp);
    roof.sil.setAttribute("d", poly(hull(ringAt(P, foot, h).concat(ringAt(P, ridge, h + RG)))));
    roof.cr.setAttribute("d", open([P(x - W - 1.2, y, h + RG), P(x + W + 1.2, y, h + RG), P(x + W + 1.2, y + W + 1.2, h)]));
    mk("path", { class: "nf lo", d: open([P(x - 2, y + W, 0), P(x - 2, y + W, 6.5), P(x + 2, y + W, 6.5), P(x + 2, y + W, 0)]) + poly([P(x + W, y - 3, 4), P(x + W, y + 3, 4), P(x + W, y + 3, 8.5), P(x + W, y - 3, 8.5)]) }, grp);
    box(grp, x - 5, y + W, x + 5, y + W + 3.2, 0.8, 0.5, 8, 9);
  });

  // the pin: a teardrop standing on its tip, a hole in its head
  const pg = mk("g", {}, g), pin = mk("path", { class: "sil hi" }, pg), hole = mk("path", { class: "nf lo" }, pg);
  const RR = 6.5 * S;
  function drawPin([x, y, z]) {
    const c = P(x, y, z + 18), pts = [P(x, y, z)], hp = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push([c[0] + RR * Math.cos(a), c[1] + RR * Math.sin(a)]); hp.push([c[0] + RR * 0.4 * Math.cos(a), c[1] + RR * 0.4 * Math.sin(a)]); }
    pin.setAttribute("d", poly(hull(pts)));
    hole.setAttribute("d", poly(hp));
  }
  const at = (k) => [SH[k][0], SH[k][1], top(k)];
  let from = at(REST), to = at(REST), u = tween(1), lastU = NaN, hop = 0;
  const pos = (t) => [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t) + Math.sin(Math.PI * t) * hop];

  const B = register(stage, (_dt, now) => {
    const t = tval(u, now);
    if (t !== lastU) { lastU = t; drawPin(pos(t)); }
    return !tdone(u, now);
  });
  bag.add(B.unregister);

  const mids = SH.map(([x, y]) => P(x, y, 0));
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -20 || y < -20 || x > 80 || y > 80) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return best;
  }

  let act = -2, cur = REST;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const k = a < 0 ? REST : a;
    read.textContent = a < 0 ? "rest" : DIST[a];
    if (k === cur) return;
    const now = performance.now();
    from = pos(tval(u, now)); to = at(k); cur = k; hop = arc;
    u = tween(0); tset(u, 1, now, 0);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { arc = v; }, destroy: bag.dispose };
}

hairline({
  name: "localseo",
  means: "A map tile with four shops along a street: the map pin lifts off and lands on the roof of the shop under the pointer.",
  rules: [1, 4, 5, 8],
  range: [6, 18, 30],
  tour: [[130, 170], [233, 160], [300, 160], null],
  mount,
});
