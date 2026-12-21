/**
 * Vertical forest tower: six storeys with deep balconies staggered left and
 * right up both street faces, every balcony planted with trees, more on the
 * roof. The trees grow to full size from the ground up to the storey under
 * the pointer, spreading out from it; above it they stay saplings. At rest
 * they stand at uneven heights, one storey bright. The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle); the hit is a height on the
 * tower's near corner, which never moves.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, FH = 17, W = 46, OUT = 11, Z0 = 5, FAV = 2, TOP = Z0 + 4 + N * FH, RM = 7.4;
const REST = [0.62, 0.45, 0.7, 0.5, 0.58, 0.42, 0.66, 0.52];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 1.84, C = Cam(45, 0.5, S);
  fit(C, [[-12, -12, 0], [66, -12, 0], [-12, 66, 0], [66, 66, 0], [12, 12, TOP + 20]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-12, -12, 66, 66, 6, 2, 0, Z0);
  box(0, 0, W, W, 2.5, 2, Z0, TOP);
  // a glazed door and windows on the half of each storey with no balcony
  const face = (s, u0, u1, z0, z1) => { const q = (u, z) => (s ? P(W, u, z) : P(u, W, z)); return poly([q(u0, z0), q(u1, z0), q(u1, z1), q(u0, z1)]); };
  let d = "";
  for (let f = 0; f < N; f++) for (const s of [0, 1]) {
    const left = (f + s) % 2 === 0, z = Z0 + 4 + f * FH, a = left ? 31 : 4;
    d += face(s, a, a + 11, z + 4, z + 13);
    d += face(s, left ? 7 : 24, left ? 22 : 39, z + 2, z + 13);
  }
  mk("path", { d, class: "nf lo" }, g);

  const trees = [];
  function tree(par, x, y, z, f, big) {
    const trunk = mk("path", { class: "nf" }, par), crown = mk("path", { class: "sil" }, par), vein = mk("path", { class: "nf lo" }, par);
    const rest = REST[trees.length % REST.length];
    trees.push({ x, y, z, f, big, trunk, crown, vein, rest, ph: trees.length, s: tween(rest), last: NaN });
  }
  for (let f = 0; f < N; f++) for (const s of [0, 1]) {
    const left = (f + s) % 2 === 0, z = Z0 + 4 + f * FH, a = left ? 1 : 18, b = a + 27, q = mk("g", {}, g);
    if (s) box(W, a, W + OUT, b, 2, 1.1, z - 1.5, z + 3, q); else box(a, W, b, W + OUT, 2, 1.1, z - 1.5, z + 3, q);
    for (const u of [a + 7, b - 7]) tree(q, s ? W + OUT / 2 : u, s ? u : W + OUT / 2, z + 3, f, 1);
  }
  for (const [x, y] of [[13, 13], [33, 14], [14, 33], [32, 32]]) tree(g, x, y, TOP, N, 1.25);

  function draw(t, s) {
    s = Math.round(s * 200) / 200;
    if (s === t.last) return;
    t.last = s;
    const r = RM * s * t.big * S, h = (2 + 4 * s) * t.big, [bx, by] = P(t.x, t.y, t.z), cy = P(t.x, t.y, t.z + h)[1] - r * 0.75, pts = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, q = r * (1 + 0.07 * Math.sin(5 * a + t.ph)); pts.push([bx + q * Math.cos(a), cy + q * Math.sin(a)]); }
    t.trunk.setAttribute("d", seg([bx, by], [bx, cy]));
    t.crown.setAttribute("d", poly(pts));
    t.vein.setAttribute("d", seg([bx, cy + r * 0.95], [bx, cy]) + seg([bx, cy + r * 0.5], [bx + r * 0.4, cy + r * 0.1]));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of trees) { draw(t, tval(t.s, now)); if (!tdone(t.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const ys = Array.from({ length: N + 1 }, (_, f) => P(W, W, Z0 + 4 + f * FH + 8)[1]);
  function hit([sx, sy]) {
    if (Math.abs(sx - P(W, W, 0)[0]) > 88 || sy > ys[0] + 46 || sy < ys[N] - 50) return -1;
    let best = 0;
    ys.forEach((y, f) => { if (Math.abs(y - sy) < Math.abs(ys[best] - sy)) best = f; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const t of trees) {
      tset(t.s, a < 0 ? t.rest : t.f <= a ? 1 : 0.36, now, from < 0 ? 0 : Math.abs(t.f - from) * stag);
      t.crown.classList.toggle("hi", t.f === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : trees.filter((t) => t.f <= a).length + " trees";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "greenwalltower",
  means: "A tower planted with trees on staggered balconies: they grow to full size from the ground up to the storey under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[200, 220], [200, 130], [200, 64], null],
  mount,
});
