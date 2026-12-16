/**
 * Bug fixing: an open laptop with a large beetle sitting on its keyboard and
 * two small ones nearby, under a big magnifying glass. The glass follows the
 * pointer over the laptop and truly enlarges what lies behind it. At rest it
 * hangs over the beetle, its rim bright. The slider is how much
 * the glass enlarges.
 *
 * The pattern: a continuous aim (a spring on each coordinate); the glass
 * faces the reader, so its place is the pointer's own. The enlarged lines are
 * cut to the glass.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 150, D = 96, T = 7, SH = 92, LEAN = 0.22, R = 57, RIM = 6;
const BUGS = [[60, 46, 0.35, 0.84], [128, 76, -1.1, 0.4], [20, 82, 0.3, 0.4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let power = value, over = null, last = "";
  const C = Cam(45, 0.5, 1.52);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [0, -SH * LEAN, SH + T], [W, -SH * LEAN, SH + T]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  // every line of the laptop is kept as points too, for the glass to enlarge
  const scene = [], note = (pts, closed) => { scene.push(closed ? [...pts, pts[0]] : pts); return closed ? poly(pts) : open(pts); };
  // the screen, leaning back on its hinge
  const face = (x0, z0, x1, z1, r, o = 0) => rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, 4 - q.v * LEAN - o, T + q.v));
  path("sil", note(hull(face(0, 0, W, SH, 6).concat(face(0, 0, W, SH, 6, 5))), true));
  path("nf", note(face(6, 8, W - 6, SH - 6, 3), true));
  const on = (x, z) => P(x, 4 - z * LEAN, T + z);
  path("nf lo", [[18, 72, 40], [46, 72, 84], [26, 60, 70], [76, 60, 108], [26, 48, 52], [34, 36, 88], [94, 36, 124], [34, 24, 64]].map(([a, z, b]) => note([on(a, z), on(b, z)])).join(""));
  // the deck with its keys and pad
  const [o, i] = rings(0, 0, W, D, 6, 1.6);
  put(solid(g), prism(P, front, o, i, 0, T));
  note(hull(ringAt(P, o, 0).concat(ringAt(P, o, T))), true);
  let keys = "";
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) keys += note(ringAt(P, rrect(12 + c * 12.8, 13 + r * 11, 22.6 + c * 12.8, 22 + r * 11, 1.6, 3), T), true);
  path("nf lo", keys);
  path("nf lo", note(ringAt(P, rrect(50, 62, 100, 90, 3, 4), T), true));

  // a beetle as screen outlines, back to front: [points, closed, filled]
  function beetle([bx, by, a, k]) {
    const c = Math.cos(a), s = Math.sin(a), q = (u, v, z) => P(bx + k * (u * c - v * s), by + k * (u * s + v * c), T + k * z);
    const dome = (u0, a1, b1, h, z0) => hull(Array.from({ length: 7 }, (_, n) => Array.from({ length: 28 }, (_, m) => {
      const e = n * Math.PI / 12, f = m * Math.PI / 14;
      return q(u0 + a1 * Math.cos(e) * Math.cos(f), b1 * Math.cos(e) * Math.sin(f), z0 + h * Math.sin(e));
    })).flat());
    const out = [], leg = (u, v, du, sd) => out.push([[q(u, sd * v, 5), q(u + du * 0.5, sd * (v + 11), 12), q(u + du, sd * (v + 21), 0), q(u + du * 1.35, sd * (v + 26), 0)], false, true]);
    for (const sd of [-1, 1]) { leg(-13, 13, -14, sd); leg(1, 16, 0, sd); leg(14, 12, 13, sd); }
    const back = [], seam = [];
    for (let n = 0; n <= 20; n++) { const e = n * Math.PI / 20; seam.push(q(-5 + 27 * Math.cos(e), 0, 3 + 11 * Math.sin(e))); }
    out.push([dome(32, 7, 8, 6, 3), true, true], [dome(22, 10, 14, 9, 3), true, true], [dome(-5, 27, 19, 11, 3), true, true], [seam, false, false]);
    if (k > 0.5) for (const [u, v] of [[8, 8], [-6, 11], [-17, 7], [8, -7], [-6, -10], [-17, -7]]) {
      const nx = u / 729, ny = v / 361, nz = Math.sqrt(1 - u * nx - v * ny) / 11;
      if ((nx * c - ny * s + nx * s + ny * c) * 0.61 + nz * 0.5 < 0.35 * Math.hypot(nx, ny, nz)) continue;
      const z = 3 + 11 * Math.sqrt(1 - (u / 27) ** 2 - (v / 19) ** 2);
      back.push([circ(2.6, 12).map((p) => q(-5 + u + p.u, v + p.v, z)), true, false]);
    }
    for (const sd of [-1, 1]) back.push([[q(36, sd * 4, 7), q(44, sd * 8, 14), q(52, sd * 15, 12)], false, false]);
    return out.concat(back);
  }
  const art = BUGS.map(beetle);
  for (const bug of art) for (const [pts, closed, fill] of bug) path((closed && fill ? "sil" : "nf"), closed ? poly(pts) : open(pts));

  // the same outlines, finely stepped, each point hidden by a later filled one dropped
  const inside = (p, poly2) => { let v = false; for (let a = 0, b = poly2.length - 1; a < poly2.length; b = a++) { const A = poly2[a], Z = poly2[b]; if ((A[1] > p[1]) !== (Z[1] > p[1]) && p[0] < (Z[0] - A[0]) * (p[1] - A[1]) / (Z[1] - A[1]) + A[0]) v = !v; } return v; };
  const step = (src, covers) => {
    const run = [];
    for (let a = 0; a + 1 < src.length; a++) { const [A, Z] = [src[a], src[a + 1]], m = Math.max(1, Math.ceil(Math.hypot(Z[0] - A[0], Z[1] - A[1]) / 0.9)); for (let j = 0; j < m; j++) run.push([A[0] + (Z[0] - A[0]) * j / m, A[1] + (Z[1] - A[1]) * j / m]); }
    run.push(src[src.length - 1]);
    return run.map((p) => (covers.some((c) => inside(p, c)) ? null : p));
  };
  const solids = (bug) => bug.filter((b) => b[1] && b[2]).map((b) => b[0]);
  const fine = art.flatMap((bug) => bug.map(([pts, closed], n) => step(closed ? [...pts, pts[0]] : pts, solids(bug.slice(n + 1)))));
  const all = art.flatMap(solids), ground = scene.map((l, n) => step(l, n < 10 ? [...all, scene[10]] : all));

  // the glass: handle, rim, pane and what it enlarges
  const neck = path("sil", ""), grip = path("sil", ""), rim = path("sil hi", ""), pane = path("nf lo", ""), far = path("nf lo", ""), seen = path("nf", "");
  const HOME = P(BUGS[0][0] + 6, BUGS[0][1] + 2, T + 4);
  const tx = spring(HOME[0]), ty = spring(HOME[1]);
  const disc = (x, y, r) => circ(r, 60).map((q) => [x + q.u, y + q.v]);
  function cutTo(lines, x, y) {
    let d = "";
    for (const line of lines) {
      let part = [];
      const flush = () => { if (part.length > 1) d += open(part); part = []; };
      for (const p of line) {
        const u = p && (p[0] - x) * power, v = p && (p[1] - y) * power;
        if (p && Math.hypot(u, v) < R - RIM) part.push([x + u, y + v]); else flush();
      }
      flush();
    }
    return d;
  }
  function draw() {
    const x = tx.x, y = ty.x, key = x.toFixed(2) + "," + y.toFixed(2) + "," + power;
    if (key === last) return;
    last = key;
    const on2 = (u, r) => disc(x + u * 0.76, y + u * 0.65, r);
    neck.setAttribute("d", poly(hull(on2(R - 2, 3.4).concat(on2(R + 12, 3.4)))));
    grip.setAttribute("d", poly(hull(on2(R + 12, 6).concat(on2(R + 56, 7)))));
    rim.setAttribute("d", poly(hull(disc(x, y, R).concat(disc(x - 3, y + 2, R)))));
    pane.setAttribute("d", poly(disc(x, y, R - RIM)));
    far.setAttribute("d", cutTo(ground, x, y));
    seen.setAttribute("d", cutTo(fine, x, y));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim() {
    [tx.t, ty.t] = over ?? HOME;
    const n = BUGS.filter(([x, y]) => { const p = P(x, y, T + 6); return Math.hypot(p[0] - tx.t, p[1] - ty.t) < R * 0.8; }).length;
    read.textContent = over ? n + (n === 1 ? " bug" : " bugs") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = [clamp(p[0], 64, 296), clamp(p[1], 64, 232)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { power = v; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "bugfixing",
  means: "Bug hunting: a magnifying glass follows the pointer over a laptop and enlarges the beetle on its keys.",
  rules: [1, 3, 6, 8],
  range: [1.1, 1.3, 1.7],
  tour: [[255, 130], [96, 184], [214, 222], null],
  mount,
});
