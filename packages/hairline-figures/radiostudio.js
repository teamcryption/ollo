/**
 * Radio studio: two rooms parted by a wall of glass. Behind the glass a host
 * table with six stools and six sprung microphone arms; on the near side a
 * long sloped mixing desk with one fader for each arm, a rack and the producer's stool; a
 * lamp sits on the glass wall. The arms near the pointer swing down to the
 * stools and their faders ride up. At rest they are folded up unevenly, one left down, bright. The
 * slider is how far the swing reaches across the table.
 *
 * The pattern: a falloff over a field (terrain), one spring per arm; the pick
 * is by each arm's own foot on the table, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Builders for boxes, drums, rods and marks on a plane, all from world points. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (p, cls, d = "") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.7) : null, z0, z1));
    return s;
  };
  const rodD = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 14).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const faceD = (pts, r = 1.2) => poly(fillet(pts.map((a) => P(...a)), pts.map(() => r * S), 4));
  const lineD = (...pts) => open(pts.map((a) => P(...a)));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => faceD([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => faceD([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const top = (z, x0, y0, x1, y1, r = 0.8) => faceD([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  return { C, P, front, g, path, box, drum, rodD, faceD, lineD, fy, fx, top };
}
/** A slab and two back walls standing on it as one L. */
function room(K, W, D, H, T = 4) {
  const { P, g, box, faceD, lineD } = K, b = 0.9;
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: faceD([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 1.2),
    crease: lineD([W - b, -b, H], [-b, -b, H], [-b, D - b, H]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}
const W = 138, D = 102, H = 76, GX = 86, TOP = 19, LB = 31, UP = 80, FAV = 3, REST = [72, 80, 76, 10, 80, 72];
// each arm: its foot on the table, and the side it swings to along x
const ARMS = [[37, 24, -1], [37, 50, -1], [37, 76, -1], [47, 24, 1], [47, 50, 1], [47, 76, 1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.6;
  const K = kit(svg, S, [[-4, -4, H], [W, -4, 0], [-4, D, 0], [W, D, -4], [W, -4, H], [-4, D, H]]);
  const { P, g, path, box, drum, rodD, faceD, lineD, fy, fx } = K;
  let wide = value;
  room(K, W, D, H);

  // the hosts' room: four sound panels on the side wall, a clock on the other
  for (let i = 0; i < 4; i++) box(g, 0, 14 + i * 21, 2.5, 31 + i * 21, 34, [62, 66, 60, 64][i], 1.6, 0.8);
  const round = (r, y) => poly(Array.from({ length: 40 }, (_, i) => P(38 + r * Math.cos(i * Math.PI / 20), y, 56 + r * Math.sin(i * Math.PI / 20))));
  path(g, "sil", round(10, 0)); path(g, "", round(10, 1.5)); path(g, "nf lo", round(8, 1.5));
  path(g, "nf", lineD([38, 1.5, 62.5], [38, 1.5, 56], [42.5, 1.5, 58]));
  const stool = (x, y, r, h) => { drum(g, x, y, r - 0.5, 0, 1.8); drum(g, x, y, 1.4, 1.8, h); drum(g, x, y, r, h, h + 3); };
  for (const y of [24, 50, 76]) stool(10, y, 6.5, 10);
  box(g, 35, 26, 49, 74, 0, TOP - 3, 2);
  box(g, 28, 14, 56, 86, TOP - 3, TOP, 9, 1.2);
  for (const y of [24, 50, 76]) stool(74, y, 6.5, 10);

  const arms = ARMS.map(([x, y, s], k) => {
    const G = mk("g", {}, g);
    drum(G, x, y, 3, TOP, TOP + 2); path(G, "sil", rodD([[x, y, TOP + 2], [x, y, TOP + 9]], 1.1));
    const p = (c) => path(G, c);
    return { k, x, y, s, at: P(x + s * 6, y, TOP + 12), under: p("sil"), boom: p("sil"), drop: p("sil"), mic: p("sil"), band: p("nf lo"), pin: p(""), sp: spring(REST[k]), last: NaN };
  });
  function draw(a, deg) {
    const t = deg * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), z = TOP + 9;
    const at = (v, o = 0) => [a.x + a.s * (v * c + o * n), a.y, z + v * n - o * c];
    const tip = at(LB), set = (e, d) => e.setAttribute("d", d), low = (h) => [tip[0], tip[1], tip[2] - h];
    set(a.under, rodD([at(1, 3), at(LB - 5, 2.4)], 0.5));
    const fx0 = lerp(113, 106.5, clamp(1 - deg / UP, 0, 1)), q = (u, v) => K.on(fx0 + u, a.fy + v);
    set(a.cap, faceD([q(-1.8, -3), q(1.8, -3), q(1.8, 3), q(-1.8, 3)], 0.6));
    set(a.boom, rodD([at(-6), tip], 1)); set(a.pin, rodD([at(0), at(0)], 1.7));
    set(a.drop, rodD([tip, low(4)], 0.7)); set(a.mic, rodD([low(7), low(14)], 3.9));
    const [mx, my] = P(...low(10.5)), r = 3.9 * S;
    set(a.band, open(Array.from({ length: 13 }, (_, i) => [mx - r * Math.cos(i * Math.PI / 12), my + r * 0.45 * Math.sin(i * Math.PI / 12)])));
  }

  // the glass wall: a low sill, posts, a head rail with the lamp on it; the panes are open to the eye
  box(g, GX, 0, GX + 4, D, 0, 13, 0.8);
  for (const y of [0, 49, D - 3]) box(g, GX + 0.5, y, GX + 3.5, y + 3, 13, 55, 0.6, 0.4);
  for (const y of [16, 66]) path(g, "nf lo", lineD([GX + 2, y, 34], [GX + 2, y + 10, 48]) + lineD([GX + 2, y + 5, 33], [GX + 2, y + 13, 44]));
  box(g, GX, 0, GX + 4, D, 55, 59, 0.8);
  box(g, GX - 0.5, 6, GX + 4.5, 30, 59, 68, 2); path(g, "nf lo", fx(GX + 4.5, 8.5, 61, 27.5, 66, 1));

  // the producer's side: a rack on the wall with two loudspeakers over it
  box(g, 100, 0, 132, 12, 0, 34, 1.4);
  for (const z of [3, 18]) { path(g, "", fy(12, 102.5, z, 129.5, z + 13)); path(g, "nf lo", lineD([106, 12, z + 6], [120, 12, z + 6])); }
  for (const x of [101, 119]) {
    box(g, x, 1, x + 12, 10, 34, 55, 1.4);
    for (const [z, r] of [[41, 4], [50, 2]]) path(g, "nf", poly(circ(r, 24).map((q) => P(x + 6 + q.u, 10, z + q.v))));
  }
  // the mixing desk: a sloped top on a plinth, with a row of faders and knobs
  const X0 = 95, X1 = 117, Y0 = 28, Y1 = 94, ZB = 25, ZF = 17, zt = (x) => lerp(ZB, ZF, (x - X0) / (X1 - X0));
  box(g, X0 + 3, Y0 + 5, X1 - 5, Y1 - 5, 0, 14, 1.4);
  path(g, "sil", rodD([Y0, Y1].flatMap((y) => [[X0, y, ZB], [X0, y, 14], [X1, y, 14], [X1, y, ZF]]), 1));
  const on = K.on = (x, y) => [x, y, zt(x) + 0.9];
  path(g, "nf lo", faceD([on(X0 + 1, Y0 + 1), on(X1 - 1, Y0 + 1), on(X1 - 1, Y1 - 1), on(X0 + 1, Y1 - 1)], 1));
  path(g, "nf lo", lineD(on(X0 + 8.5, Y0 + 3), on(X0 + 8.5, Y1 - 3)));
  for (let i = 0; i < 6; i++) {
    const y = Y0 + 8 + i * 10;
    path(g, "nf lo", lineD(on(104.5, y), on(115, y)));
    arms[i].cap = path(g, ""); arms[i].fy = y;
    path(g, "nf", poly(circ(1.6, 14).map((q) => P(...on(99.3 + q.u, y + q.v)))));
  }
  stool(129, 62, 7.5, 12);

  const B = register(stage, (dt) => {
    let m = false;
    for (const a of arms) {
      if (stepS(a.sp, dt)) m = true;
      if (Math.abs(a.sp.x - a.last) < 0.02) continue;
      a.last = a.sp.x; draw(a, a.sp.x);
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity;
    for (const a of arms) {
      if (!over) { a.sp.t = REST[a.k]; continue; }
      const d = Math.hypot(a.at[0] - over[0], (a.at[1] - over[1]) * 1.2);
      if (d < bd) { bd = d; near = a.k; }
      a.sp.t = UP - (UP + 4) * Math.max(0.05, Math.exp(-((Math.max(0, d - 14) / wide) ** 2)));
    }
    for (const a of arms) for (const e of [a.boom, a.mic]) e.classList.toggle("hi", a.k === near);
    read.textContent = over ? Math.round(UP - arms[near].sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "radiostudio",
  means: "A radio studio behind glass: the microphone arms near the pointer swing down to the stools, and their faders ride up.",
  rules: [1, 3, 5, 6],
  range: [40, 125, 170],
  tour: [[188, 136], [158, 151], [154, 178], null],
  mount,
});
