/**
 * Supply chain: a factory, a ship on its water, a truck and a shop stand on
 * four plates of one slab, joined by a single winding path. A crate travels the
 * path to the point nearest the pointer and the plate it calls at rises, its
 * neighbours less. At rest the crate, bright, is between ship and truck. The
 * slider is how high the plates rise.
 *
 * The pattern: one part on a track, with a falloff over the stops along it.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The builders: boxes, rounds, extrusions, marks on a face. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const shell = (pts, r = 1.2) => { const h = hull(pts); return poly(fillet(h, Array(h.length).fill(r), 3)); };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { P, front, line, boxD, box, cyl, shell, fy, fx, top };
}

/** A street through corner points, its corners rounded by r: at(s) gives the place and the heading, near(x, y) the closest s. */
function route(pts, r) {
  const q = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const toward = (e) => { const l = Math.hypot(e[0] - b[0], e[1] - b[1]), k = Math.min(r, l / 2) / l; return [b[0] + (e[0] - b[0]) * k, b[1] + (e[1] - b[1]) * k]; };
    const u = toward(a), v = toward(c);
    for (let k = 0; k <= 10; k++) { const t = k / 10, w = 1 - t; q.push([0, 1].map((j) => w * w * u[j] + 2 * w * t * b[j] + t * t * v[j])); }
  }
  q.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = len[len.length - 1];
  const at = (s) => {
    const d = clamp(s, 0, 1) * L;
    let i = 1;
    while (i < q.length - 1 && len[i] < d - 1e-6) i++;
    const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1];
    return { x: q[i - 1][0] + dx * t, y: q[i - 1][1] + dy * t, a: Math.atan2(dy, dx) };
  };
  const all = Array.from({ length: 161 }, (_, k) => at(k / 160));
  const near = (x, y) => all.reduce((m, p, k) => { const d = Math.hypot(p.x - x, p.y - y); return d < m[0] ? [d, k / 160] : m; }, [1e9, 0])[1];
  const side = (w) => all.map((p) => [p.x - Math.sin(p.a) * w, p.y + Math.cos(p.a) * w]);
  const ribbon = (w) => [...side(w), ...side(-w).reverse()];
  const from = (s0, s1) => Array.from({ length: 81 }, (_, k) => at(s0 + (s1 - s0) * k / 80)).map((p) => [p.x, p.y]);
  return { at, near, ribbon, from };
}

