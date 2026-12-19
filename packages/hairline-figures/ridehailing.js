/**
 * Ride hailing: a giant phone lies flat with a city standing on its glass, nine
 * blocks with streets between them, and the booking card at its foot. The car
 * follows its marked route to the point nearest the pointer, and the buildings
 * it passes sink to let it be seen. At rest the car, bright, has just set off and
 * the pin marks the far end. The slider is how far the buildings sink.
 *
 * The pattern: one part on a track through a field that answers by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  run, spring, stepS, disposer, mk, pointer, put, register, solid,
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

const G = 8, REST = 0.12, XS = [[8, 28], [43, 60], [75, 93]], YS = [[12, 36], [51, 72], [87, 108]];
const TALL = [[34, 22, 13], [27, 15, 22], [19, 25, 0]];
const ROAD = route([[14, 115.5], [67.5, 115.5], [67.5, 79.5], [35.5, 79.5], [35.5, 43.5], [86, 43.5]], 9);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[3, 3, G], [100, 4, 0], [4, 168, 0], [98, 168, 0], [10, 12, 44], [93, 12, 30]], 200, 168);
  const { P, front, line, boxD, box, cyl, top } = kit(C), g = mk("g", {}, svg);
  const flat = (pts) => pts.map(([x, y]) => P(x, y, G));
  box(g, 0, 0, 101, 172, 0, G, 15, 1.6);
  line(g, top(G, 4.5, 4.5, 96.5, 167.5, 11), "");
  line(g, top(G, 42, 7, 59, 9.6, 1.3), "lo");
  // the booking card: the chosen ride and the button
  box(g, 8.5, 127, 92.5, 163, G, G + 3, 7, 1.2);
  box(g, 14, 148, 87, 158, G + 3, G + 5.4, 4, 1);
  line(g, poly(ringAt(P, disc(22, 137.5, 5), G + 3)), "");
  line(g, seg(P(33, 135, G + 3), P(62, 135, G + 3)) + seg(P(33, 140, G + 3), P(52, 140, G + 3)) + seg(P(74, 137.5, G + 3), P(85, 137.5, G + 3)), "nf");
  line(g, poly(flat(ROAD.ribbon(1.5))), "lo");

  // the city, painted column by column; the car is put in where it stands
  const city = mk("g", {}, svg), blocks = [];
  XS.forEach(([x0, x1], c) => YS.forEach(([y0, y1], r) => {
    const b = { g: mk("g", {}, city), x0, y0, x1, y1, z: TALL[c][r], cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    blocks.push(b);
    if (b.z) Object.assign(b, { s: solid(b.g), win: line(b.g, ""), h: spring(b.z), last: NaN, hut: c === r || c === 2 ? solid(b.g) : null });
    else {
      box(b.g, x0, y0, x1, y1, G, G + 1.6, 3, 1);
      for (const [x, y, q] of [[80, 92, 4.4], [88, 95, 5], [81, 102, 4.8]]) {
        cyl(b.g, x, y, 0.9, G + 1.6, G + 5, 0);
        const o = P(x, y, G + 9);
        line(b.g, poly(circ(q * C.S, 22).map((s) => [o[0] + s.u, o[1] + s.v])), "sil");
      }
    }
    if (c === 2 && r === 0) {
      const p = { g: mk("g", {}, city), x0: 89, x1: 91, y0: 42.5, y1: 44.5 }, tip = P(90, 43.5, G), o = [tip[0], tip[1] - 25];
      line(p.g, poly(ringAt(P, disc(90, 43.5, 4), G)), "lo");
      line(p.g, poly(Array.from({ length: 41 }, (_, k) => { const a = (150 + k * 6) * Math.PI / 180; return [o[0] + 10.5 * Math.cos(a), o[1] + 10.5 * Math.sin(a)]; }).concat([[tip[0] + 1, tip[1] - 0.6], [tip[0] - 1, tip[1] - 0.6]])), "sil");
      line(p.g, poly(circ(4, 22).map((s) => [o[0] + s.u, o[1] + s.v])), "");
      blocks.push(p);
    }
  }));

  const car = mk("g", {}, city), body = solid(car), wheels = line(car, "", ""), cabin = solid(car), glass = line(car, ""), sign = solid(car);
  body.sil.classList.add("hi");
  cabin.sil.classList.add("hi");
  const pos = spring(REST);
  let last = NaN;
  function drive(s) {
    if (s === last) return;
    last = s;
    const { x, y, a } = ROAD.at(0.07 + s * 0.83), c = Math.cos(a), n = Math.sin(a);
    const T = (ring) => ring.map((q) => ({ u: x + q.u * c - q.v * n, v: y + q.u * n + q.v * c, nu: q.nu * c - q.nv * n, nv: q.nu * n + q.nv * c }));
    const W = (u, v, z) => P(x + u * c - v * n, y + u * n + v * c, G + z), [o, i] = rings(-12, -5.8, 12, 5.8, 3.4, 0.9);
    put(body, prism(P, front, T(o), T(i), G + 1.8, G + 7));
    const foot = T(rrect(-8, -5, 6, 5, 2.2)), roof = T(rrect(-6, -4.2, 3.4, 4.2, 2)), inner = T(rrect(-5.2, -3.4, 2.6, 3.4, 1.5));
    put(cabin, { sil: poly(hull(ringAt(P, foot, G + 7).concat(ringAt(P, roof, G + 12.4)))), crease: open(ringAt(P, run(inner, front), G + 12.4)) });
    put(sign, prism(P, front, T(rrect(-2.6, -2, 0.4, 2, 0.6)), null, G + 12.4, G + 14.4));
    const side = c - n > -0.01 ? 1 : -1;
    wheels.setAttribute("d", [-7, 7].map((u) => poly(circ(2.7, 16).map((q) => W(u + q.u, side * 5.8, 2.7 + q.v)))).join(""));
    glass.setAttribute("d", seg(W(-1.2, side * 4.9, 7.6), W(-1.2, side * 4.3, 11.6)));
    const next = blocks.find((b) => b.x1 > x - 4 && b.y1 > y - 4);
    if (next) next.g.before(car); else city.append(car);
  }
  const B = register(stage, (dt) => {
    let m = stepS(pos, dt);
    drive(pos.x);
    for (const b of blocks) if (b.s) {
      if (stepS(b.h, dt)) m = true;
      if (b.h.x === b.last) continue;
      const h = (b.last = b.h.x), rows = [];
      put(b.s, boxD(b.x0, b.y0, b.x1, b.y1, G, G + h, 1.6, 1));
      if (b.hut) put(b.hut, boxD(b.x0 + 4, b.y0 + 4, b.cx + 1, b.cy + 1, G + h, G + h + 4, 1, 0.7));
      for (let z = h - 5; z > 2.4; z -= 5) rows.push(seg(P(b.x0 + 3.4, b.y1, G + z), P(b.x1 - 3.4, b.y1, G + z)), seg(P(b.x1, b.y0 + 3.4, G + z), P(b.x1, b.y1 - 3.4, G + z)));
      b.win.setAttribute("d", rows.join(""));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    pos.t = p ? clamp((ROAD.near(...unproj(C, p[0], p[1], G + 4)) - 0.07) / 0.83, 0, 1) : REST;
    const q = ROAD.at(0.07 + pos.t * 0.83);
    for (const b of blocks) if (b.s) {
      const d = Math.hypot(b.cx - q.x, b.cy - q.y);
      b.h.t = p ? Math.max(4, b.z * (1 - reach * clamp(1.5 - d / 46, 0, 1)) + 12 * clamp(d / 46 - 1, 0, 0.6)) : b.z * (d < 30 ? 0.62 : 1);
    }
    read.textContent = p ? Math.round((1 - pos.t) * 12) + " min" : "rest";
    B.wake();
  }
  aim(null);
  for (const b of blocks) if (b.s) b.h.x = b.h.t;
  drive(REST);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "ridehailing",
  means: "Ride hailing on a giant phone: the car follows its route to the pointer and the buildings it passes sink out of the way.",
  rules: [1, 3, 4, 6],
  range: [0.35, 0.8, 0.9],
  tour: [[141, 181], [215, 180], [274, 173], null],
  mount,
});
