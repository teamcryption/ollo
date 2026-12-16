/**
 * Code editor: a thick editor window stands on a desk slab with its file list
 * and rows of raised code, a smaller map panel stands beside it, and a
 * keyboard and mouse lie in front. The row under the pointer is written out
 * to the full width, the rows near it partway and the far ones shrink to
 * stubs; the map panel repeats the lengths. At rest the rows are uneven and
 * one is bright. The slider is the full width of a row.
 *
 * The pattern: a field answering by falloff on a vertical face plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 26, X1 = 150, Y = 14, Z0 = 6, Z1 = 114, N = 6, RX = 62, STEP = 15, TOP = 88, H = 10, OUT = 4, POP = 14, FAV = 2;
const IN = [0, 8, 16, 16, 8, 0], REST = [36, 60, 46, 26, 52, 18], FALL = [1, 0.5, 0.15, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value, over = -1;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, 0, 0], [156, 0, 0], [0, 88, 0], [156, 88, 0], [X0, 4, Z1], [X1, 4, Z1]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const faceY = (y, x0, z0, x1, z1, r) => rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v));
  const faceX = (x, y0, z0, y1, z1, r) => rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v));
  const path = (cls, d) => mk("path", { class: cls, d }, g);

  box(0, 0, 156, 88, 0, Z0, 5, 1.6);
  // the window: a thick rounded slab, its title bar, its file list
  path("sil", poly(hull(faceY(5, X0, Z0, X1, Z1, 5).concat(faceY(Y, X0, Z0, X1, Z1, 5)))));
  path("nf lo", poly(faceY(Y, X0 + 2, Z0 + 2, X1 - 2, Z1 - 2, 4)));
  path("nf lo", seg(P(X0 + 2, Y, 99), P(X1 - 2, Y, 99)) + seg(P(56, Y, Z0 + 2), P(56, Y, 99)));
  for (const x of [33, 40, 47]) path("nf", poly(faceY(Y, x - 2, 103, x + 2, 107, 2)));
  path("nf lo", [[32, 88, 50], [36, 79, 52], [36, 70, 48], [32, 61, 46], [36, 52, 51], [36, 43, 47], [32, 34, 49]].map(([a, z, b]) => seg(P(a, Y, z), P(b, Y, z))).join(""));
  // the map panel, turned to face the other way
  path("sil", poly(hull(faceX(5, 24, Z0, 82, 76, 4).concat(faceX(12, 24, Z0, 82, 76, 4)))));
  path("nf lo", poly(faceX(12, 26, Z0 + 2, 80, 74, 3)));
  const map = path("nf", "");
  const rows = IN.map((ind, i) => ({ i, x: RX + ind, z: TOP - i * STEP, w: spring(REST[i]), out: spring(i === FAV ? 9 : OUT), body: path("sil", ""), face: path("nf lo", "") }));
  // keyboard and mouse
  box(44, 42, 122, 74, Z0, Z0 + 4, 3, 1);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    if (r === 2 && c > 1 && c < 5) continue;
    const x = 48 + c * 10.2, y = 46 + r * 8.6;
    box(x, y, x + 8.4, y + 6.8, Z0 + 4, Z0 + 6, 1.2, 0.9);
  }
  box(68.4, 63.2, 97.2, 70, Z0 + 4, Z0 + 6, 1.2, 0.9);
  box(130, 48, 144, 70, Z0, Z0 + 6, 7, 2);

  let last = "";
  function draw() {
    const key = rows.map((r) => r.w.x.toFixed(2) + "," + r.out.x.toFixed(2)).join();
    if (key === last) return;
    last = key;
    let m = "";
    for (const r of rows) {
      const w = Math.max(r.w.x, H), y1 = Y + r.out.x, a = faceY(Y, r.x, r.z - H / 2, r.x + w, r.z + H / 2, 4.6), b = faceY(y1, r.x, r.z - H / 2, r.x + w, r.z + H / 2, 4.6);
      r.body.setAttribute("d", poly(hull(a.concat(b))));
      r.face.setAttribute("d", poly(faceY(y1, r.x + 1.2, r.z - H / 2 + 1.2, r.x + w - 1.2, r.z + H / 2 - 1.2, 3.4)));
      const y = 74 - (r.x - RX) * 0.45, z = 66 - r.i * 9.6;
      m += open([P(12, y, z), P(12, y - w * 0.5, z)]);
    }
    map.setAttribute("d", m);
  }
  const B = register(stage, (dt) => { let on = false; for (const r of rows) { const a = stepS(r.w, dt), b = stepS(r.out, dt); on = a || b || on; } draw(); return on; });
  bag.add(B.unregister);

  function aim() {
    for (const r of rows) {
      const most = Math.min(full, X1 - 5 - r.x);
      r.w.t = over < 0 ? REST[r.i] : H + 1 + (most - H - 1) * (FALL[Math.abs(r.i - over)] ?? 0);
      r.out.t = over < 0 ? (r.i === FAV ? 9 : OUT) : OUT + (POP - OUT) * (FALL[Math.abs(r.i - over)] ?? 0);
      r.body.classList.toggle("hi", r.i === (over < 0 ? FAV : over));
    }
    read.textContent = over < 0 ? "rest" : "line " + (over + 1);
    B.wake();
  }
  const O = P(0, Y + OUT, 0), ex = P(1, Y + OUT, 0), ez = P(0, Y + OUT, 1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const x = (sx - O[0]) / (ex[0] - O[0]), z = (sy - O[1] - (ex[1] - O[1]) * x) / (ez[1] - O[1]);
      over = x < X0 - 12 || x > X1 + 14 || z > Z1 + 12 || z < -16 ? -1 : clamp(Math.round((TOP - z) / STEP), 0, N - 1);
      aim();
    },
    leave: () => { over = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { full = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "codeeditor",
  means: "A code editor: the line under the pointer is written out to full width and the lines around it follow partway.",
  rules: [1, 3, 4, 8],
  range: [52, 78, 84],
  tour: [[255, 110], [255, 152], [255, 200], null],
  mount,
});
