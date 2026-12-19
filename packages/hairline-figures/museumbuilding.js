/**
 * Museum: a hall on stepped ground behind six columns, with a pediment and a
 * glass skylight in its roof. The pointer lifts the whole roof off, higher as
 * it nears the middle, and the exhibits stand in the open hall: a long-necked
 * skeleton, a bust and a vase on plinths. At rest the roof is on, its
 * pediment bright. The slider is how high the roof goes.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 88, F = 9, WT = 31, RZ = 35, MAX = 62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.94);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [50, 6, 59 + MAX]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const V = (pts) => pts.map((q) => P(...q));
  // a turned solid: rings [radius, height] round one upright axis
  const turned = (x, y, secs) => path(poly(hull(secs.flatMap(([r, z]) => circ(r, 20).map((q) => P(x + q.u, y + q.v, z))))), "");

  // three steps, the floor, the two far walls
  for (let i = 0; i < 3; i++) box(g, i * 3, i * 3, W - i * 3, D - i * 3.6, i * 3, i * 3 + 3, 2, 0.8);
  box(g, 11, 10, 89, 13, F, WT); box(g, 11, 10, 14, 62, F, WT);
  path([26, 46, 66].map((x) => poly(V([[x, 13, 16], [x + 12, 13, 16], [x + 12, 13, 27], [x, 13, 27]]))).join(""), "nf lo");

  // the exhibits: a vase in the corner, a skeleton on a long plinth, a bust
  box(g, 75, 15, 84, 24, F, 22);
  turned(79.5, 19.5, [[1.8, 22], [4.2, 27], [4, 30], [2, 33]]); turned(79.5, 19.5, [[1.8, 32.6], [2.8, 35]]);
  box(g, 22, 22, 70, 34, F, 13, 1.5, 1);
  const bone = (pts, r = 6) => { const q = V(pts); return open(fillet(q, q.map(() => r), 4).slice(2, -2)); };
  const Y = 28, spine = [[72, 17], [65, 22], [58, 29], [50, 33], [42, 32], [36, 34], [31, 40], [28, 47], [24, 49]];
  const bones = [path(open(V(spine.map(([x, z]) => [x, Y, z]))), "nf"), path("", "nf"), path(poly(hull(V([[26, Y, 50.5], [23, Y, 50.5], [18.5, Y, 47], [19, Y, 45.6], [25, Y, 46.5]]))), "")];
  let legs = "", ribs = "";
  for (const [x, z, s] of [[41, 32, -1], [56, 30.5, -1], [41, 32, 1], [56, 30.5, 1]]) legs += open(V([[x, Y, z], [x + 1.5, Y + s * 3, 22], [x, Y + s * 3.4, 13.2], [x - 2.4, Y + s * 3.4, 13.2]]));
  for (let x = 43.5; x < 55; x += 2.6) ribs += open(V([[x, Y, 32.6], [x - 0.6, Y + 3.2, 29], [x - 0.4, Y + 2.4, 24.5]]));
  bones[1].setAttribute("d", legs);
  path(ribs, "nf");
  box(g, 22, 44, 31, 53, F, 19);
  turned(26.5, 48.5, [[3.6, 19], [2, 21], [2, 23]]); turned(26.5, 48.5, [[2, 23], [3.4, 26], [3.4, 29], [1.6, 32]]);

  // the near walls, with the door; then the columns and the beam they carry
  box(g, 86, 10, 89, 62, F, WT); box(g, 11, 59, 89, 62, F, WT);
  path(poly(V([[43, 62, F], [57, 62, F], [57, 62, 25], [43, 62, 25]])) + seg(P(50, 62, F), P(50, 62, 25)), "nf");
  path([22, 36, 50].map((y) => poly(V([[89, y - 4, 15], [89, y + 4, 15], [89, y + 4, 26], [89, y - 4, 26]]))).join(""), "nf lo");
  for (let i = 0; i < 6; i++) {
    const x = 15 + i * 14;
    box(g, x - 3.6, 67.4, x + 3.6, 74.6, F, F + 1.6, 0.8, 0.5);
    turned(x, 71, [[2.7, F + 1.6], [2.3, WT - 2]]);
    path([-1, 0.4].map((u) => seg(P(x + u, 73.2, F + 3), P(x + u * 0.9, 73, WT - 3))).join(""), "nf lo");
    box(g, x - 3.2, 67.8, x + 3.2, 74.2, WT - 2, WT, 0.8, 0.5);
  }
  box(g, 10, 67, 90, 75, WT, RZ, 1, 0.8);

  // the roof: cornice, two slopes, pediment, skylight
  const rg = mk("g", {}, g), el = (cls) => path("", cls, rg);
  const corn = solid(rg), slope = el(""), ped = el("sil"), inset = el("nf lo"), sky = el(""), bars = el("nf lo");
  const [cr, ci] = rings(6, 6, 94, 78, 1.4, 1);
  function drawRoof(h) {
    const z = RZ + h, on = (x, y, up = 0) => P(x, y, z + 4 + 20 * (1 - Math.abs(x - 50) / 42) + up);
    const path3 = prism(P, front, cr, ci, z, z + 4);
    put(corn, path3);
    const tri = [on(8, 76), on(50, 76), on(92, 76)];
    slope.setAttribute("d", poly(hull([on(8, 8), on(50, 8), on(92, 8), ...tri])));
    ped.setAttribute("d", poly(fillet(tri, [1.5, 2, 1.5], 4)));
    inset.setAttribute("d", poly([on(19, 76, -2.2), on(50, 76, -4), on(81, 76, -2.2)]) + poly(circ(4, 24).map((q) => P(50 + q.u, 76, z + 11 + q.v))));
    sky.setAttribute("d", poly([on(58, 16), on(82, 16), on(82, 66), on(58, 66)]));
    let d = seg(on(70, 16), on(70, 66));
    for (let y = 26; y < 66; y += 10) d += seg(on(58, y), on(82, y));
    bars.setAttribute("d", d);
  }

  const lift = spring(0), mid = P(50, 44, 30);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(lift, dt);
    if (lift.x !== last) { last = lift.x; drawRoof(Math.max(0, last)); }
    return moving;
  });
  bag.add(B.unregister);
  function aim(p) {
    const r = p ? Math.hypot((p[0] - mid[0]) / 165, (p[1] - mid[1]) / 125) : 9, on = r < 1;
    lift.t = on ? high * clamp(1.25 - r * 0.9, 0.35, 1) : 0;
    ped.classList.toggle("hi", !on);
    for (const b of bones) b.classList.toggle("hi", on);
    read.textContent = on ? Math.round(lift.t / 2) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "museumbuilding",
  means: "A columned museum: its roof lifts off as the pointer nears the middle, and the exhibits stand in the open hall.",
  rules: [3, 5, 6, 8],
  range: [36, 58, 62],
  tour: [[200, 190], [110, 210], [230, 180], null],
  mount,
});
