/**
 * Yoga studio: a two-wall room on one slab, with a wide window on the hills,
 * a tall mirror, two potted plants, and four mats side by side on the floor.
 * Each mat is a flat strip with its roll at the end; the roll shrinks as the
 * strip grows, as paper off a reel does. The pointer picks a mat: every mat
 * up to that one unrolls toward us, staggered from it, and the rest stay
 * rolled. At rest they are unrolled unevenly, the first bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a row; the hit is read on the floor plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 108, D = 88, H = 62, T = 4, N = 4, X0 = 22, STEP = 21.5, MW = 18, Y0 = 22, LEN = 60, REST = [0.55, 0.3, 0.12, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T - 2, -T - 2, H], [W + 2, -T, 0], [-T, D + 2, 0], [W + 2, D + 2, -4]], 200, 164);
  const P = proj(C), front = facing(C);
  // a rounded box, a line on it, and panels on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing (jar, flask, pot, stool): its outline from a profile of [radius, height]
  const turnedD = (x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 13 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 12), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return [poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), open(arc(e, 0, 180))];
  };
  const turned = (p, x, y, prof) => { const s = solid(p), [sil, crease] = turnedD(x, y, prof); put(s, { sil, crease }); return s; };
  // the room: a floor slab and two back walls with real thickness
  const g = mk("g", {}, svg);
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 3, 3, 3, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(W, 0, H), P(0, 0, H), P(0, D, H)]) + seg(P(0, 0, 0), P(0, 0, H)) + open([P(W, 0, 3), P(0, 0, 3), P(0, D, 3)]));
  // the window: a deep frame, hills and a low sun behind the bars
  const onY = (pts) => pts.map(([x, z]) => P(x, 0, z)), wave = (f, a, b) => onY(Array.from({ length: 25 }, (_, k) => { const x = a + (b - a) * k / 24; return [x, f(x)]; }));
  ln(g, qy(26, 10, 102, 55, 0, 2), "sil");
  ln(g, poly(onY(Array.from({ length: 28 }, (_, k) => { const a = rad(k * 360 / 28); return [76 + 7 * Math.cos(a), 38 + 7 * Math.sin(a)]; }))));
  const f1 = (x) => 27 + 8 * Math.sin((x - 30) / 11), f2 = (x) => 19 + 5 * Math.sin((x - 62) / 13);
  ln(g, poly(wave(f1, 28.5, 99.5).concat(onY([[99.5, 12.5], [28.5, 12.5]]))), "lo");
  ln(g, poly(wave(f2, 28.5, 99.5).concat(onY([[99.5, 12.5], [28.5, 12.5]]))), "lo");
  ln(g, qy(28.5, 12.5, 99.5, 52.5, 0, 1) + [46.2, 64, 81.8].map((x) => seg(P(x, 0, 12.5), P(x, 0, 52.5))).join(""), "nf");
  box(g, 24, 0, 104, 4, 8, 10, 1, 0.6);

  // the mirror on the left wall, with its glints
  ln(g, qx(26, 6, 62, 54, 0, 5), "sil");
  ln(g, qx(28, 8, 60, 52, 0, 4) + seg(P(0, 50, 24), P(0, 38, 42)) + seg(P(0, 44, 22), P(0, 36, 34)));

  // a plant: a turned pot and a fan of leaves
  function plant(x, y, r, h, L, leaves) {
    turned(g, x, y, [[r * 0.75, 0], [r, h], [r * 1.12, h], [r * 1.12, h + 1.6]]);
    const [bx, by] = P(x, y, h + 1.4);
    for (const [deg, k] of leaves) {
      const a = rad(deg), l = L * k * C.S, ux = Math.sin(a), uy = -Math.cos(a), w = l * 0.17;
      const q = (s, o) => [bx + ux * l * s - uy * o, by + uy * l * s + ux * o];
      ln(g, poly(fillet([q(0, 0), q(0.45, w), q(0.75, w * 0.9), q(1, 0), q(0.75, -w * 0.9), q(0.45, -w)], [0, 9, 9, 1, 9, 9], 4)), "sil");
      ln(g, seg(q(0.12, 0), q(0.86, 0)));
    }
  }
  plant(11, 11, 6, 9, 30, [[-58, 0.72], [52, 0.7], [-30, 0.92], [28, 0.95], [-2, 1.1], [-76, 0.5], [72, 0.5], [-14, 0.6], [16, 0.56]]);
  plant(9, 76, 4.6, 7, 17, [[-50, 0.8], [48, 0.8], [-20, 1], [22, 1.05], [0, 0.7]]);

  const mats = [];
  for (let k = 0; k < N; k++) {
    const m = mk("g", {}, g);
    mats.push({ x: X0 + k * STEP, flat: ln(m, "", "sil"), cr: ln(m, ""), roll: ln(m, "", "sil"), coil: ln(m, ""), v: tween(REST[k]), last: NaN });
  }
  function draw(m, t) {
    if (t === m.last) return;
    m.last = t;
    const r = Math.sqrt(1.6 + (1 - t) * 34), y = Y0 + t * LEN, x0 = m.x, x1 = m.x + MW;
    const [o, i] = rings(x0, Y0 - 3, x1, y + 0.5, 1, 1);
    const p = prism(P, front, o, t > 0.06 ? i : null, 0, 0.9);
    m.flat.setAttribute("d", p.sil);
    m.cr.setAttribute("d", p.crease + (t > 0.2 ? seg(P(x0 + 2, Y0 + 3, 0.9), P(x1 - 2, Y0 + 3, 0.9)) : ""));
    const ring = (x, q) => Array.from({ length: 28 }, (_, k) => { const a = rad(k * 360 / 28); return P(x, y + q * Math.cos(a), r + 0.9 + q * Math.sin(a)); });
    m.roll.setAttribute("d", poly(hull(ring(x0, r).concat(ring(x1, r)))));
    const turns = Math.max(0, r - 1) / 1.5, n = Math.ceil(turns * 18);
    const spiral = Array.from({ length: n + 1 }, (_, k) => { const a = k / 18 * 2 * Math.PI, q = r - 0.6 - k / 18 * 1.5; return P(x1, y + Math.max(0, q) * Math.cos(a), r + 0.9 - Math.max(0, q) * Math.sin(a)); });
    m.coil.setAttribute("d", open(spiral) );
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const m of mats) { draw(m, tval(m.v, now)); if (!tdone(m.v, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the lane under the pointer, on the floor
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < X0 - 4 || x > W + 2 || y < 4 || y > D + 4) return -1;
    return clamp(Math.floor((x - X0 + 1.7) / STEP), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    mats.forEach((m, k) => {
      tset(m.v, a < 0 ? REST[k] : k <= a ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      m.flat.classList.toggle("hi", k === Math.max(0, a));
      m.roll.classList.toggle("hi", k === Math.max(0, a));
    });
    read.textContent = a < 0 ? "rest" : a ? a + 1 + " mats" : "1 mat";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "yogastudio",
  means: "A yoga studio with four rolled mats: every mat up to the one under the pointer unrolls across the floor.",
  rules: [1, 2, 5, 6],
  range: [0, 55, 110],
  tour: [[158, 206], [220, 237], [251, 252], null],
  mount,
});
