/**
 * Anniversary dinner: a round pedestal table laid for two, two chairs drawn
 * up behind it, two plates, a tall candle and two wine glasses. The nearer
 * the pointer comes to the table's middle, the further the two glasses tilt
 * toward each other, until their rims touch in a toast. At rest they lean in
 * a little and the right glass is bright. The slider is the deepest tilt.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 32, R = 30, REST = 5;
const GA = [8, -16], GB = [-16, 8];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const BOWL = [[1.4, 11], [5, 14], [6.4, 18], [6, 24.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R, -R, 0], [R, R, 0], [-R, R, 0], [R, -R, 0], [0, -58, 42], [-58, 0, 42]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // two chairs behind the table: back legs, back board, front legs, seat
  const chair = (cx, cy, ax) => {
    const at = (u, v) => (ax ? [cx + v, cy + u] : [cx + u, cy + v]);
    const leg = (u, v, z1) => { const [x, y] = at(u, v); box(x - 1.3, y - 1.3, x + 1.3, y + 1.3, 0, z1, 0.6, 0.3); };
    leg(-8, -7, 18); leg(8, -7, 18);
    const [a0, b0] = at(-9, -9.5), [a1, b1] = at(9, -7);
    box(Math.min(a0, a1), Math.min(b0, b1), Math.max(a0, a1), Math.max(b0, b1), 20, 42, 1.2, 0.6);
    leg(-8, 7, 18); leg(8, 7, 18);
    const [c0, d0] = at(-10, -9), [c1, d1] = at(10, 10);
    box(Math.min(c0, c1), Math.min(d0, d1), Math.max(c0, c1), Math.max(d0, d1), 17, 20, 2, 0.8);
  };
  chair(0, -46, false);
  chair(-46, 0, true);
  put(solid(g), prism(P, front, disc(0, 0, 11, 32), disc(0, 0, 9, 32), 0, 2));
  put(solid(g), prism(P, front, disc(0, 0, 3, 16), disc(0, 0, 2, 16), 2, TZ - 2));
  put(solid(g), prism(P, front, disc(0, 0, R, 48), disc(0, 0, R - 2, 48), TZ - 2, TZ));
  for (const [x, y] of [[-5, -22], [-22, -5]]) {
    put(solid(g), prism(P, front, disc(x, y, 7.5), disc(x, y, 5), TZ, TZ + 1.2));
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, 4.2), TZ + 1.2)) }, g);
  }
  // the candle, in its holder, nearest the viewer
  put(solid(g), prism(P, front, disc(11, 11, 3.2, 20), disc(11, 11, 2.4, 20), TZ, TZ + 2));
  put(solid(g), prism(P, front, disc(11, 11, 1.4, 14), disc(11, 11, 0.8, 14), TZ + 2, TZ + 20));
  mk("path", { class: "nf", d: poly(hull([P(11, 11, TZ + 21), P(11, 11, TZ + 26), ...ringAt(P, disc(11, 11, 1.2, 10), TZ + 22.5)])) }, g);

  const mkG = (base, other) => {
    const d = [other[0] - base[0], other[1] - base[1]], n = Math.hypot(...d);
    const gr = mk("g", {}, g);
    put(solid(gr), prism(P, front, disc(base[0], base[1], 5, 20), disc(base[0], base[1], 3.8, 20), TZ, TZ + 0.8));
    return { base, dx: d[0] / n, dy: d[1] / n, stem: mk("path", { class: "nf" }, gr), bowl: mk("path", { class: "sil" }, gr), rim: mk("path", { class: "nf lo" }, gr) };
  };
  const glasses = [mkG(GA, GB), mkG(GB, GA)];
  function tilt(gl, a) {
    const c = Math.cos(a), s = Math.sin(a), Z = 1;
    const T = (lx, ly, lz) => { const u = lx * c + (lz - Z) * s, w = -lx * s + (lz - Z) * c + Z; return P(gl.base[0] + gl.dx * u - gl.dy * ly, gl.base[1] + gl.dy * u + gl.dx * ly, TZ + w); };
    const ring = (r, z) => { const out = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; out.push(T(r * Math.cos(t), r * Math.sin(t), z)); } return out; };
    gl.stem.setAttribute("d", seg(T(0, 0, 0.8), T(0, 0, 11)));
    gl.bowl.setAttribute("d", poly(hull(BOWL.flatMap(([r, z]) => ring(r, z)))));
    gl.rim.setAttribute("d", poly(ring(5.4, 24.5)));
  }
  const sp = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; glasses.forEach((gl) => tilt(gl, (sp.x * Math.PI) / 180)); }
    return m;
  });
  bag.add(B.unregister);

  let act;
  function set(t, side) {
    const key = t === null ? null : Math.round(t * 20) + side;
    if (key === act) return;
    act = key;
    sp.t = t === null ? REST : REST + (maxT - REST) * t;
    glasses[0].bowl.classList.toggle("hi", t === null || side === 0);
    glasses[1].bowl.classList.toggle("hi", t !== null && side === 1);
    read.textContent = t === null ? "rest" : Math.round(5 + 45 * t) + " yrs";
    B.wake();
  }
  set(null, 0);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ), d = Math.hypot(x, y);
    if (d > R + 8) return set(null, 0);
    set(clamp(1.15 - d / R, 0, 1), x > y ? 0 : 1);
  }
  bag.add(pointer(stage, { move, leave: () => set(null, 0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = v; act = undefined; }, destroy: bag.dispose };
}

hairline({
  name: "anniversarydinner",
  means: "A round table laid for two: the nearer the pointer comes to its middle, the more the two wine glasses tilt in, till they touch.",
  rules: [1, 3, 5, 8],
  range: [14, 25, 27],
  tour: [[200, 142], [232, 152], [172, 134], null],
  mount,
});
