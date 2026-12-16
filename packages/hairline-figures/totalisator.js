/**
 * Totalisator board: a race-course odds board, a framed slab under a canopy,
 * faced with a grid of split flaps. The pointer is a new price coming in: the
 * flap under it rolls right over, its neighbours roll part-way, less with
 * distance, each a beat later. At rest two flaps hang mid-roll and one of
 * them is bright. The slider is the stagger between flaps.
 *
 * The pattern: a discrete spread (a tween per flap, staggered by distance);
 * the hit is on the board's face at rest, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, poly, prism, proj, rings, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 4, ROWS = 3, FW = 22, FH = 11, GX = 4, GZ = 5, T = 6, M = 6;
const BW = COLS * FW + (COLS - 1) * GX, BH = ROWS * 2 * FH + (ROWS - 1) * GZ;
const X0 = -BW / 2, Z0 = M, TOP = Z0 + BH + M, FAV = 6;
const REST = [0, 0, 0, 0, 0, 0, 40, 0, 72, 0, 0, 0];
const onPlaneY = (P, sx, sy, y0) => {
  const o = P(0, y0, 0), ex = P(1, y0, 0), ez = P(0, y0, 1);
  const a = [ex[0] - o[0], ex[1] - o[1]], b = [ez[0] - o[0], ez[1] - o[1]], d = [sx - o[0], sy - o[1]];
  const det = a[0] * b[1] - a[1] * b[0];
  return [(d[0] * b[1] - d[1] * b[0]) / det, (a[0] * d[1] - a[1] * d[0]) / det];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = 45 * value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[X0 - M, 0, 0], [-X0 + M, T, 0], [X0 - M, 14, TOP + 4], [-X0 + M, 14, TOP + 4], [X0 - M, T, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(X0 - M, 0, -X0 + M, T, 2.5, 1);
  put(solid(g), prism(P, front, br, bi, 0, TOP));
  const y = T + 0.3, sharp = (pts) => poly(fillet(pts, [1.2, 1.2, 1.2, 1.2]));

  const flaps = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, x0 = X0 + c * (FW + GX), x1 = x0 + FW, zh = Z0 + r * (2 * FH + GZ) + FH;
      mk("path", { class: "lo", d: sharp([P(x0, y, zh - FH), P(x1, y, zh - FH), P(x1, y, zh - 0.6), P(x0, y, zh - 0.6)]) }, g);
      flaps.push({ i, r, c, x0, x1, zh, tw: tween(REST[i]), el: mk("path", { class: "sil" }, g), drawn: NaN });
    }
  }
  const [cr, ci] = rings(X0 - M - 3, -3, -X0 + M + 3, 14, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, TOP, TOP + 4));

  function draw(f, now) {
    const a = tval(f.tw, now);
    if (Math.abs(a - f.drawn) < 0.05) return;
    f.drawn = a;
    const s = Math.sin(a * Math.PI / 180) * FH, h = Math.cos(a * Math.PI / 180) * FH;
    f.el.setAttribute("d", sharp([P(f.x0, y, f.zh), P(f.x1, y, f.zh), P(f.x1, y + s, f.zh + h), P(f.x0, y + s, f.zh + h)]));
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const f of flaps) { draw(f, now); if (!tdone(f.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const now = performance.now();
    let n = 0;
    for (const f of flaps) {
      if (!over) { tset(f.tw, REST[f.i], now, 0); continue; }
      const dd = Math.hypot(f.r - over[0], f.c - over[1]);
      const to = dd < 2.3 ? 165 * lerp(1, 0.25, dd / 2.3) : REST[f.i];
      if (to > 90) n++;
      tset(f.tw, to, now, dd * step);
    }
    for (const f of flaps) f.el.classList.toggle("hi", over ? f.r === over[0] && f.c === over[1] : f.i === FAV);
    read.textContent = over ? n + " flaps" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, z] = onPlaneY(P, q[0], q[1], T);
      if (x < X0 - 16 || x > -X0 + 16 || z < -10 || z > TOP + 16) over = null;
      else over = [clamp(Math.floor((z - Z0 + GZ / 2) / (2 * FH + GZ)), 0, ROWS - 1), clamp(Math.floor((x - X0 + GX / 2) / (FW + GX)), 0, COLS - 1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { step = 45 * v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "totalisator",
  means: "A totalisator odds board: the flap under the pointer rolls over, and its neighbours roll part-way, one beat later.",
  rules: [1, 2, 3, 8],
  range: [0.6, 1, 1.4],
  tour: [[165, 175], [187, 149], [240, 200], null],
  mount,
});
