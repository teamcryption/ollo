/**
 * Property management: a house, a block of flats and a corner shop stand
 * round a toolbox in the middle of their shared ground, each joined to it by
 * a path of stepping slabs. The building nearest the pointer is the one being
 * looked after: its path lights up and its slabs rise, one after another
 * from the toolbox out to the door. At rest the toolbox is bright. The
 * slider is how high a slab rises.
 *
 * The pattern: one tween a slab, staggered by its distance from the hub.
 */
const {
  Cam, fillet, fit, open, poly, prism, proj, rings, tween, tset, tval, tdone, unproj, facing, disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 2, HUB = [54, 46];
const DOORS = [[26, 28], [84, 26], [30, 60]], CENTRES = [[17, 15], [84, 14], [22, 72]], HT = [22, 42, 17];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-4, -4, 0], [104, -4, 0], [104, 90, 0], [-4, 90, 0], [74, 4, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.6, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => 0.5), 2)) }, g);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, g);
  const win = (f, p, c, w, z0, z1) => { const q = (u, z) => (f === "y" ? [u, p, z] : [p, u, z]); face([q(c - w, z0), q(c + w, z0), q(c + w, z1), q(c - w, z1)]); line([q(c, z0), q(c, z1)]); };

  box(-4, -4, 104, 90, 0, Z, 4, 1.4);
  // the house: walls, windows, door, a pitched roof with its gable
  box(4, 4, 30, 26, Z, 20, 1, 0.7);
  win("y", 26, 10, 3, 9, 15); win("x", 30, 10, 3, 9, 15); win("x", 30, 19, 3, 9, 15);
  face([[17, 26, Z], [23, 26, Z], [23, 26, 12], [17, 26, 12]], "nf");
  face([[2, 2, 20], [32, 2, 20], [32, 15, 30], [2, 15, 30]], "sil");
  face([[2, 15, 30], [32, 15, 30], [32, 28, 20], [2, 28, 20]], "sil");
  face([[32, 2, 20], [32, 15, 30], [32, 28, 20]], "sil");
  box(8, 8, 12, 12, 24, 33, 0.4, 0.4);
  // the block of flats: tall, a grid of windows, a flat roof with a parapet
  box(72, 4, 96, 24, Z, 42, 1, 0.8);
  for (let z = 8; z < 40; z += 8) { for (const x of [76, 86]) if (!(z === 8 && x === 76)) win("y", 24, x + 2, 2.4, z, z + 5); for (const y of [9, 18]) win("x", 96, y, 2.4, z, z + 5); }
  face([[79, 24, Z], [85, 24, Z], [85, 24, 11], [79, 24, 11]], "nf");
  box(71, 3, 97, 25, 42, 44, 0.8, 0.7);
  // the paths: five slabs each, from the hub to a door
  const paths = DOORS.map((d) => Array.from({ length: 5 }, (_, k) => {
    const t = (k + 1) / 6, x = HUB[0] + (d[0] - HUB[0]) * t, y = HUB[1] + (d[1] - HUB[1]) * t;
    const s = solid(g), [a, i] = rings(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 1.2, 0.6);
    return { s, a, i, h: tween(0.5 + 0.3 * (k % 2)), last: NaN, k };
  }));
  // the shop: a shopfront, an awning and a sign board without words
  box(8, 60, 36, 84, Z, 18, 1, 0.7);
  face([[36, 64, 4], [36, 80, 4], [36, 80, 12], [36, 64, 12]]); line([[36, 72, 4], [36, 72, 12]]);
  face([[36, 62, 13.5], [36, 82, 13.5], [41, 82, 10.5], [41, 62, 10.5]], "sil");
  face([[26, 60, Z], [32, 60, Z], [32, 60, 11], [26, 60, 11]], "nf");
  box(7, 59, 37, 85, 18, 19.6, 0.8, 0.7);
  // the toolbox in the middle: box, lid, handle
  const hub = [box(46, 41, 62, 51, Z, 10, 1.4, 0.8).sil, box(45.5, 40.5, 62.5, 51.5, 10, 12, 1.4, 0.8).sil];
  hub.push(mk("path", { class: "sil nf", d: open([P(50, 46, 12), P(50, 46, 16), P(58, 46, 16), P(58, 46, 12)]) }, g));

  function hit(p) {
    if (!p) return -1;
    let best = -1, bd = 22;
    CENTRES.forEach((c, i) => { const d = Math.min(...[0, 0.5, 1].map((t) => { const [x, y] = unproj(C, p[0], p[1], Z + HT[i] * t); return Math.hypot(x - c[0], y - c[1]); })); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const ph of paths) for (const sl of ph) {
      const h = tval(sl.h, now);
      if (!tdone(sl.h, now)) m = true;
      if (h !== sl.last) { sl.last = h; put(sl.s, prism(P, front, sl.a, sl.i, Z, Z + h)); }
    }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  function choose(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    paths.forEach((ph, i) => ph.forEach((sl) => {
      tset(sl.h, i === a ? lift : 0.5 + 0.3 * (sl.k % 2), now, sl.k * 50);
      sl.s.sil.classList.toggle("hi", i === a);
    }));
    for (const e of hub) e.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : ["house", "flats", "shop"][a];
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; const a = act; act = -2; choose(a); }, destroy: bag.dispose };
}

hairline({
  name: "propertymgmt",
  means: "Property management: a house, flats and a shop round a toolbox; the nearest building's path lights up, slab by slab.",
  rules: [1, 2, 5, 8],
  range: [2, 5, 8],
  tour: [[291, 103], [150, 130], [200, 90], null],
  mount,
});
