/**
 * Town square: two rows of narrow gabled houses, no two alike, meeting at a
 * corner round a paved square with a fountain in its middle. The nearer the
 * pointer comes to the fountain the higher its jets rise, those on its side
 * first. At rest the jets play low and uneven, one of them bright. The slider
 * is how high the water may go.
 *
 * The pattern: a ring of parts, staggered outward from the pointer's side.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 138, DEEP = 18, F = 82, N = 16, R = 31;
const disc = (r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + F, v: q.v + F }));
// each house: width, eaves, ridge, kind of gable
const ROW_A = [[21, 46, 62, "point"], [24, 36, 56, "step"], [20, 50, 60, "hip"], [25, 38, 58, "bell"], [22, 44, 62, "step"]];
const ROW_B = [[24, 40, 60, "step"], [20, 50, 66, "point"], [25, 36, 56, "bell"], [21, 46, 56, "hip"], [22, 38, 56, "point"]];
const REST = [9, 7, 10, 14, 11, 8, 6, 9, 13, 10, 7, 9, 12, 8, 6, 10], FAV = 3;

// the outline of a gable between a0 and a1, from one eave over the top to the other
function gable(a0, a1, e, r, kind) {
  const m = (a0 + a1) / 2, w = (a1 - a0) / 2, h = r - e;
  const half = {
    point: [[w, 0], [0, h]],
    hip: [[w, 0], [w * 0.62, h], [0, h]],
    step: [[w, 0], [w, h * 0.3], [w * 0.7, h * 0.3], [w * 0.7, h * 0.62], [w * 0.4, h * 0.62], [w * 0.4, h], [0, h]],
    bell: [[w, 0], [w * 0.96, h * 0.16], [w * 0.8, h * 0.32], [w * 0.58, h * 0.42], [w * 0.5, h * 0.6], [w * 0.46, h * 0.78], [w * 0.32, h * 0.93], [0, h]],
  }[kind];
  return [...half.map(([x, z]) => [m - x, e + z]), ...half.slice(0, -1).reverse().map(([x, z]) => [m + x, e + z])];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[-2, W, -4], [W, -2, -4], [W, W, -4], [9.5, 9.5, 82]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (p, r, z0, z1, b = 1) => { const s = solid(p); put(s, prism(P, front, disc(r), disc(r - b), z0, z1)); return s; };

  box(g, -2, -2, W, W, -4, 0, 4, 1.5);
  // paving: two rings round the fountain
  for (const r of [41, 52]) line(g, poly(ringAt(P, disc(r, 48), 0)));

  // a house: its body under the roof, the gable standing before it, windows and a door
  function house(q, a0, [w, e, r, kind], door) {
    const a1 = a0 + w, flat = kind === "step" || kind === "bell", d = flat ? DEEP - 2.4 : DEEP;
    const prof = flat ? [[a0, e], [(a0 + a1) / 2, r - 4], [a1, e]] : gable(a0, a1, e, r, kind);
    const ring = (pts, y) => [[a0, 0], ...pts, [a1, 0]].map(([a, z]) => q(a, y, z));
    line(g, poly(hull(ring(prof, 0).concat(ring(prof, d)))), "sil");
    line(g, seg(q(a1, 1, e), q(a1, d, e)));
    const face = gable(a0, a1, e, r, kind);
    if (flat) { line(g, poly(ring(face, d)), "sil"); line(g, poly(ring(face, DEEP)), "sil"); } else line(g, open(face.map(([a, z]) => q(a, d, z))));
    const win = (a, z, u, v) => poly(rrect(a - u, z, a + u, z + v, 0.6, 2).map((s) => q(s.u, DEEP, s.v)));
    const m = (a0 + a1) / 2, o = w * 0.25, rows = e > 42 ? [17, 31] : [19];
    line(g, rows.map((z) => win(m - o, z, 2.5, 8) + win(m + o, z, 2.5, 8)).join("") + win(m, e + (r - e) * 0.12, 2.2, 6) + win(m + o * door, 0, 2.8, 11) + win(m - o * door, 4, 2.5, 7), "");
  }
  let a = DEEP;
  for (const [k, h] of ROW_A.entries()) { house((u, d, z) => P(u, d, z), a, h, k % 2 ? 1 : -1); a += h[0]; }
  a = DEEP;
  // the corner house closes the ring
  box(g, 0, 0, DEEP + 1, DEEP + 1, 0, 56, 1.4);
  line(g, poly(hull([...rings(-1, -1, DEEP + 2, DEEP + 2, 1.4, 0.6)[0].map((q) => P(q.u, q.v, 56)), P(9.5, 9.5, 82)])), "sil");
  line(g, open([P(DEEP + 1.4, DEEP + 1.4, 57), P(9.5, 9.5, 81)]));
  for (const [k, h] of ROW_B.entries()) { house((u, d, z) => P(d, u, z), a, h, k % 2 ? -1 : 1); a += h[0]; }

  // the fountain: steps, basin, water
  cyl(g, R + 6, 0, 2.4, 1.4);
  cyl(g, R, 2.4, 10, 2.2);
  line(g, poly(ringAt(P, disc(R - 5), 10)));
  const back = mk("g", {}, g);
  cyl(g, 3.6, 10, 22, 0.8);
  const s = solid(g);
  put(s, { sil: poly(hull(ringAt(P, disc(4), 20).concat(ringAt(P, disc(10), 26)))), crease: poly(ringAt(P, disc(8.4), 26)) });
  const fore = mk("g", {}, g);
  const jets = REST.map((h, k) => {
    const t = ((k + 0.25) / N) * 2 * Math.PI, c = Math.cos(t), v = Math.sin(t), far = c + v < 0;
    return { c, v, h: tween(h), last: NaN, el: line(far ? back : fore, "", "nf sil") };
  });
  // two lamps on the open corners of the square
  for (const [x, y] of [[126, 60], [60, 126]]) {
    box(g, x - 2.6, y - 2.6, x + 2.6, y + 2.6, 0, 2, 2.6, 0.6);
    box(g, x - 0.8, y - 0.8, x + 0.8, y + 0.8, 2, 26, 0.8, 0.3);
    box(g, x - 2.6, y - 2.6, x + 2.6, y + 2.6, 26, 33, 1.6, 0.7);
  }

  function draw(j, h) {
    if (h === j.last) return;
    j.last = h;
    j.el.setAttribute("d", open([...Array(25)].map((_, i) => {
      const t = i / 24, r = 2 + 23 * t;
      return P(F + r * j.c, F + r * j.v, 26 * (1 - t) + 10 * t + 4 * h * t * (1 - t));
    })));
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const j of jets) { draw(j, tval(j.h, now)); if (!tdone(j.h, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let level = -1;
  function aim(p) {
    const now = performance.now();
    if (!p) {
      level = -1;
      jets.forEach((j, k) => { tset(j.h, REST[k], now, 0); j.el.classList.toggle("hi", k === FAV); });
      read.textContent = "rest";
      return B.wake();
    }
    const [x, y] = unproj(C, p[0], p[1], 10), dx = x - F, dy = y - F, near = Math.hypot(dx, dy);
    // seven steps of height, so a choice is a choice and not a chase
    const f = Math.round(clamp(1.15 - near / 110, 0.3, 1) * 7) / 7;
    const act = jets.reduce((b, j, k) => (j.c * dx + j.v * dy > jets[b].c * dx + jets[b].v * dy ? k : b), 0);
    if (level !== f * 100 + act) {
      level = f * 100 + act;
      jets.forEach((j, k) => {
        const i = Math.min((k - act + N) % N, (act - k + N) % N);
        tset(j.h, reach * f * (1 - i * 0.045), now, i * 40);
        j.el.classList.toggle("hi", k === act);
      });
    }
    read.textContent = (reach * f / 10).toFixed(1) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; level = -1; }, destroy: bag.dispose };
}

hairline({
  name: "townsquare",
  means: "An old town square: the closer the pointer comes to the fountain, the higher its jets rise, its own side first.",
  rules: [1, 2, 5, 8],
  range: [26, 62, 66],
  tour: [[200, 200], [290, 190], [130, 220], null],
  mount,
});
