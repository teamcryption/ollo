/**
 * Flower kiosk: a round street kiosk under a scalloped awning, with buckets
 * of flowers standing on three round steps about it. Each bucket holds three
 * stems. The pointer opens the blooms: those in the bucket nearest it open
 * wide, and the rest open less the farther off they stand. At rest the
 * flowers on one side are half out, one bucket bright, and the others are in
 * bud. The slider is how far the opening reaches.
 *
 * The pattern: a falloff over a field (terrain's spring, on an openness per
 * bucket); the hit is against each bucket's resting place, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, run, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.12, STEPS = [[60, -5, 0], [43, 0, 10], [28, 10, 21]];
const RINGS = [{ r: 51.5, n: 11, z: 0, a: 45 }, { r: 35.5, n: 8, z: 10, a: 22 }, { r: 21.5, n: 5, z: 21, a: 45 }];
const FAV = 45, RIM = 43, ZR = 80, ZA = 102, GORES = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, S), g = mk("g", {}, svg);
  fit(C, [[-43, 43, 0], [43, -43, 0], [43, 43, -5], [0, 0, ZA + 8]], 200, 163);
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 64) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const pol = (r, a, z) => P(r * Math.cos(a), r * Math.sin(a), z);

  for (const [r, z0, z1] of STEPS) cyl(0, 0, r, z0, z1, 1.6);
  cyl(0, 0, 13, 21, ZR, 1);
  for (let i = -2; i <= 2; i++) line(g, seg(pol(13, Math.PI / 4 + i * 0.5, 23), pol(13, Math.PI / 4 + i * 0.5, ZR)));

  const pots = [];
  RINGS.forEach((q, s) => { for (let i = 0; i < q.n; i++) { const a = (q.a + i * 360 / q.n) * Math.PI / 180, d = Math.cos(a - Math.PI / 4); if (d > [-0.6, -0.5, -0.1][s]) pots.push({ s, a, d, x: q.r * Math.cos(a), y: q.r * Math.sin(a), z: q.z }); } });
  pots.sort((p, q) => q.s === p.s ? p.d - q.d : p.d * RINGS[p.s].r - q.d * RINGS[q.s].r);
  const base = P(0, 0, 0);
  pots.forEach((b, k) => {
    const h = mk("g", {}, g), c = P(b.x, b.y, b.z + 11);
    b.at = [c[0], c[1] - 10];
    const heads = [[-9, -12 - (k % 3)], [9, -13 + (k % 2) * 2], [0, -20 - (k % 2) * 2]];
    // the stems and two leaves, then the bucket, then the heads
    line(h, heads.map(([u, v]) => seg([c[0] + u * 0.25, c[1]], [c[0] + u, c[1] + v])).join(""), "nf");
    for (const e of [-1, 1]) line(h, poly(fillet([[c[0] + e * 2, c[1] + 1], [c[0] + e * 9, c[1] - 2], [c[0] + e * 12.5, c[1] - 7], [c[0] + e * 5, c[1] - 7]], [1, 4, 0.8, 4], 3)), "");
    const foot = disc(b.x, b.y, 4.2, 24), top = disc(b.x, b.y, 6, 28);
    b.sil = line(h, poly(hull(ringAt(P, foot, b.z).concat(ringAt(P, top, b.z + 11)))), "sil");
    line(h, open(ringAt(P, run(disc(b.x, b.y, 5.8, 28), front), b.z + 8.8)));
    b.heads = heads.map(([u, v], i) => ({ c: [c[0] + u, c[1] + v], lobes: 5 + (b.s + k) % 3, turn: i * 0.7 + k, out: line(h, "", "sil"), eye: line(h, "") }));
    b.rest = clamp(1.05 - Math.hypot(b.at[0] - 152, b.at[1] - 225) / 95, 0.06, 1);
    b.sp = spring(b.rest); b.last = NaN;
  });
  let fav = 0;
  pots.forEach((b, k) => { if (b.rest > pots[fav].rest) fav = k; });

  // the awning: a cone of gores, and its scalloped valance round the front
  const ribs = [...Array(GORES)].map((_, i) => (i / GORES) * Math.PI * 2);
  line(g, poly(hull(disc(0, 0, RIM).map((q) => P(q.u, q.v, ZR)).concat(disc(0, 0, 2, 12).map((q) => P(q.u, q.v, ZA))))), "sil");
  for (const a of ribs) line(g, seg(pol(2, a, ZA), pol(RIM, a, ZR)));
  const A0 = -Math.PI / 4, HALF = GORES / 2, rim = [...Array(41)].map((_, i) => pol(RIM, A0 + Math.PI * i / 40, ZR));
  const scal = [...Array(HALF * 8 + 1)].map((_, i) => { const t = (i % 8) / 8; return pol(RIM + 0.6, A0 + Math.PI * (1 - i / (HALF * 8)), ZR - 4 - 4.6 * Math.sin(Math.PI * t)); });
  line(g, poly(rim.concat(scal)), "sil");
  for (let i = 1; i < HALF; i++) line(g, seg(pol(RIM, A0 + Math.PI * i / HALF, ZR), pol(RIM, A0 + Math.PI * i / HALF, ZR - 4)));
  const tip = P(0, 0, ZA + 2);
  line(g, poly(circ(5, 24).map((q) => [tip[0] + q.u, tip[1] + q.v])), "sil");

  function draw(b, t) {
    if (Math.abs(t - b.last) < 0.002) return;
    b.last = t;
    for (const f of b.heads) {
      const R = lerp(3, 9.6, t), pts = [];
      for (let i = 0; i < 60; i++) {
        const a = i / 60 * Math.PI * 2, s = Math.sin(a), bud = [Math.cos(a) * 2.9 * (1 - 0.35 * Math.max(0, -s)), s * 5];
        const r = R * (0.62 + 0.38 * Math.sqrt(Math.abs(Math.cos((a * f.lobes) / 2 + f.turn))));
        pts.push([f.c[0] + lerp(bud[0], r * Math.cos(a), t), f.c[1] + lerp(bud[1], r * s * 0.9, t)]);
      }
      f.out.setAttribute("d", poly(pts));
      f.eye.setAttribute("d", poly(circ(0.6 + 2.4 * t, 18).map((q) => [f.c[0] + q.u, f.c[1] + q.v * 0.9])));
    }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of pots) { if (stepS(b.sp, dt)) m = true; draw(b, b.sp.x); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let near = -1, bd = 70, n = 0;
    if (p) pots.forEach((b, k) => { const d = Math.hypot(b.at[0] - p[0], b.at[1] - p[1]); if (d < bd) { bd = d; near = k; } });
    pots.forEach((b, k) => {
      const d = near < 0 ? 0 : Math.hypot(b.at[0] - pots[near].at[0], b.at[1] - pots[near].at[1]);
      b.sp.t = near < 0 ? b.rest : clamp(1.15 - d / reach, 0.06, 1);
      if (b.sp.t > 0.5) n += 3;
      const on = k === (near < 0 ? fav : near);
      for (const e of [b.sil, ...b.heads.map((f) => f.out)]) e.classList.toggle("hi", on);
    });
    read.textContent = near < 0 ? "rest" : n + " blooms";
    B.wake();
  }
  for (const b of pots) draw(b, b.rest);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "flowershopstall",
  means: "A round flower kiosk: the buds in the bucket under the pointer open wide, and those farther off open less.",
  rules: [1, 3, 5, 8],
  range: [60, 110, 190],
  tour: [[270, 200], [200, 240], [130, 190], null],
  mount,
});
