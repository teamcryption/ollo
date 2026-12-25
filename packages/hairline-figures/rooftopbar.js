/**
 * Rooftop bar: the top of a building with a deck on it: a bar counter with its
 * bottle shelves and four stools, three lounge sofas with low tables, string
 * lights between tall poles and a glass balustrade. Each sofa has a parasol.
 * The pointer picks a parasol: it is cranked up and opens wide, the others open less the farther
 * they are, staggered from it. At rest one parasol is open, bright, and the
 * others are furled. The slider is the stagger.
 *
 * The pattern: picked by the nearest pole on screen, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 116, D = 96, B = -30, Z = 3, HUB = 56, RIB = 31, FAV = 2, OPEN = 74;
const SOFAS = [[6, 60], [62, 60], [76, 12]], REST = [8, 11, 66];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-3, -3, B], [W + 3, -3, B], [-3, D + 3, B], [W + 3, D + 3, B], [2, 2, 54], [110, 15, 60], [40, 63, 59]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const two = (a, i, z0, z1) => { const s = solid(to); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => two(...rings(x0, y0, x1, y1, r, b), z0, z1);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b = 0.9, n = 28) => two(disc(x, y, r, n), disc(x, y, Math.max(r - b, 0.2), n), z0, z1);
  const face = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);

  // the top storey, its windows, and the deck slab over it
  box(0, 0, W, D, B, 0, 1.5, 1);
  for (let x = 8; x < W - 12; x += 18) { face([[x, D, -23], [x + 11, D, -23], [x + 11, D, -7], [x, D, -7]]); line([[x + 5.5, D, -23], [x + 5.5, D, -7]]); }
  for (let y = 7; y < D - 12; y += 18) { face([[W, y, -23], [W, y + 11, -23], [W, y + 11, -7], [W, y, -7]]); line([[W, y + 5.5, -23], [W, y + 5.5, -7]]); }
  box(-3, -3, W + 3, D + 3, 0, Z, 2.5, 1.4);

  // string lights along the two far edges, between three poles
  const wire = (a, b) => {
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 52 - 22 * ((t * 2) % 1) * (1 - ((t * 2) % 1))];
    line(Array.from({ length: 41 }, (_, i) => at(i / 40)), "nf");
    for (let i = 1; i < 12; i++) if (i !== 6) { const p = at(i / 12); place(flatDot(to, C, 1.2, "dot m"), P(p[0], p[1], p[2] - 1.6)); }
  };
  for (const [x, y] of [[2, 92], [2, 47], [2, 2], [58, 2], [114, 2]]) cyl(x, y, 1, Z, 53, 0.4, 12);
  wire([2, 2], [2, 92]);
  wire([2, 2], [114, 2]);

  // the bar: bottle shelves behind, the counter, four stools
  box(8, 5, 64, 11, Z, 33, 0.8);
  for (const z of [20, 28]) {
    line([[10, 11, z], [62, 11, z]], "nf");
    for (let x = 13; x < 62; x += 5.4) face([[x, 11, z], [x + 2, 11, z], [x + 2, 11, z + 3], [x + 1.4, 11, z + 5], [x + 0.6, 11, z + 5], [x, 11, z + 3]], "", 0.3);
  }
  box(8, 22, 64, 30, Z, 17, 1);
  for (let x = 17; x < 62; x += 9.4) line([[x, 30, Z + 1], [x, 30, 16]]);
  box(6, 20, 66, 33, 17, 19.4, 1.4, 0.9);

  const stool = (x, y) => { cyl(x, y, 3.2, Z, Z + 1, 0.8, 18); cyl(x, y, 0.8, Z + 1, 13, 0.3, 10); cyl(x, y, 4, 13, 15.4, 1, 22); };
  const sofa = (x, y) => {
    box(x, y, x + 28, y + 4, Z, Z + 13, 1.6, 0.9);
    box(x + 1, y + 4, x + 27, y + 14, Z, Z + 6, 1.4, 0.9);
    line([[x + 14, y + 4.5, Z + 6], [x + 14, y + 14, Z + 6], [x + 14, y + 14, Z + 1]]);
    box(x - 2, y, x + 2, y + 14, Z, Z + 9, 1.4, 0.8);
    box(x + 26, y, x + 30, y + 14, Z, Z + 9, 1.4, 0.8);
    cyl(x + 14, y + 23, 5.5, Z, Z + 5, 1);
  };
  const parasols = [];
  const parasol = (k) => {
    const x = SOFAS[k][0] + 34, y = SOFAS[k][1] + 3;
    cyl(x, y, 4, Z, Z + 2, 1, 22);
    cyl(x, y, 0.9, Z + 2, HUB - 16, 0.3, 10);
    parasols.push({ k, x, y, sil: mk("path", { class: "sil" }, to), ribs: mk("path", { class: "nf lo" }, to), a: tween(REST[k]), c: P(x, y, 30), last: NaN });
  };
  for (const x of [15, 29, 43, 57]) stool(x, 41);
  sofa(...SOFAS[2]);
  // canopies are painted last of all: they stand above everything near them
  sofa(...SOFAS[0]);
  sofa(...SOFAS[1]);
  parasol(2); parasol(0); parasol(1);

  // the glass balustrade on the two near edges
  for (const [a, b] of [[[0, D], [W, D]], [[W, D], [W, 0]]]) {
    line([[...a, 13], [...b, 13]], "nf");
    for (let i = 0; i <= 6; i++) { const x = a[0] + (b[0] - a[0]) * i / 6, y = a[1] + (b[1] - a[1]) * i / 6; line([[x, y, Z], [x, y, 13]]); }
  }

  function draw(p, a) {
    if (a === p.last) return;
    p.last = a;
    const r = RIB * Math.sin(rad(a)), hub = HUB - 14 * (1 - a / OPEN), z = hub - RIB * Math.cos(rad(a)), top = P(p.x, p.y, hub), N = 8;
    const rim = Array.from({ length: N }, (_, i) => P(p.x + r * Math.cos((i + 0.5) * Math.PI / 4), p.y + r * Math.sin((i + 0.5) * Math.PI / 4), z));
    const h = hull(rim.concat([top]));
    p.sil.setAttribute("d", poly(fillet(h, h.map(() => 1.2), 3)) + seg(top, P(p.x, p.y, hub + 3)));
    p.ribs.setAttribute("d", [7, 0, 1, 2].map((i) => seg(top, rim[i])).join(""));
  }
  const Bt = register(stage, (_dt, now) => {
    let m = false;
    for (const p of parasols) { draw(p, tval(p.a, now)); if (!tdone(p.a, now)) m = true; }
    return m;
  });
  bag.add(Bt.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? Math.max(act, 0) : a;
    act = a;
    for (const p of parasols) {
      const d = Math.abs(p.k - from);
      tset(p.a, a < 0 ? REST[p.k] : [OPEN, 66, 36][d], now, d * stag);
      p.sil.classList.toggle("hi", p.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : OPEN + "°";
    Bt.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: ([sx]) => pick(parasols.reduce((b, p) => (Math.abs(p.c[0] - sx) < Math.abs(b.c[0] - sx) ? p : b)).k),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rooftopbar",
  means: "A rooftop bar with stools, sofas and string lights: the parasol under the pointer opens wide and the others follow.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 120],
  tour: [[158, 129], [212, 170], [309, 128], null],
  mount,
});
