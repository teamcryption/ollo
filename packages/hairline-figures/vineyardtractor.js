/**
 * Straddle tractor: a tall narrow vineyard tractor, its chassis, hood and cab
 * carried high on four legs, a wheel at the foot of each, standing astride a
 * row of vines: trimmed canopy blocks between posts, a wire along the posts.
 * The pointer is where along the row to drive: the tractor rolls there on a
 * spring, straddling the row, and the parts it passes repaint in depth order.
 * At rest it stands a third of the way along, its cab bright. The slider is
 * the clearance under the chassis.
 *
 * The pattern: a continuous aim (spring on one position); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ROW = 100, WY = 11, WX = 9, R = 6, HW = 1.6, REST = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let clr = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-6, -16, -2], [ROW + 6, 16, -2], [ROW + 6, -16, -2], [-6, 16, -2], [14, 0, 70], [86, 0, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [gr, gi] = rings(-6, -16, ROW + 6, 16, 5, 2);
  put(solid(g), prism(P, front, gr, gi, -2, 0));
  mk("path", { class: "nf lo", d: seg(P(0, 0, 19), P(ROW, 0, 19)) + seg(P(0, 0, 12), P(ROW, 0, 12)) }, g);
  const row = mk("g", {}, g);

  // the row: posts and canopy blocks, each with its depth key
  const items = [];
  for (let x = 0; x <= ROW; x += 25) {
    const s = solid(row), [r, i] = rings(x - 1.2, -1.2, x + 1.2, 1.2, 1, 0.4);
    put(s, prism(P, front, r, i, 0, 21));
    items.push({ key: x, g: s.g });
  }
  for (let c = 6.25; c < ROW; c += 12.5) {
    const s = solid(row), [r, i] = rings(c - 5, -3.2, c + 5, 3.2, 3, 1.2);
    put(s, prism(P, front, r, i, 6, 18));
    items.push({ key: c, g: s.g });
  }
  // the tractor's feet: a leg and a wheel at each corner, keyed by where they stand
  const units = [[-WX, -WY], [WX, -WY], [-WX, WY], [WX, WY]].map(([dx, dy]) => {
    const ug = mk("g", {}, row), leg = solid(ug);
    return { dx, dy, g: ug, leg, sil: mk("path", { class: "sil" }, ug), face: mk("path", { class: "nf lo" }, ug), key: 0 };
  });
  const top = mk("g", {}, g), chassis = solid(top), hood = solid(top), cab = solid(top), roof = solid(top);
  cab.sil.classList.add("hi");

  function wheel(u, wx) {
    const disc = (y, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(wx + r * Math.cos(t), y, R + r * Math.sin(t)); });
    const y = u.dy;
    u.sil.setAttribute("d", poly(hull(disc(y - HW, R).concat(disc(y + HW, R)))));
    u.face.setAttribute("d", poly(disc(y + HW, R - 1.4)) + poly(disc(y + HW, R * 0.36)));
  }
  const box = (s, x0, y0, x1, y1, r, z0, z1) => { const [a, b] = rings(x0, y0, x1, y1, r, 1); put(s, prism(P, front, a, b, z0, z1)); };

  const sp = spring(REST);
  let last = "", order = "";
  function draw() {
    const tx = sp.x, key = tx.toFixed(3) + "," + clr;
    if (key === last) return;
    last = key;
    const H = clr;
    for (const u of units) {
      const wx = tx + u.dx;
      u.key = wx + u.dy;
      box(u.leg, wx - 1.4, u.dy - 1.4, wx + 1.4, u.dy + 1.4, 1, R, H + 1);
      wheel(u, wx);
    }
    box(chassis, tx - 13, -13.5, tx + 13, 13.5, 4, H, H + 5);
    box(hood, tx + 1, -6, tx + 12, 6, 3, H + 5, H + 12);
    box(cab, tx - 11, -8, tx + 1, 8, 3, H + 5, H + 22);
    box(roof, tx - 12.5, -9.5, tx + 2.5, 9.5, 3, H + 22, H + 24);
    const all = items.concat(units).sort((a, b) => a.key - b.key);
    const o = all.map((it) => it.key.toFixed(2)).join();
    if (o !== order) { order = o; for (const it of all) row.appendChild(it.g); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(target, on) {
    sp.t = target;
    read.textContent = on ? Math.round(target) + " m" : "rest";
    B.wake();
  }
  set(REST, false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -16 || x > ROW + 16 || Math.abs(y) > 40) return set(REST, false);
      set(clamp(x, 14, ROW - 14), true);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { clr = v; last = ""; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "vineyardtractor",
  means: "A straddle tractor astride a vine row: it drives along the row to the point under the pointer, high over the vines.",
  rules: [1, 3, 5, 8],
  range: [26, 32, 40],
  tour: [[143, 189], [232, 234], [257, 247], null],
  mount,
});
