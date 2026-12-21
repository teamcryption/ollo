/**
 * Computer vision: a street corner on one slab, a pavement along the back
 * with a camera on a tall pole and a conifer, and on the road a car, a bin
 * and a traffic cone. The pointer picks an object: the camera turns to it
 * and four framing brackets slide over and close in on it. At rest the
 * brackets hold the car, bright. The slider is how far the brackets close.
 *
 * The pattern: pick one of a few by screen x from their resting middles;
 * the brackets are one tween of a screen box.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CAMX = 8, CAMY = 6, POLE = 44, FAV = 0;
const NAME = ["car", "bin", "cone", "tree"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pad = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, -4], [100, 60, -4], [100, 0, -4], [0, 60, -4], [CAMX, CAMY, POLE + 8], [90, 8, 32]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const taper = (s, foot, top, inner, z0, z1) => { s.sil.setAttribute("d", poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1))))); s.cr.setAttribute("d", ""); return s; };

  box(solid(g), 0, 0, 100, 60, 4, 1.5, -4, 0);
  box(solid(g), 1, 1, 99, 15, 3, 1, 0, 2);
  mk("path", { class: "dash", d: seg(P(4, 38, 0), P(96, 38, 0)) }, g);
  box(solid(g), CAMX - 1.5, CAMY - 1.5, CAMX + 1.5, CAMY + 1.5, 1.2, 0.4, 2, POLE);
  const sight = mk("path", { class: "dash" }, g);
  const camEl = solid(g), lens = mk("path", { class: "nf lo" }, camEl.g);

  // the car: body, a tapered cabin, two wheels drawn on its near side
  const car = box(solid(g), 18, 26, 46, 40, 4, 1.2, 2, 9);
  mk("path", { class: "nf lo", d: [24, 40].map((x) => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.push(P(x + 2.8 * Math.cos(a), 40, 3.4 + 2.8 * Math.sin(a))); } return poly(p); }).join("") }, car.g);
  const cab = solid(g);
  taper(cab, rrect(24, 27.5, 40, 38.5, 3, 6), rrect(27, 28.8, 37, 37.2, 2.5, 6), null, 9, 15);
  // the tree on the pavement: trunk and a conifer crown
  box(solid(g), 88.8, 6.8, 91.2, 9.2, 1.1, 0.4, 2, 12);
  taper(solid(g), rrect(84, 2, 96, 14, 6, 10), rrect(89.4, 7.4, 90.6, 8.6, 0.6, 4), null, 11, 32);
  // the bin: a round can with a lid
  box(solid(g), 74, 18, 82, 26, 4, 1, 0, 10);
  box(solid(g), 73.3, 17.3, 82.7, 26.7, 4.7, 1, 10, 11.6);
  // the cone on its square foot
  box(solid(g), 58, 41, 66, 49, 1.2, 0.5, 0, 1.5);
  taper(solid(g), rrect(59.6, 42.6, 64.4, 47.4, 2.4, 6), rrect(61.6, 44.6, 62.4, 45.4, 0.4, 4), null, 1.5, 13);

  const objs = [[19, 27, 45, 39, 13], [73, 17, 83, 27, 12], [58, 41, 66, 49, 13], [84, 2, 96, 14, 32]].map(([x0, y0, x1, y1, h]) => {
    const pts = [];
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [0, h]) pts.push(P(x, y, z));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], c: [(x0 + x1) / 2, (y0 + y1) / 2] };
  });

  // the brackets: four corners of one screen box
  const br = mk("path", { class: "nf hi" }, g);
  const tb = objs[FAV].box.map((v) => tween(v)), ang = tween(Math.atan2(objs[FAV].c[1] - CAMY, objs[FAV].c[0] - CAMX));
  let last = "";
  function draw(now) {
    const b = tb.map((t) => tval(t, now)), a = tval(ang, now), key = b.map((v) => v.toFixed(1)).join() + a.toFixed(3) + pad;
    if (key === last) return;
    last = key;
    const s = 3 + 9 * (1 - pad / 90), x0 = b[0] - s, y0 = b[1] - s, x1 = b[2] + s, y1 = b[3] + s, L = 7;
    br.setAttribute("d", [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].map(([x, y, dx, dy]) => open([[x + dx * L, y], [x, y], [x, y + dy * L]])).join(""));
    const c = Math.cos(a), si = Math.sin(a), rot = (r) => r.map((q) => ({ u: CAMX + q.u * c - q.v * si, v: CAMY + q.u * si + q.v * c, nu: q.nu * c - q.nv * si, nv: q.nu * si + q.nv * c }));
    put(camEl, prism(P, front, rot(rrect(-5, -3, 7, 3, 2, 4)), rot(rrect(-4.2, -2.2, 6.2, 2.2, 1.2, 4)), POLE, POLE + 6));
    const lp = [];
    for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2, v = 1.8 * Math.cos(t), z = POLE + 3 + 1.8 * Math.sin(t); lp.push(P(CAMX + 7 * c - v * si, CAMY + 7 * si + v * c, z)); }
    lens.setAttribute("d", poly(lp));
    const LP = P(CAMX + 7 * c, CAMY + 7 * si, POLE + 3);
    sight.setAttribute("d", seg(LP, [x0, y1]) + seg(LP, [x1, y1]) + seg(LP, [x1, y0]));
  }

  const B = register(stage, (_dt, now) => { draw(now); return !tb.every((t) => tdone(t, now)) || !tdone(ang, now); });
  bag.add(B.unregister);

  const mids = objs.map((o) => [(o.box[0] + o.box[2]) / 2, (o.box[1] + o.box[3]) / 2]);
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), o = objs[a < 0 ? FAV : a];
    act = a;
    o.box.forEach((v, i) => tset(tb[i], v, now, 0));
    tset(ang, Math.atan2(o.c[1] - CAMY, o.c[0] - CAMX), now, 0);
    read.textContent = a < 0 ? "rest" : NAME[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pad = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "aivision",
  means: "Computer vision: a pole camera over a street turns to the object under the pointer and framing brackets close in on it.",
  rules: [1, 3, 5, 8],
  range: [0, 45, 90],
  tour: [[164, 183], [195, 222], [305, 186], null],
  mount,
});
