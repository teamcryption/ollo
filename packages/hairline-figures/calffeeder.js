/**
 * Calf feeder: a flared milk bucket with a wire bail over its mouth and a
 * rubber teat low on its front. The pointer pulls the teat: the nearer it is,
 * the longer the teat stretches and the further the milk drops in the bucket,
 * on a spring. At rest the bucket is near full, the milk bright.
 * The slider is how much a full pull drinks.
 *
 * The pattern: a continuous pull (terrain's spring); the hit is on the
 * teat's own plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, proj, run, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 28, RT = 38, H = 46, D0 = 4, DMAX = 18, PHI = 1.2, TZ = 9;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const VIEW = [0.612, 0.612, 0.5];

function cyl(P, c, d, r0, r1, len, n = 24) {
  const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const a = ring(0, r0), b = ring(len, r1);
  return { sil: poly(hull(a.concat(b))), crease: poly(d[0] * VIEW[0] + d[1] * VIEW[1] + d[2] * VIEW[2] > 0 ? b : a) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 2.2);
  const tb = [RF * Math.cos(PHI), RF * Math.sin(PHI)];
  fit(C, [[-RT, -RT, H], [RT, RT, H], [RT, -RT, H], [-RT, RT, H], [0, 0, 0], [tb[0] + 22, tb[1] + 22, 0], [0, 0, H + 48]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const top = disc(0, 0, RT, 72), inner = disc(0, 0, RT - 2, 72);
  put(solid(g), { sil: poly(hull(ringAt(P, disc(0, 0, RF, 72), 0).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(inner, front), H)) });
  const rim = ringAt(P, inner, H);
  mk("path", { d: poly(rim), class: "nf lo" }, g);
  const xs = rim.map((p) => p[0]), ys = rim.map((p) => p[1]);
  const ex = (Math.max(...xs) + Math.min(...xs)) / 2, ey = (Math.max(...ys) + Math.min(...ys)) / 2;
  const ea = (Math.max(...xs) - Math.min(...xs)) / 2, eb = (Math.max(...ys) - Math.min(...ys)) / 2;
  const seen = ([sx, sy]) => sy <= ey + eb * Math.sqrt(Math.max(0, 1 - ((sx - ex) / ea) ** 2)) - 0.6;
  function arc(z, r) {
    const pts = ringAt(P, disc(0, 0, r, 72), z), vis = pts.map(seen), n = pts.length;
    if (vis.every(Boolean)) return poly(pts);
    const s = vis.findIndex((v, i) => v && !vis[(i - 1 + n) % n]);
    if (s < 0) return "";
    const out = [];
    for (let i = 0; i < n && vis[(s + i) % n]; i++) out.push(pts[(s + i) % n]);
    return open(out);
  }
  const milk = mk("path", { class: "nf" }, g);
  // the bail: a wire arc over the mouth, hooked in two ears
  const bail = [];
  for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI; bail.push(P(-RT * Math.cos(t) * 0.72, RT * Math.cos(t) * 0.72, H + 46 * Math.sin(t))); }
  mk("path", { d: open(bail), class: "nf" }, g);
  const ear1 = solid(g), ear2 = solid(g);
  put(ear1, cyl(P, [-RT * 0.72, RT * 0.72 - 2, H - 3], [0, 1, 0], 3, 3, 4));
  put(ear2, cyl(P, [RT * 0.72, -RT * 0.72 - 2, H - 3], [0, 1, 0], 3, 3, 4));
  const teat = solid(g), tip = mk("path", { class: "nf" }, g);
  const wall = lerp(RF, RT, TZ / H), base = [wall * Math.cos(PHI), wall * Math.sin(PHI), TZ];
  const dir = [Math.cos(PHI) * 0.95, Math.sin(PHI) * 0.95, -0.3], dn = Math.hypot(...dir);
  const d = spring(D0);
  let last = NaN, over = false;

  function draw() {
    if (d.x === last) return;
    last = d.x;
    milk.setAttribute("d", arc(H - d.x, lerp(RF, RT - 2, (H - d.x) / H)));
    const pull = (d.x - D0) / (DMAX - D0), len = 13 + 10 * pull, u = dir.map((x) => x / dn);
    put(teat, cyl(P, base, u, 7, 2.6, len));
    const e = base.map((x, j) => x + u[j] * (len + 1.4));
    tip.setAttribute("d", poly(hull(circ(1.8, 12).map((q) => P(e[0] + q.u * 0.7, e[1] + q.u * 0.7, e[2] + q.v)))));
  }

  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; d.t = D0; }
    else {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x - base[0] - 12, y - base[1] - 12);
      over = r < 70;
      d.t = over ? D0 + (DMAX - D0) * deep * clamp(1 - r / 70, 0, 1) ** 0.6 : D0;
    }
    milk.classList.toggle("hi", !over);
    teat.sil.classList.toggle("hi", over);
    read.textContent = over ? (4 * (1 - d.t / H)).toFixed(1) + " l" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; }, destroy: bag.dispose };
}

hairline({
  name: "calffeeder",
  means: "A calf's milk bucket with a teat: pull the teat toward the pointer and the milk level drops in the bucket.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[161, 246], [146, 232], [178, 258], null],
  mount,
});
