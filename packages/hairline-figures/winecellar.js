/**
 * Wine cellar: a corner of a vaulted cellar, its ribs springing from the back
 * wall, with a diamond rack of thirteen bottles, a pyramid of barrels by
 * the arched wall and a cask stood up as a table. The pointer draws bottles
 * out of the rack: the one under it slides furthest, its neighbours less with
 * distance. At rest a few stand a little proud, one bright. The slider is how
 * far round the pointer the pull reaches.
 *
 * The pattern: a falloff round a point (terrain), one spring per bottle, with
 * the hit on the rack's front plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, lying barrels, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // a circle standing on the plane y = y, or on x = x
  const oy = (y, x, z, r) => circ(r, 28).map((q) => P(x + q.u, y, z + q.v));
  const ox = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  // the [x, z] under a screen point on the standing plane y = y
  const onY = (p, y) => {
    const x = (p[0] - C.ox) / C.S / Math.SQRT1_2 + y, q = P(x, y, 0), u = P(x, y, 1);
    return [x, (p[1] - q[1]) / (u[1] - q[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, front, g, line, box, post, pts, fy, fx, top, oy, ox, onY, shift };
}

const W = 108, D = 84, SPR = 32, RV = 42, CUT = 50, FY = 22, HS = 9.4, RX = 7, RZ = 2, COLS = 10, ROWS = 4, OUT = 32, FAV = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { P, g, line, box, post, pts, fy, ox, oy, onY } = kit(svg, 1.94, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, 24, SPR + RV + 2], [-4, -4, SPR], [W, -4, SPR]]);
  box(g, -4, -4, W, D, -4, 0, 3, 1.4);
  // the arched end wall, and an arched niche with a lamp in it
  const arc = (a0, a1, r, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [D / 2 - r * Math.cos(a), SPR + r * Math.sin(a)]; });
  const wall = [[0, 0], ...arc(0, 180, RV), [D, 0]];
  line(g, poly(hull([-4, 0].flatMap((x) => wall.map(([y, z]) => P(x, y, z))))), "sil");
  line(g, open(wall.map(([y, z]) => P(0, y, z))) + open(arc(0, 180, RV - 6).map(([y, z]) => P(0, y, z))));
  line(g, open([[34, 46], ...Array.from({ length: 13 }, (_, i) => [42 - 8 * Math.cos((i * Math.PI) / 12), 56 + 8 * Math.sin((i * Math.PI) / 12)]), [50, 46], [34, 46]].map(([y, z]) => P(0, y, z))), "");
  // the back wall and the springing of the vault, with a rib every bay
  const v = arc(0, CUT, RV, 12);
  line(g, poly([[0, 0], ...v].map(([y, z]) => P(0, y, z)).concat([...v].reverse().concat([[0, 0]]).map(([y, z]) => P(W, y, z)))), "sil");
  line(g, seg(P(0, 0, SPR), P(W, 0, SPR)) + [27, 31, 77, 81].map((x) => open([[0, SPR], ...v].map(([y, z]) => P(x, y, z)))).join(""));
  const vo = arc(0, CUT, RV + 4, 12);
  line(g, poly([[0, 0], ...v, ...vo.reverse(), [-4, 0]].map(([y, z]) => P(W, y, z))), "sil");

  // the rack: a case with a lattice of diamonds on its front
  const rx1 = RX + COLS * HS, rz1 = RZ + ROWS * HS;
  box(g, RX - 2.4, 5, rx1 + 2.4, FY, 0, rz1 + 2.4, 1, 1);
  line(g, fy(FY, RX, RZ, rx1, rz1, 0.6), "");
  let lat = "";
  for (let i = -ROWS + 2; i < COLS; i += 2) {
    const a = Math.max(0, i), b = Math.min(COLS, i + ROWS);
    lat += seg(P(RX + a * HS, FY, RZ + (a - i) * HS), P(RX + b * HS, FY, RZ + (b - i) * HS));
    lat += seg(P(RX + a * HS, FY, rz1 - (a - i) * HS), P(RX + b * HS, FY, rz1 - (b - i) * HS));
  }
  line(g, lat);

  // the bottles lie neck out, painted from the far, low side to the near, high one
  const bottles = [];
  for (let j = 1; j < ROWS; j++) for (let i = 1; i < COLS; i++) if ((i + j) % 2 === 1) bottles.push({ x: RX + i * HS, z: RZ + j * HS });
  const shown = [0, 2, 0, 6, 0, 0, 4, 2, 0, 0, 13, 3, 0];
  bottles.forEach((b, k) => { b.rest = shown[k]; b.fav = k === FAV; });
  for (const b of bottles.slice().sort((a, c) => a.x + a.z * 0.8 - c.x - c.z * 0.8)) {
    b.body = line(g, "", "sil"); b.neck = line(g, "", ""); b.sp = spring(b.rest); b.last = NaN;
  }
  function draw(b) {
    const s = b.sp.x;
    if (s === b.last) return;
    b.last = s;
    const y = FY + s, r = 5.6;
    b.body.setAttribute("d", poly(hull([...oy(FY, b.x, b.z, r), ...oy(y, b.x, b.z, r), ...oy(y + 2.6, b.x, b.z, 3)])));
    b.neck.setAttribute("d", poly(hull([...oy(y + 2.4, b.x, b.z, 1.7), ...oy(y + 9, b.x, b.z, 1.7)])) + poly(oy(y + 9, b.x, b.z, 1.7)));
  }

  // barrels lying along x by the arched wall, two below and one on top
  const cask = (y, z) => {
    const r = [[1, 9.4], [8, 11.2], [20, 11.2], [27, 9.4]];
    line(g, poly(hull(r.flatMap(([x, q]) => ox(x, y, z, q)))), "sil");
    const hoop = (x, q) => open(Array.from({ length: 17 }, (_, i) => { const a = ((-38 + i * 11.4) * Math.PI) / 180; return P(x, y + q * Math.cos(a), z + q * Math.sin(a)); }));
    line(g, hoop(8, 11.2) + hoop(20, 11.2));
    line(g, poly(ox(27, y, z, 9.4)), "");
    line(g, poly(ox(27, y, z, 7.6)) + [-3, 0, 3].map((d) => seg(P(27, y + d, z - 7), P(27, y + d, z + 7))).join("") + poly(ox(27, y, z - 3.6, 1.1)));
  };
  const casks = () => { cask(47, 11.4); cask(70.5, 11.4); cask(58.8, 31); };

  // a cask on end, with a bottle and two glasses on it
  const table = () => {
    const c = [90, 68], rg = (r, z) => ringAt(P, disc(c[0], c[1], r), z);
    line(g, poly(hull([...rg(8.6, 0), ...rg(10.6, 7), ...rg(10.6, 14), ...rg(8.6, 21)])), "sil");
    const low = (r, z) => open(Array.from({ length: 17 }, (_, i) => { const a = ((-45 + i * 11.25) * Math.PI) / 180; return P(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), z); }));
    line(g, low(10.5, 6) + low(10.5, 15) + poly(rg(7, 21)));
    post(g, 87, 65, 2.2, 21, 29, 0); post(g, 87, 65, 0.9, 29, 35, 0);
    for (const [x, y] of [[94.5, 66], [90, 72.5]]) {
      line(g, seg(P(x, y, 21), P(x, y, 25)), "nf");
      line(g, poly(hull([...ringAt(P, disc(x, y, 0.5, 12), 25), ...ringAt(P, disc(x, y, 1.9, 16), 27.4), ...ringAt(P, disc(x, y, 1.5, 16), 30.5)])), "");
    }
  };
  bottles.forEach(draw);
  casks(); table();

  const L = register(stage, (dt) => { let m = false; for (const b of bottles) { if (stepS(b.sp, dt)) m = true; draw(b); } return m; });
  bag.add(L.unregister);
  function aim(p) {
    const q = p && onY(p, FY), on = q && q[0] > RX - 12 && q[0] < rx1 + 12 && q[1] > -8 && q[1] < rz1 + 12;
    let near = null, bd = Infinity, n = 0;
    for (const b of bottles) {
      const d = on ? Math.hypot(q[0] - b.x, q[1] - b.z) : 0;
      if (on && d < bd) { bd = d; near = b; }
      b.sp.t = on ? OUT * Math.exp(-((d / reach) ** 2)) : b.rest;
      if (on && b.sp.t > OUT * 0.35) n++;
    }
    for (const b of bottles) { const hi = on ? b === near : b.fav; b.body.classList.toggle("hi", hi); b.neck.classList.toggle("hi", hi); }
    read.textContent = on ? n + (n === 1 ? " bottle" : " bottles") : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (x) => { reach = x; }, destroy: bag.dispose };
}

hairline({
  name: "winecellar",
  means: "A vaulted wine cellar with barrels and a diamond rack: bottles slide out of the rack round the pointer, less with distance.",
  rules: [1, 3, 5, 6],
  range: [20, 34, 46],
  tour: [[180, 130], [230, 160], [285, 190], null],
  mount,
});
