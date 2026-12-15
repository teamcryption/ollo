/**
 * Shop plan: an open-top shop cut low, four aisles of shelving in two runs, a
 * till counter by the door and the door on its swing. The shelves stand up out
 * of the floor plan: the run under the pointer rises to full height and is
 * bright, the ones round it by distance. At rest they slope up to one far run.
 * The slider is the reach, in world units.
 *
 * The pattern: a continuous field (terrain) over eight shelf runs; the hit is
 * on a fixed plane just over the floor.
 */
const {
  Cam, clamp, fillet, fit, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 136, D = 112, T = 4, HF = 25, HN = 6, DOOR = [22, 46];
const XS = [16, 46, 76, 106], YS = [12, 48], SW = 10, SL = 30, HMAX = 36, HMIN = 4, TIER = 10.5;
const REST = [[0.62, 0.34], [0.86, 0.46], [0.5, 0.26], [0.3, 0.12]], FAV = 2, AREA = [24, 18, 26, 20, 22, 16, 28, 21];
const falloff = (u) => (u <= 0.25 ? 1 : u <= 1 ? 0.75 * (1 - (u - 0.25) / 0.75) ** 1.4 : 0);
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[0, 0, HF], [W, 0, HF], [0, D, HF], [W, D, -5], [W, 0, -5], [0, D, -5], [XS[0], YS[0], HMAX]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const block = (pts, r, z0, z1) => { const s = solid(g); put(s, extrude(P, round(pts, r), z0, z1)); return s; };

  // the floor, the tall far walls with a shop window, the door's swing
  block(rect(0, 0, W, D), 2, -5, 0);
  const wall = block([[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], 0.8, 0, HF);
  const pane = (y0, y1) => poly([P(T, y0, 5), P(T, y1, 5), P(T, y1, 20), P(T, y0, 20)]);
  mk("path", { class: "nf lo", d: pane(84, 94) + pane(96, 106) }, wall.g);
  const R = DOOR[1] - DOOR[0], arc = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; arc.push(P(DOOR[0] + R * Math.cos(a), D - T - R * Math.sin(a), 0)); }
  mk("path", { class: "nf lo", d: open(arc) }, g);

  // the shelf runs, far to near: a body, and on its long face the shelves and goods that come up with it
  const runs = [];
  XS.forEach((x, i) => YS.forEach((y, j) => runs.push({ k: i * 2 + j, x, y, rest: REST[i][j] })));
  runs.sort((p, q) => p.x + p.y - q.x - q.y);
  for (const s of runs) {
    s.ring = round(rect(s.x, s.y, s.x + SW, s.y + SL), 1.2);
    s.el = solid(g);
    s.goods = mk("path", { class: "nf lo" }, s.el.g);
    s.sp = spring(s.rest, { eps: 0.002 });
    s.drawn = NaN;
  }
  function draw(s) {
    const h = HMIN + clamp(s.sp.x, 0, 1) * (HMAX - HMIN), X = s.x + SW;
    if (h === s.drawn) return;
    s.drawn = h;
    put(s.el, extrude(P, s.ring, 0, h));
    let d = "";
    for (let i = 1; i * TIER <= h; i++) {
      // an open bay between the end panels, with bottles or packs standing in it, side by side
      const z = h - i * TIER + 1, at = (a, t) => P(X, s.y + a, z + t);
      d += poly([at(2, 0), at(SL - 2, 0), at(SL - 2, TIER - 2.2), at(2, TIER - 2.2)]);
      if ((i + s.k) % 2) for (let a = 3.6; a < SL - 5; a += 4.8) d += open([at(a, 0), at(a, 3.8), at(a + 1.1, 5), at(a + 1.1, 7), at(a + 2.5, 7), at(a + 2.5, 5), at(a + 3.6, 3.8), at(a + 3.6, 0)]);
      else d += open([at(4, 0), at(4, 5), at(11, 5), at(11, 0)]) + open([at(11, 5), at(11, 7), at(18, 7), at(18, 0)]) + open([at(18, 4), at(26, 4), at(26, 0)]);
    }
    s.goods.setAttribute("d", d);
  }

  // the till: an L of counter, the belt let into it, and a tilted screen on its post
  block([[78, 88], [122, 88], [122, 102], [110, 102], [110, 97], [78, 97]], 1.4, 0, 11);
  mk("path", { class: "nf lo", d: poly(round(rect(82, 90, 102, 95), 1).map((p) => P(p[0], p[1], 11))) }, g);
  block(rect(110, 89, 118, 96), 1, 11, 14);
  mk("path", { class: "sil", d: poly(fillet([P(109, 94, 15), P(119, 94, 15), P(119, 91, 23), P(109, 91, 23)], [2, 2, 2, 2])) }, g);

  // the near walls, cut low, and the door standing open
  block(rect(DOOR[0] - 1, D - T - R, DOOR[0] + 1, D - T), 0.5, 0, HN + 8);
  block(rect(T, D - T, DOOR[0], D), 0.8, 0, HN);
  block([[W - T, T], [W, T], [W, D], [DOOR[1], D], [DOOR[1], D - T], [W - T, D - T]], 0.8, 0, HN);

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of runs) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  function retarget() {
    const far = (s) => Math.hypot(Math.max(0, Math.abs(over[0] - s.x - SW / 2) - SW / 2), Math.max(0, Math.abs(over[1] - s.y - SL / 2) - SL / 2));
    const near = over && runs.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const s of runs) {
      s.sp.t = !over ? s.rest : s === near ? 1 : falloff(far(s) / reach);
      s.el.sil.classList.toggle("hi", over ? s === near : s.k === FAV);
    }
    read.textContent = near ? AREA[near.k] + " m\u00b2" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 8); over = q[0] > -8 && q[0] < W + 12 && q[1] > -8 && q[1] < D + 12 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shopplan",
  means: "An open-top shop plan: shelf runs stand up out of the floor near the pointer, the one under it full height.",
  rules: [1, 3, 5, 6],
  range: [30, 60, 110],
  tour: [[217, 137], [165, 163], [251, 206], null],
  mount,
});
