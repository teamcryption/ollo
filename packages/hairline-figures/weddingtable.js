/**
 * Wedding table: the couple's long table in its swagged cloth, a flower arch
 * behind two chairs, and along the runner domed plates, tall candle stands and
 * a low bowl of roses. The pointer picks a part: a dome or the roses lift, the
 * blossoms of the arch swell open, and the parts round it follow by distance.
 * At rest one dome is raised, bright. The slider is the stagger.
 *
 * The pattern: one of many, spread by distance (cloches).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const AX = 62, AY = 13, AR = 46, AZ = 30; // the arch: its middle, its plane, its radius, where it springs
const X0 = 12, X1 = 120, Y0 = 42, Y1 = 66, TZ = 25; // the table
const SERVED = [[19, "light"], [33, "dome"], [52, "dome"], [66, "roses"], [80, "dome"], [99, "dome"], [113, "light"]];

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const NR = 170, FAR = 12; // px: the falloff's reach, and how far off a part still counts as touched

// every part that answers: c, its rest centre on screen; rest, its rest share; draw(0..1); hl, its bright paths
function answering({ stage, read, bag, items, fav, say, then }, value) {
  let stag = value, act = -2;
  for (const it of items) { it.tw = tween(it.rest); it.last = NaN; }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) {
      const v = tval(it.tw, now);
      if (v !== it.last) { it.last = v; it.draw(v); }
      if (!tdone(it.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  const gap = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]);
  function go(a) {
    if (a === act) return;
    const from = items[a >= 0 ? a : Math.max(act, 0)], now = performance.now();
    act = a;
    items.forEach((it, k) => {
      const d = gap(it, from), f = clamp(1 - d / NR, 0, 1);
      tset(it.tw, a < 0 ? it.rest : k === a ? 1 : f * f * 0.8, now, (d / 40) * stag);
      for (const el of it.hl) el.classList.toggle("hi", k === (a < 0 ? fav : a));
    });
    read.textContent = a < 0 ? "rest" : say(items[a], a);
    if (then) then(items[a]);
    B.wake();
  }
  go(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      let best = -1, bd = FAR;
      items.forEach((it, k) => { const d = Math.hypot(p[0] - it.c[0], p[1] - it.c[1]) - it.r; if (d < bd) { bd = d; best = k; } });
      go(best);
    },
    leave: () => go(-1),
  }));
  return (v) => { stag = v; };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 1.94, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [132, 0, 0], [0, 76, 0], [132, 76, 0], [AX - 10, AY, AZ + AR + 7]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls) => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (to, x, y, r, z0, z1, b = 1) => { const s = solid(to); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const ball = ([x, y], r, n = 24) => poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
  box(g, 0, 0, 132, 76, 0, 4, 9, 2);
  const items = [];

  // the arch: a bent tube, its blossoms thick on top and thinning to the feet
  const bend = (r) => { const p = [P(AX - r, AY, 4)]; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24); p.push(P(AX + r * Math.cos(a), AY, AZ + r * Math.sin(a))); } p.push(P(AX + r, AY, 4)); return p; };
  path(g, poly(bend(AR + 1.4).concat(bend(AR - 1.4).reverse())), "sil");
  const L = [];
  for (let i = 0; i < 35; i++) {
    const u = i / 34, a = Math.PI * (1.18 - 1.36 * u), low = a > Math.PI || a < 0;
    const x = AX + AR * (low ? (a < 0 ? 1 : -1) : Math.cos(a)), z = low ? AZ - AR * (a < 0 ? -a : a - Math.PI) : AZ + AR * Math.sin(a);
    L.push({ i, c: P(x, AY, z), q: Math.min(4, Math.floor(u * 5)), r: (i % 2 ? 5.2 : 7.4) * (low ? 0.8 : 1), off: i % 2 ? (i % 4 === 1 ? 6 : -5) : 0 });
  }
  const blooms = L.sort((p, q) => (q.i % 2) - (p.i % 2)).map((b) => ({ ...b, a: path(g, "", ""), m: path(g, "", "nf lo") }));
  const rose = (b, [x, y], r, turn) => {
    const pts = [];
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 2 * Math.PI, k = r * (0.86 + 0.14 * Math.abs(Math.cos(2.5 * (a + turn)))); pts.push([x + k * Math.cos(a), y + k * Math.sin(a)]); }
    b.a.setAttribute("d", poly(pts));
    b.m.setAttribute("d", ball([x, y], r * 0.36));
  };
  for (let q = 0; q < 5; q++) {
    const own = blooms.filter((b) => b.q === q), mid = own.reduce((m, b) => [m[0] + b.c[0] / own.length, m[1] + b.c[1] / own.length], [0, 0]);
    items.push({ c: mid, r: 17, rest: [0.2, 0.45, 0.6, 0.4, 0.15][q], hl: own.map((b) => b.a), name: "arch", draw: (v) => {
      for (const b of own) rose(b, [b.c[0] + b.off * 0.7, b.c[1] + b.off * 0.7], b.r * (0.78 + 0.62 * v), b.i);
    } });
  }

  // two chairs for the couple, their round backs over the table
  for (const x of [49, 71]) {
    box(g, x - 7, 24, x + 7, 37, 4, 17, 2, 1);
    const back = (r) => { const p = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); p.push(P(x + r * Math.cos(a), 24, 34 + (r + 3) * Math.sin(a))); } return [P(x - r, 24, 17), ...p, P(x + r, 24, 17)]; };
    path(g, poly(back(7)), "sil");
    path(g, open(back(4.6)), "nf lo");
  }

  // the table, cloth to the floor, swagged between rosettes, the runner over its end
  box(g, X0, Y0, X1, Y1, 4, TZ, 3, 1.4);
  const swag = [], N = 6, wy = (Y1 - Y0 - 6) / 2, knots = [];
  for (let i = 0; i <= 60; i++) swag.push(P(X0 + 3 + (i / 60) * (X1 - X0 - 6), Y1, TZ - 3 - 8 * Math.abs(Math.sin((i / 60) * N * Math.PI))));
  const end = [];
  for (let i = 0; i <= 12; i++) end.push(P(X1, Y1 - 3 - i / 12 * 2 * wy, TZ - 3 - 8 * Math.abs(Math.sin((i / 12) * Math.PI))));
  path(g, open(swag) + open(end), "nf");
  for (let i = 0; i <= N; i++) knots.push(ball(P(X0 + 3 + (i / N) * (X1 - X0 - 6), Y1, TZ - 3), 2.4));
  path(g, knots.join(""), "");
  const ry = (Y0 + Y1) / 2;
  path(g, poly([P(X0, ry - 4, TZ), P(X1, ry - 4, TZ), P(X1, ry - 4, 11), P(X1, ry, 8), P(X1, ry + 4, 11), P(X1, ry + 4, TZ), P(X0, ry + 4, TZ)]), "lo");

  for (const [x, kind] of SERVED) {
    const h = mk("g", {}, g);
    if (kind === "light") {
      // a tall stand: foot, stem, two arms and three candles
      cyl(h, x, ry, 4, TZ, TZ + 1.5, 0.8); cyl(h, x, ry, 0.9, TZ + 1.5, TZ + 21, 0.4);
      path(h, open(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 + i / 12); return P(x + 7 * Math.cos(a), ry, TZ + 21 + 7 * Math.sin(a)); })), "nf sil");
      for (const k of [-7, 0, 7]) {
        cyl(h, x + k, ry, 2, TZ + 20.5, TZ + 22, 0.5); cyl(h, x + k, ry, 1.2, TZ + 22, TZ + 29, 0.4);
        const [fx, fy] = P(x + k, ry, TZ + 32);
        path(h, poly(fillet([[fx, fy - 5], [fx + 2.3, fy + 0.6], [fx, fy + 3], [fx - 2.3, fy + 0.6]], [0.5, 1.4, 1, 1.4])), "");
      }
    } else if (kind === "dome") {
      cyl(h, x, ry, 9.4, TZ, TZ + 1.4, 1.2);
      const food = [];
      for (const [r, z] of [[5.6, 0], [4.8, 2], [2.6, 3.8]]) food.push(...ringAt(P, disc(x, ry, r, 20), TZ + 1.4 + z));
      path(h, poly(hull(food)), "");
      const sil = path(h, "", "sil"), rim = path(h, "", "nf lo"), knob = path(h, "", "");
      items.push({ c: P(x, ry, TZ + 5), r: 12, rest: x === 80 ? 0.7 : x === 33 ? 0.25 : 0, hl: [sil], name: "dome", draw: (v) => {
        const b = TZ + 1.6 + v * 15, pts = [];
        for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(x, ry, 8 * Math.cos(t), 28), b + 8.6 * Math.sin(t))); }
        sil.setAttribute("d", poly(hull(pts)));
        rim.setAttribute("d", open(ringAt(P, disc(x, ry, 7.9, 40).filter((q) => front(q)).sort((p, q) => p.nu - p.nv - q.nu + q.nv), b + 1.6)));
        knob.setAttribute("d", ball(P(x, ry, b + 10), 2.4));
      } });
    } else {
      cyl(h, x, ry, 5, TZ, TZ + 5, 1);
      const stems = path(h, "", "nf lo"), R = [[-5, -4, 5], [5, -4, 5], [0, -9, 5.6], [-7, 1, 4.6], [7, 1, 4.6], [0, 0, 6]].map((o) => ({ o, a: path(h, "", ""), m: path(h, "", "nf lo") }));
      items.push({ c: P(x, ry, TZ + 10), r: 11, rest: 0.2, hl: R.map((b) => b.a), name: "roses", draw: (v) => {
        const [cx, cy] = P(x, ry, TZ + 8 + v * 9), [bx, by] = P(x, ry, TZ + 5);
        for (const b of R) rose(b, [cx + b.o[0], cy + b.o[1]], b.o[2] * (1 + 0.15 * v), b.o[0]);
        stems.setAttribute("d", [-3, 0, 3].map((k) => seg([bx + k, by], [cx + k * 1.4, cy])).join(""));
      } });
    }
  }

  const CM = { dome: "15 cm", roses: "9 cm", arch: "6 cm" };
  const set = answering({ stage, read, bag, items, fav: 8, say: (it) => "+" + CM[it.name] }, value);
  bag.add(() => svg.replaceChildren());
  return { set, destroy: bag.dispose };
}

hairline({
  name: "weddingtable",
  means: "The couple's table under a flower arch: domes and roses lift at the pointer and the arch's blossoms swell, fading with distance.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[138, 150], [215, 60], [229, 192], null],
  mount,
});
