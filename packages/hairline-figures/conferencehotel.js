/**
 * Conference room: two walls of a meeting room, a window on the side wall, a
 * U of tables opening toward the end wall with chairs round its outside and a
 * projector on the far end, and a roller screen in a casing high on the end
 * wall. The screen follows the pointer's height on that wall: point low and
 * it unrolls far, point high and it rolls up. At rest it hangs half down,
 * bright. The slider is how far it can unroll.
 *
 * The pattern: one continuous aim, a spring on a length; the hit is the wall
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, front, g, W3, line, rod, box, fy, fx };
}

const W = 128, D = 124, H = 76, SX0 = 30, SX1 = 98, TOP = 66, REST = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { P, g, line, rod, box, fy, fx } = kit(svg, 1.55, W, D, H);

  // the side window with its mullions
  line(g, fx(0, 30, 24, 94, 60, 1.2), "");
  for (const y of [51.3, 72.6]) rod(g, [[0, y, 24], [0, y, 60]], "nf lo");

  // the screen: hung length drawn each frame, then its casing over it
  const scr = mk("g", {}, g);
  const sheet = line(scr, "", "sil hi"), bar = solid(scr);
  box(g, SX0 - 3, 0, SX1 + 3, 5, TOP, TOP + 5, 2, 1);

  // a chair: seat and back, the back on the side away from the table
  const chair = (x, y, dx, dy) => {
    const bx = x + dx * 4, by = y + dy * 4;
    if (dx < 0 || dy < 0) box(g, bx - (dy ? 4 : 1), by - (dx ? 4 : 1), bx + (dy ? 4 : 1), by + (dx ? 4 : 1), 0, 19, 1, 0.5);
    box(g, x - 4, y - 4, x + 4, y + 4, 9, 12, 1.5, 0.7);
    if (dx > 0 || dy > 0) box(g, bx - (dy ? 4 : 1), by - (dx ? 4 : 1), bx + (dy ? 4 : 1), by + (dx ? 4 : 1), 0, 19, 1, 0.5);
  };
  const table = (x0, y0, x1, y1) => {
    for (const [x, y] of [[x0 + 2, y0 + 2], [x1 - 2, y0 + 2], [x0 + 2, y1 - 2], [x1 - 2, y1 - 2]]) box(g, x - 1, y - 1, x + 1, y + 1, 0, 21, 0.6, 0.3);
    box(g, x0, y0, x1, y1, 21, 24, 1.6, 0.8);
  };
  // far to near: left chairs and leg, right leg and chairs, base and its chairs
  for (const y of [46, 64, 82]) chair(20, y, -1, 0);
  table(28, 38, 42, 96);
  table(86, 38, 100, 96);
  for (const y of [46, 64, 82]) chair(108, y, 1, 0);
  table(28, 96, 100, 110);
  box(g, 58, 99, 70, 107, 24, 29, 1.5, 0.8);
  rod(g, [[64, 99, 26.5], [64, 97, 26.5]], "");
  for (const x of [40, 56, 72, 88]) chair(x, 118, 0, 1);

  const drop = spring(REST);
  let last = NaN;
  function draw(d) {
    if (d === last) return;
    last = d;
    sheet.setAttribute("d", fy(1.5, SX0, TOP - d, SX1, TOP, 0.4));
    const [a, i] = rings(SX0 - 1, 0.8, SX1 + 1, 3.2, 1, 0.5);
    put(bar, prism(P, (q) => q.nv > 0 || q.nu > 0, a, i, TOP - d - 2.5, TOP - d));
  }
  const B = register(stage, (dt) => { const m = stepS(drop, dt); draw(drop.x); return m; });
  bag.add(B.unregister);

  // the pointer on the end wall's plane y = 0, as [x, z]
  const O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const onWall = ([sx, sy]) => { const x = (sx - O[0]) / (ax[0] - O[0]); return [x, (sy - O[1] - (ax[1] - O[1]) * x) / (az[1] - O[1])]; };
  function aim(p) {
    const [x, z] = onWall(p), over = x > SX0 - 8 && x < SX1 + 8 && z > -10 && z < H;
    drop.t = over ? clamp(TOP - z, 6, reach) : REST;
    read.textContent = over ? Math.round(drop.t * 4) + " cm" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  draw(REST);
  bag.add(pointer(stage, { move: aim, leave: () => { drop.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "conferencehotel",
  means: "A conference room with a U of tables: the roller screen on the end wall follows the pointer down, half unrolled at rest.",
  rules: [1, 3, 5, 8],
  range: [24, 40, 54],
  tour: [[262, 115], [268, 142], [250, 165], null],
  mount,
});