const ROAD = route([[24, 55], [130, 55], [130, 118], [66, 118]], 16);
const REST = 0.5, K = 0.866;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.46);
  fit(C, [[0, 0, 4], [142, 0, 0], [0, 138, 0], [142, 138, -2], [12, 12, 66]], 200, 166);
  const { P, line, boxD, box, cyl, shell, fy, fx } = kit(C), base = mk("g", {}, svg);
  box(base, 0, 0, 142, 138, -3, 4, 7, 1.8);
  const xy = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  line(base, poly(xy(ROAD.ribbon(5), 4)), "lo");
  line(base, open(xy(ROAD.from(0.02, 0.98), 4)), "nf dash");
  const wheel = (p, x, y, z, r) => { for (const [q, c] of [[r, "sil"], [r * 0.4, "lo"]]) line(p, poly(circ(q, 20).map((s) => P(x + s.u, y, z + s.v))), c); };

  // one stop: a plate that rises and the thing standing on it
  const stop = (x0, y0, x1, y1, s, h) => {
    const g = mk("g", {}, svg), plate = solid(g), up = mk("g", {}, g);
    return { g, plate, up, box: [x0, y0, x1, y1], s, mid: P((x0 + x1) / 2, (y0 + y1) / 2, 18), rest: h, h: spring(h), last: NaN };
  };
  const factory = stop(7, 6, 55, 46, 0, 5), ship = stop(68, 6, 136, 46, ROAD.near(118, 55), 1.5);
  const shop = stop(7, 88, 60, 132, 1, 3), crate = mk("g", {}, svg), truck = stop(65, 72, 123, 104, ROAD.near(114, 118), 1);
  const stops = [factory, ship, truck, shop];

  // the factory: chimneys behind, three saw teeth, a gate
  let u = factory.up;
  for (const [x, z] of [[16, 46], [27, 39]]) { cyl(u, x, 13, 3.4, 0, z, 0.8); line(u, open(disc(x, 13, 3.4).slice(0, 13).map((q) => P(q.u, q.v, z - 5)))); }
  for (let k = 0; k < 3; k++) {
    const a = 11 + k * 13.4, b = a + 13.4;
    line(u, shell([[a, 0], [a, 27], [b, 17], [b, 0]].flatMap(([x, z]) => [P(x, 19, z), P(x, 42, z)]), 1), "sil");
    line(u, open([P(a + 0.6, 42, 26), P(b, 42, 17), P(b, 20, 17)]));
    line(u, fy(42, a + 3, k === 1 ? 0.6 : 7, b - 3, 13, 0.5), "");
  }

  // the ship: a flared hull, a bridge aft, boxes forward
  u = ship.up;
  const plan = (k) => fillet([[74, 17], [112, 16], [132 - k * 8, 27], [112, 38], [74, 37]].map(([x, y]) => [x, 27 + (y - 27) * (1 - k * 0.15)]), [2, 12, 2, 12, 2]);
  for (const [x, y] of [[78, 42], [98, 43], [120, 40]]) line(u, seg(P(x, y, 0), P(x + 10, y, 0)));
  line(u, shell(xy(plan(1), 0).concat(xy(plan(0), 12)), 1), "sil");
  line(u, poly(xy(plan(0.4), 12)));
  box(u, 77, 20, 86, 34, 12, 27, 1);
  box(u, 76, 18, 87, 36, 27, 31, 1);
  cyl(u, 80, 27, 2.4, 31, 37, 0.6);
  for (const [x, t] of [[90, 2], [103, 1]]) for (const y of [18.5, 27.5]) for (let i = 0; i < t; i++) box(u, x, y, x + 12, y + 8, 12 + i * 8, 20 + i * 8, 0.7, 0.6);

  // the shop: door and window under a striped awning
  u = shop.up;
  box(u, 11, 92, 44, 128, 0, 27, 1.4);
  box(u, 9.5, 90.5, 45.5, 129.5, 27, 31, 1.6, 1.4);
  line(u, fy(128, 17, 8, 38, 20), "");
  line(u, seg(P(27.5, 128, 8), P(27.5, 128, 20)));
  line(u, fx(44, 97, 0.5, 106, 17), "");
  line(u, fx(44, 110, 5, 125, 17), "");
  line(u, shell([P(44, 93, 25), P(44, 127, 25), P(54, 93, 18.5), P(54, 127, 18.5), P(54, 93, 15.5), P(54, 127, 15.5)], 1), "sil");
  line(u, seg(P(54, 93.6, 18.5), P(54, 126.6, 18.5)));
  for (let k = 1; k < 5; k++) line(u, open([P(44.4, 93 + k * 6.8, 24.8), P(54, 93 + k * 6.8, 18.5), P(54, 93 + k * 6.8, 16)]));

  // the truck, nose to the right
  u = truck.up;
  box(u, 69, 79, 117, 95, 4, 7, 1, 0.6);
  box(u, 69, 77, 99, 97, 7, 29, 1.2);
  line(u, [75, 81, 87, 93].map((x) => seg(P(x, 97, 10), P(x, 97, 26))).join(""));
  line(u, shell([[101, 6], [101, 24], [110, 24], [115, 15], [118, 14], [118, 6]].flatMap(([x, z]) => [P(x, 78, z), P(x, 96, z)]), 1.2), "sil");
  line(u, open([P(101.6, 96, 23.5), P(109.6, 96, 23.5), P(115, 96, 15), P(118, 96, 13.5)]) + seg(P(115, 79, 15), P(115, 96, 15)));
  line(u, poly([P(103.5, 96, 20.6), P(109, 96, 20.6), P(112, 96, 14.5), P(103.5, 96, 14.5)]), "");
  for (const x of [76, 85, 110]) wheel(u, x, 97, 4.4, 4.4);

  const cargo = solid(crate), band = line(crate, ""), pos = spring(REST);
  let last = NaN;
  function draw() {
    for (const o of stops) if (o.h.x !== o.last) {
      const h = (o.last = o.h.x);
      put(o.plate, boxD(...o.box, 4, 5.5 + h, 4, 1.2));
      o.up.setAttribute("transform", `translate(0 ${(-(5.5 + h) * C.S * K).toFixed(2)})`);
    }
    if (pos.x === last) return;
    const { x, y } = ROAD.at((last = pos.x)), r = 7;
    if (y > 66) truck.g.after(crate); else truck.g.before(crate);
    put(cargo, boxD(x - r, y - r, x + r, y + r, 4.5, 18.5, 0.8, 1));
    band.setAttribute("d", open([P(x, y - r, 18.5), P(x, y + r, 18.5), P(x, y + r, 5)]) + seg(P(x + r, y - 2, 12), P(x + r, y + 2, 12)));
  }
  const B = register(stage, (dt) => { let m = stepS(pos, dt); for (const o of stops) if (stepS(o.h, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  cargo.sil.classList.add("hi");

  function aim(p) {
    // over a stop's resting middle it calls there, elsewhere it goes to the nearest point of the path
    const over = p && stops.find((o) => Math.hypot(p[0] - o.mid[0], (p[1] - o.mid[1]) * 1.3) < 38);
    const s = !p ? REST : over ? over.s : ROAD.near(...unproj(C, p[0], p[1], 8));
    pos.t = s;
    let k = 0;
    stops.forEach((o, i) => {
      if (Math.abs(o.s - s) < Math.abs(stops[k].s - s)) k = i;
      o.h.t = p ? 1 + reach * Math.max(0.06, 1 - Math.abs(o.s - s) / 0.42) : o.rest;
    });
    read.textContent = p ? "stage " + (k + 1) : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "supplychain",
  means: "A supply chain on one slab: the crate travels the path toward the pointer and the stop it calls at rises to meet it.",
  rules: [1, 3, 4, 8],
  range: [6, 17, 20],
  tour: [[198, 113], [204, 197], [110, 180], null],
  mount,
});
