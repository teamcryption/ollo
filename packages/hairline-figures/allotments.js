/**
 * Allotments: seven vegetable plots on a six-sided piece of ground, paths
 * between them, a little shed and a water butt on most, a scarecrow standing
 * in the middle one. Crops grow under the pointer: the plot it is over stands
 * full height, bright, and the others by how near they are. At rest the plots
 * are at seven different stages. The slider is how far the growing reaches.
 *
 * The pattern: a falloff over a field (terrain); the hit is on the ground's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 52, L = S * 3, G = 5, FAV = 3, TOP = 24;
// column, row, crop, rest growth, shed
const PLOTS = [
  [1, 0, "pole", 0.75, 1], [0, 1, "leek", 0.5, 1], [2, 0, "ball", 0.55, 1], [1, 1, "corn", 0.8, 0],
  [0, 2, "ball", 0.3, 1], [2, 1, "leek", 0.35, 1], [1, 2, "pole", 0.45, 1],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, L, 0], [L, 0, 0], [S, 0, G + 30], [L, L - S * 0.4, 0], [L - S * 0.4, L, 0]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf", to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r, b, to = g) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  const round = (pts, r) => { const h = hull(pts); return poly(fillet(h, h.map(() => r), 3)); };

  // the ground: a square with its far and near corners cut away
  const c = S * 0.86, land = [[c, 0], [L, 0], [L, L - c], [L - c, L], [0, L], [0, c]];
  const at = (z, k = 0) => land.map(([x, y]) => P(lerp(x, L / 2, k), lerp(y, L / 2, k), z));
  line(round([...at(0), ...at(G)], 9), "sil");
  const edge = fillet(at(G, 0.025), land.map(() => 9), 6);
  line(open(edge.slice(7, 35)), "nf lo");

  function shed(x, y, el) {
    const a = 6.5, b = 8, h = 11, rz = 17, o = 1.6, z = G;
    const pts = [];
    for (const v of [-b, b]) pts.push(P(x - a, y + v, z), P(x + a, y + v, z), P(x - a, y + v, z + h), P(x + a, y + v, z + h), P(x, y + v, z + rz));
    line(round(pts, 1), "sil", el);
    const q = [P(x, y - b - o, z + rz + 0.8), P(x, y + b + o, z + rz + 0.8), P(x + a + o, y + b + o, z + h - 0.8), P(x + a + o, y - b - o, z + h - 0.8)];
    line(poly(fillet(q, q.map(() => 1), 3)), "sil", el);
    line(open([P(x - a - o, y + b + o, z + h - 0.8), P(x, y + b + o, z + rz + 0.8), P(x + a + o, y + b + o, z + h - 0.8)]), "nf", el);
    line(poly([P(x - 2.8, y + b, z), P(x + 2.8, y + b, z), P(x + 2.8, y + b, z + 9), P(x - 2.8, y + b, z + 9)]) + poly([P(x + a, y - 4, z + 4), P(x + a, y + 3, z + 4), P(x + a, y + 3, z + 8.5), P(x + a, y - 4, z + 8.5)]), "nf lo", el);
  }

  // one plant at [x, y], grown to t: its outline on screen
  function plant(kind, x, y, t) {
    const [px, b] = P(x, y, G + 1.4), k = C.S, h = (4 + (TOP - 4) * t) * k;
    if (kind === "ball") {
      const r = (2.4 + 4.4 * t) * k, p = [];
      for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; p.push([px + Math.cos(a) * r * 1.08, b - r * 0.75 + Math.sin(a) * r * 0.85]); }
      return poly(p) + open([[px - r * 0.6, b - r * 1.1], [px - r * 0.1, b - r * 0.55], [px + r * 0.1, b - r * 0.1]]) + open([[px + r * 0.65, b - r * 1.05], [px + r * 0.1, b - r * 0.55]]);
    }
    const leaf = (lean, len, w) => {
      const A = [], Z = [];
      for (let i = 0; i <= 7; i++) { const u = i / 7, cx = px + lean * h * u * u, cy = b - len * h * u * (1 - 0.3 * Math.abs(lean) * u), f = Math.sin(Math.PI * (0.14 + 0.86 * u)) * w * k; A.push([cx - f, cy]); Z.unshift([cx + f, cy]); }
      return poly([...A, ...Z]);
    };
    if (kind === "leek") return leaf(-0.5, 0.7, 1.1) + leaf(0.5, 0.7, 1.1) + leaf(0, 0.85, 1.3);
    if (kind === "corn") return leaf(-0.6, 0.62, 1.1) + leaf(0.6, 0.55, 1.1) + leaf(0, 1.1, 2.1);
    // beans up a cone
    const w = (2.6 + 3.4 * t) * k, hh = h * 1.12;
    return poly(fillet([[px - w, b], [px, b + w * 0.35], [px + w, b], [px + w * 0.16, b - hh], [px - w * 0.16, b - hh]], [2, 4, 2, 1, 1], 3)) + [0.3, 0.55, 0.78].map((u) => open([[px - w * (1 - u * 0.86), b - hh * u], [px, b - hh * u + w * 0.3 * (1 - u)], [px + w * (1 - u * 0.86), b - hh * u]])).join("");
  }

  const items = PLOTS.map(([c0, r0, kind, rest, hut], k) => {
    const x = c0 * S, y = r0 * S, el = mk("g", {}, g);
    const [o, i] = rings(x + 4, y + 4, x + S - 4, y + S - 4, 4, 1.6), bed = solid(el);
    put(bed, prism(P, front, o, i, G, G + 1.4));
    const spots = [];
    if (hut) {
      shed(x + 14, y + 16, el);
      box(x + 24, y + 7, x + 31, y + 14, G, G + 8, 3.5, 1, el);
      for (const [a, b] of [[40, 12], [40, 25], [14, 40], [27, 40], [40, 39]]) spots.push([x + a, y + b]);
    } else for (const [a, b] of [[12, 12], [26, 11], [40, 12], [12, 26], [40, 26], [12, 40], [40, 40]]) spots.push([x + a, y + b]);
    const it = { k, kind, rest, bed, cx: x + S / 2, cy: y + S / 2, plants: [], sp: spring(rest), last: NaN };
    let crow = hut;
    for (const s of spots.sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
      if (!crow && s[0] + s[1] > 2 * S + x - S + 60) { crow = 1; scarecrow(x + 27, y + 27, el); }
      it.plants.push({ s, p: line("", "", el) });
    }
    return it;
  });

  // the scarecrow: a post and a crossbar, a coat, a round head and a brimmed hat
  function scarecrow(x, y, el) {
    const [px, b] = P(x, y, G + 1.4), k = C.S, q = (u, v) => [px + u * k, b - v * k];
    line(poly([q(-0.9, 0), q(0.9, 0), q(0.9, 16), q(-0.9, 16)]), "", el);
    line(poly(fillet([[-15, 27.5], [15, 27.5], [15, 23], [6, 22], [7.5, 9], [-7.5, 9], [-6, 22], [-15, 23]].map((p) => q(...p)), [2, 2, 2, 2, 2, 2, 2, 2], 3)), "sil", el);
    line(seg(q(0, 27), q(0, 9.4)) + seg(q(-6.6, 16), q(6.6, 16)), "nf lo", el);
    const head = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; head.push(q(Math.cos(a) * 4.4, 32 + Math.sin(a) * 4.6)); }
    line(poly(head), "", el);
    line(poly(fillet([[-8, 34], [8, 34], [8, 35.6], [4.4, 36], [3.4, 42], [-3.4, 42], [-4.4, 36], [-8, 35.6]].map((p) => q(...p)), [1, 1, 1, 1, 2, 2, 1, 1], 3)), "sil", el);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const it of items) {
      if (stepS(it.sp, dt)) m = true;
      if (Math.abs(it.sp.x - it.last) <= 0.002) continue;
      it.last = it.sp.x;
      it.plants.forEach(({ s, p }, j) => p.setAttribute("d", plant(it.kind, s[0], s[1], clamp(it.sp.x * (1 - (j % 3) * 0.09), 0, 1))));
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    if (over) for (const it of items) { const d = Math.hypot(over[0] - it.cx, over[1] - it.cy); if (d < bd) { bd = d; near = it; } }
    for (const it of items) {
      it.sp.t = !over ? it.rest : it === near ? 1 : clamp(1 - Math.hypot(over[0] - it.cx, over[1] - it.cy) / reach, 0.06, 0.7);
      const on = over ? it === near : it.k === FAV;
      it.bed.sil.classList.toggle("hi", on);
      for (const { p } of it.plants) p.classList.toggle("hi", on);
    }
    read.textContent = near ? Math.round(near.sp.t * (near.kind === "ball" ? 35 : near.kind === "leek" ? 60 : 180)) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], G + 4); over = x < -12 || y < -12 || x > L + 12 || y > L + 12 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "allotments",
  means: "Seven allotment plots with sheds and water butts: the crops under the pointer grow tall, and the rest by how near they are.",
  rules: [1, 3, 5, 6],
  range: [60, 95, 150],
  tour: [[90, 170], [200, 220], [310, 170], null],
  mount,
});
