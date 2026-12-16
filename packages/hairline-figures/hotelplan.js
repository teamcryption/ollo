/**
 * Hotel floor plan: a floor with its ceiling off. A corridor runs between
 * two rows of three rooms, each with its bed. The walls are cut low and the doors left full height. The
 * door nearest the pointer swings wide open into its room, and the others
 * open less the farther they are, one after the other. At rest one door
 * stands open and the rest are ajar, unevenly. The read-out counts the rooms
 * whose doors stand open. The slider is the stagger.
 *
 * The pattern: one of many on the ground (tweens, staggered by distance).
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: a box, an L-shaped solid, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // an L in plan, its outer corner at (x0, y0), both arms t thick
  const ell = (p, x0, y0, x1, y1, t, z0, z1, b = 0.9) => {
    const s = solid(p), i = t - b;
    const c = [P(x1 - b, y0 + b, z1), P(x1 - b, y0 + i, z1), P(x0 + i, y0 + i, z1), P(x0 + i, y1 - b, z1), P(x0 + b, y1 - b, z1)];
    put(s, {
      sil: poly(soft([P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y0 + t, z0), P(x0 + t, y0 + t, z0), P(x0 + t, y1, z0), P(x0, y1, z0), P(x0, y1, z1)], 2.4)),
      crease: open(fillet(c, [0, 2, 2, 2, 0], 3)),
    });
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // an opening in the wall y = y, its far edge d behind the face
  const hole = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const walls = ell(g, -T, -T, W, D, T, 0, H);
  // the world x under a screen point, on the wall plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, soft, line, box, ell, fy, fx, top, hole, walls, wallX };
}

const RW = 42, RD = 42, CO = 18, T = 3, H = 8, DH = 19, DW = 18, DX = 5, W = RW * 3, D = RD * 2 + CO;
const REST = [0, 14, 0, 0, 88, 0], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { C, P, front, g, line, box, top } = kit(svg, 2, W, D, H, T);
  const doors = [];
  const ya = RD, yb = RD + CO;

  const room = (c, row) => {
    const x = c * RW, i = row * 3 + c, hy = row ? yb : ya, dir = row ? 1 : -1;
    const bed = () => {
      const y0 = row ? D - 35 : 2, y1 = row ? D - 3 : 33, bx = x + 22, hx = x + 37;
      if (!row) box(g, bx - 1, 0, hx + 1, 2, 0, 10, 0.8, 0.5);
      box(g, bx, y0, hx, y1, 0, 6, 2.4, 1);
      const py = row ? y1 - 8 : y0 + 2;
      box(g, bx + 2, py, hx - 2, py + 6, 6, 8, 2, 0.8);
      line(g, seg(P(bx + 0.8, row ? y1 - 12 : y0 + 12, 6), P(hx - 0.8, row ? y1 - 12 : y0 + 12, 6)));
    };
    const door = () => doors.push({ i, hx: x + DX, hy, dir, cx: x + RW / 2, cy: row ? yb + RD / 2 : RD / 2, el: solid(g), a: tween(REST[i]), last: NaN });
    door();
    bed();
  };
  // a run of corridor wall, with a gap for each door
  const run3 = (y) => {
    for (let c = 0; c < 3; c++) {
      const x = c * RW;
      box(g, c ? x - RW + DX + DW : 0, y - T / 2, x + DX, y + T / 2, 0, H, 0.7, 0.6);
    }
    box(g, 2 * RW + DX + DW, y - T / 2, W, y + T / 2, 0, H, 0.7, 0.6);
  };
  const party = (c, y0, y1) => box(g, c * RW - T / 2, y0, c * RW + T / 2, y1, 0, H, 0.7, 0.6);

  for (let c = 0; c < 3; c++) { if (c) party(c, 0, ya - T / 2); room(c, 0); }
  run3(ya);
  // the runner down the corridor
  line(g, top(0, 5, ya + 5, W - 4, yb - 5, 1.2));
  run3(yb);
  for (let c = 0; c < 3; c++) { if (c) party(c, yb + T / 2, D); room(c, 1); }

  function draw(d, a) {
    const t = rad(a) * d.dir, c = Math.cos(t), s = Math.sin(t);
    const ring = rrect(0, -0.8, DW, 0.8, 0.5, 2).map((q) => ({ u: d.hx + q.u * c - q.v * s, v: d.hy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(d.el, prism(P, front, ring, null, 0, DH));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const d of doors) {
      const a = tval(d.a, now);
      if (a !== d.last) draw(d, d.last = a);
      if (!tdone(d.a, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(n) {
    if (n === act) return;
    const now = performance.now(), from = doors.find((d) => d.i === (n < 0 ? act : n));
    act = n;
    let count = 0;
    for (const d of doors) {
      const r = from ? Math.hypot(d.cx - from.cx, d.cy - from.cy) / RW : 0;
      const a = n < 0 ? REST[d.i] : r < 0.1 ? 92 : r < 1.2 ? 70 : r < 1.6 ? 50 : 0;
      if (a >= 45) count++;
      tset(d.a, a, now, r * stag);
      d.el.sil.classList.toggle("hi", d.i === (n < 0 ? FAV : n));
    }
    read.textContent = n < 0 ? "rest" : count + " rooms";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      setActive(x < -14 || y < -14 || x > W + 14 || y > D + 14 ? -1 : clamp(Math.floor(x / RW), 0, 2) + (y > D / 2 ? 3 : 0));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelplan",
  means: "A hotel floor with its ceiling off, three rooms each side of a corridor: the doors near the pointer swing open.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[303, 186], [110, 165], [205, 245], null],
  mount,
});
