/**
 * Dish pit: a restaurant dish station, a landing table, a hood washer on its
 * lift post and a drying table in one line, and a rack of plates on the
 * counter. The pointer picks a station along the line: the rack slides there,
 * and at the washer the hood comes down over it. At rest the rack waits on
 * the landing table and the raised hood is bright. The slider is the hood's
 * travel.
 *
 * The pattern: one of three stations along a row; the hit is on the fixed
 * counter plane.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 37, ST = [6, 49, 92], MID = [20, 63, 106], HUP = 18, HH = 24;
const READ = ["load", "wash", "dry"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-2, -12, 0], [128, 36, 0], [128, -12, 0], [-2, 36, 0], [63, -9, 92], [44, 34, TOP + HUP + HH]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };

  function table(x0) {
    const x1 = x0 + 44;
    for (const [lx, ly] of [[x0 + 2, 1], [x1 - 5, 1]]) box(g, lx, ly, lx + 3, ly + 3, 0, TOP - 3, 1, 0.4);
    box(g, x0 + 1, 2, x1 - 1, 28, 9, 11, 1.5, 0.6);
    for (const [lx, ly] of [[x0 + 2, 26], [x1 - 5, 26]]) box(g, lx, ly, lx + 3, ly + 3, 0, TOP - 3, 1, 0.4);
    box(g, x0, 0, x1, 30, TOP - 3, TOP, 2, 1);
  }
  table(0);
  // the lift post behind the washer, then the washer's cabinet
  box(g, 60, -12, 66, -6, 0, 88, 1.5, 0.6);
  box(g, 58.5, -13.5, 67.5, -4.5, 88, 92, 2, 0.8);
  const cab = box(g, 44, -4, 82, 34, 0, TOP, 3, 1.2);
  mk("path", { class: "nf lo", d: poly([P(50, 34, 6), P(76, 34, 6), P(76, 34, 30), P(50, 34, 30)]) }, cab.g);
  table(82);

  // the rack: a low basket with plates standing in it
  const rack = mk("g", {}, g), rs = solid(rack), plates = [];
  const grid = mk("path", { class: "nf lo" }, rack);
  for (let i = 0; i < 4; i++) plates.push(mk("path", {}, rack));
  // the hood: a box riding the post, with its handle across the front
  const hood = solid(g), handle = mk("path", { class: "nf sil" }, g);
  const rx = tween(ST[0]), hz = tween(TOP + HUP);
  let last = "";

  function draw(x, z) {
    const key = x.toFixed(2) + z.toFixed(2);
    if (key === last) return;
    last = key;
    put(rs, prism(P, front, ...rings(x, 2, x + 28, 28, 2, 0.8), TOP, TOP + 7));
    let d = "";
    for (let k = 1; k < 4; k++) d += seg(P(x + k * 7, 3, TOP + 7), P(x + k * 7, 27, TOP + 7));
    grid.setAttribute("d", d);
    plates.forEach((p, i) => {
      const px = x + 6 + i * 5.5, pts = [];
      for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2; pts.push(P(px, 15 + 9 * Math.cos(a), TOP + 13 + 8 * Math.sin(a))); }
      p.setAttribute("d", poly(pts));
    });
    put(hood, prism(P, front, ...rings(44, -4, 82, 34, 3, 1.2), z, z + HH));
    handle.setAttribute("d", seg(P(52, 36, z + 8), P(74, 36, z + 8)));
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(rx, now), tval(hz, now));
    return !tdone(rx, now) || !tdone(hz, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -4 || x > 130 || y < -10 || y > 38) return -1;
    let best = 0;
    MID.forEach((m, k) => { if (Math.abs(m - x) < Math.abs(MID[best] - x)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const st = a < 0 ? 0 : a;
    tset(rx, ST[st], now, 0);
    tset(hz, a === 1 ? TOP + 0.5 : TOP + clamp(HUP * (0.4 + 0.6 * travel), 8, HUP), now, a === 1 ? 260 : 0);
    hood.sil.classList.toggle("hi", a < 0 || a === 1);
    rs.sil.classList.toggle("hi", a === 0 || a === 2);
    read.textContent = a < 0 ? "rest" : READ[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { travel = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "dishpit",
  means: "A restaurant dish station: the rack slides to the station under the pointer, and at the washer the hood comes down over it.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[137, 132], [196, 162], [255, 192], null],
  mount,
});
