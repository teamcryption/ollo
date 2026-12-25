/**
 * Summit goal: a snow-capped mountain with a path of steps that zigzags up to
 * a flag on its top, and a climber on the path. The pointer's height sets how
 * far the path is built: the steps below it stand out of the rock, one after
 * another, and the climber goes up with them. At rest the climber is part of
 * the way and the flag is bright. The slider is how far a step stands out.
 *
 * The pattern: one continuous value, read from the pointer's height.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 150, M = 70, R = 66, H = 120, N = 34, REST = 0.28, TMAX = 0.8;
const PROF = [1, 0.77, 0.55, 0.37, 0.2, 0.03];
const rad = (t) => { const i = Math.min(4, Math.floor(t * 5)); return R * lerp(PROF[i], PROF[i + 1], t * 5 - i); };
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[8, 8, -8], [W - 8, W - 8, -8], [W, 0, -8], [0, W, -8], [M, M, H + 32]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(0, 0, W, W, 40, 14), rrect(2, 2, W - 2, W - 2, 38, 14), -8, 0));
  /** A point on the rock: deg round from the +x axis, t up the side. */
  const rock = (deg, t, k = 1) => { const a = (deg * Math.PI) / 180, r = rad(t) * k; return [M + r * Math.cos(a), M + r * Math.sin(a), H * t]; };
  const at = (deg, t, k) => P(...rock(deg, t, k));

  // the flag stands behind the top of the rock
  const tip = P(M, M, H), pole = 34;
  path(`M${tip[0]} ${tip[1] + 2}V${tip[1] - pole}`, "nf");
  const flag = path(`M${tip[0]} ${tip[1] - pole}q8 -4 15 0t15 0v17q-8 4 -15 0t-15 0Z`, "sil hi");
  // the rock: its sides are uneven, its foot is round
  const J = [1, 1.02, 0.93, 1.05, 0.92, 1.07, 0.9, 1.1, 0.9, 1], side = (deg, o) => J.map((_, i) => at(deg, i / 10, J[(i * o) % 10]));
  const foot = Array.from({ length: 23 }, (_, i) => at(-45 + (i / 22) * 180, 0, 1 + 0.03 * Math.cos(i * 1.7)));
  path(poly([...foot, ...side(135, 1), tip, ...side(-45, 3).reverse()]), "sil");
  const snow = [[-45, 0.66], [-28, 0.56], [-8, 0.68], [12, 0.52], [30, 0.66], [48, 0.54], [66, 0.67], [86, 0.53], [104, 0.66], [122, 0.57], [135, 0.67]];
  path(open(snow.map(([a, t]) => at(a, t))), "nf");
  for (const [a, b, t, u] of [[-22, -26, 0.12, 0.3], [-30, -24, 0.36, 0.48], [112, 118, 0.14, 0.32], [122, 114, 0.36, 0.48], [20, 14, 0.76, 0.9], [76, 70, 0.72, 0.86]]) path(open([at(a, t), at((a + b) / 2 + 4, (t + u) / 2), at(b, u)]), "nf lo");

  // the path: legs that cross the near side and turn; painted leg by leg from the top, the far steps first
  const spot = (s) => { const f = (s * 3) % 2, z = f < 1 ? f : 2 - f; return rock(lerp(-6, 96, z), 0.02 + TMAX * s, 1.02); };
  const steps = [];
  const order = Array.from({ length: N }, (_, i) => { const s = i / (N - 1), [x, y] = spot(s); return { i, s, leg: Math.min(2, Math.floor(s * 3)), d: x + y }; }).sort((a, b) => b.leg - a.leg || a.d - b.d);
  for (const { i, s } of order) {
    const [x, y, z] = spot(s), w = lerp(6, 3.8, s);
    steps[i] = { s, z, so: solid(g), r: rings(x - w, y - w, x + w, y + w, 2, 1), last: NaN };
  }
  function pine(x, y, h) {
    const [a, b] = P(x, y, 0), w = h * 0.3;
    path(`M${a - 1.3} ${b}V${b - h * 0.3}h2.6V${b}Z`, "");
    for (const [z, k] of [[0.2, 1], [0.46, 0.72]]) path(poly(fillet([[a - w * k, b - h * z], [a + w * k, b - h * z], [a, b - h * (z + 0.52)]], [2, 2, 1.5], 3)), "sil");
  }
  pine(126, 16, 24); pine(138, 28, 31); pine(44, 139, 32); pine(60, 143, 23);
  const body = path("", "sil"), head = path("", "sil");

  let last = NaN;
  const rise = (st, v) => lerp(1, out, clamp((v - st.s) * 12 + 1, 0, 1));
  function draw(v) {
    if (Math.abs(v - last) < 0.0005) return;
    last = v;
    for (const st of steps) {
      const h = rise(st, v);
      if (h === st.last) continue;
      st.last = h;
      put(st.so, prism(P, front, st.r[0], st.r[1], st.z - h * 0.35, st.z + h * 0.65));
    }
    const q = v * (N - 1), i = clamp(Math.floor(q), 0, N - 2), f = clamp(q - i, 0, 1), a = spot(i / (N - 1)), b = spot((i + 1) / (N - 1));
    const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = lerp(a[2], b[2], f) + out * 0.65, hd = P(x, y, z + 18.5);
    body.setAttribute("d", poly(hull(ringAt(P, disc(x, y, 4.4), z).concat(ringAt(P, disc(x, y, 2.4), z + 13)))));
    head.setAttribute("d", poly(Array.from({ length: 24 }, (_, k) => [hd[0] + 5.2 * Math.cos(k * Math.PI / 12), hd[1] + 5.2 * Math.sin(k * Math.PI / 12)])));
  }
  const sp = spring(REST), B = register(stage, (dt) => { const on = stepS(sp, dt); draw(sp.x); return on; });
  bag.add(B.unregister);
  const lo = P(...spot(0))[1], hi = P(...spot(1))[1];
  function set(p) {
    const v = p ? clamp((lo - p[1]) / (lo - hi), 0, 1) : REST;
    sp.t = v;
    flag.classList.toggle("hi", !p);
    for (const el of [body, head]) el.classList.toggle("hi", !!p);
    read.textContent = p ? Math.round(v * 40) * 100 + " m" : "rest";
    B.wake();
  }
  set(null);
  draw(REST);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { out = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "summitgoal",
  means: "A mountain path up to a flag: the pointer's height sets how far the steps are built, and the climber goes up with them.",
  rules: [1, 3, 5, 6],
  range: [5, 8, 11],
  tour: [[200, 220], [200, 160], [200, 100], null],
  mount,
});
