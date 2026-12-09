/**
 * Kakelugn: a tall tiled stove on a plinth under a stepped crown, its tiles
 * marked by seams, a brass door low on its front. The pointer's nearness
 * swings the door open on its hinge, on a spring, and the flames inside take
 * the bright. At rest the door stands ajar, bright. The slider is how far
 * the door may open.
 *
 * The pattern: one part answering the pointer's distance (a falloff to a floor).
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 36, Y = 30, ZT = 92, DX = 12, DW = 12, DZ0 = 18, DZ1 = 32, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, near = -1;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-2, -2, 0], [X + 2, Y + 2, 0], [X + 3, -3, ZT + 10], [-3, Y + 3, ZT + 10], [DX, Y + DW + 2, DZ0], [X + 3, Y + 3, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const slab = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  slab(-2, -2, X + 2, Y + 2, 1.5, 1, 0, 6);
  slab(0, 0, X, Y, 2.5, 1.2, 6, ZT);
  slab(-3, -3, X + 3, Y + 3, 1.5, 1, ZT, ZT + 6);
  slab(-1, -1, X + 1, Y + 1, 1.5, 1, ZT + 6, ZT + 10);

  // tile seams on the two faces the reader sees
  let d = "";
  for (let z = 6 + 10.75; z < ZT - 2; z += 10.75) d += open([P(1.5, Y, z), P(X, Y, z), P(X, 1.5, z)]);
  for (const x of [12, 24]) d += open([P(x, Y, 7), P(x, Y, ZT - 1)]);
  for (const y of [10, 20]) d += open([P(X, y, 7), P(X, y, ZT - 1)]);
  mk("path", { d, class: "nf lo" }, g);
  mk("path", { d: poly([P(DX - 1, Y, DZ0 - 1), P(DX + DW + 1, Y, DZ0 - 1), P(DX + DW + 1, Y, DZ1 + 1), P(DX - 1, Y, DZ1 + 1)]) }, g);
  // flames: three tongues standing in the firebox
  let fl = "";
  for (const [x, h] of [[DX + 3, 8], [DX + 6, 11], [DX + 9, 7]]) {
    const pts = [];
    for (let t = 0; t <= 8; t++) { const s = t / 8; pts.push(P(x + Math.sin(s * 6) * (1 - s) * 1.6 - 1.6 * (1 - s) + (t > 4 ? 0 : 0), Y - 0.5, DZ0 + 0.5 + h * s)); }
    for (let t = 8; t >= 0; t--) { const s = t / 8; pts.push(P(x + 1.6 * (1 - s) + Math.sin(s * 6) * (1 - s) * 1.6, Y - 0.5, DZ0 + 0.5 + h * s)); }
    fl += poly(pts);
  }
  const flames = mk("path", { d: fl, class: "nf" }, g);
  const door = mk("path", { class: "sil hi" }, g), panel = mk("path", { class: "nf lo" }, g);

  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 0.01) return;
    last = deg;
    const a = rad(deg), ex = Math.cos(a), ey = Math.sin(a), nx = -ey, ny = ex;
    const pt = (u, w, z) => P(DX + u * ex + w * nx, Y + u * ey + w * ny, z);
    const pts = [];
    for (const u of [0, DW]) for (const w of [0, 1.2]) for (const z of [DZ0, DZ1]) pts.push(pt(u, w, z));
    door.setAttribute("d", poly(hull(pts)));
    const w = nx + ny > 0 ? 1.2 : 0;
    panel.setAttribute("d", poly([pt(2, w, DZ0 + 2), pt(DW - 2, w, DZ0 + 2), pt(DW - 2, w, DZ1 - 2), pt(2, w, DZ1 - 2)]));
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(X / 2, Y, DZ1);
  function aim() {
    const f = near < 0 ? 0 : near < 50 ? 1 : clamp(1 - (near - 50) / 110, 0.12, 1);
    sp.t = near < 0 ? REST : REST + (max - REST) * f;
    door.classList.toggle("hi", near < 0);
    flames.classList.toggle("hi", near >= 0);
    read.textContent = near < 0 ? "rest" : Math.round(200 + 6 * sp.t) + "°C";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { near = Math.hypot(sx - mid[0], sy - mid[1]); aim(); },
    leave: () => { near = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "kakelugn",
  means: "A tiled stove under a stepped crown: as the pointer nears, the brass door swings open and the flames inside take the light.",
  rules: [1, 3, 4, 5],
  range: [40, 105, 110],
  tour: [[176, 201], [195, 60], [205, 270], null],
  mount,
});
