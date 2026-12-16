/**
 * Watch cleaning machine: four jars round a square base, a column in the
 * middle, and an arm from the column's head that carries a mesh basket. The
 * pointer picks a jar: the arm swings the basket to it, lifting it clear of
 * the rims on the way and setting it down over the jar's mouth. At rest the
 * basket hangs over the first jar, and that jar is bright. The slider is how
 * high the basket lifts between jars.
 *
 * The pattern: a discrete choice (a 700ms tween on the arm's angle); the hit
 * is on the base's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, unproj, tween, tset, tval, tdone,
  circ, disposer, mk, pointer, put, register, solid,
} = HL;

const RJ = 31, ZT = 10, ZJ = 32, ZH = 70, ZA = 66, LOW = 35, HB = 10, N = 4;
const ANG = Array.from({ length: N }, (_, k) => Math.PI / 4 + (k * Math.PI) / 2);
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let up = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-48, -48, 0], [48, 48, 0], [48, -48, 0], [-48, 48, 0], [0, 0, ZH + 2], [-RJ, 0, ZA], [0, -RJ, ZA]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-46, -46, 46, 46, 10, 2);
  put(solid(g), prism(P, front, br, bi, 0, ZT));
  const jars = ANG.map((a, k) => ({ k, a, x: RJ * Math.cos(a), y: RJ * Math.sin(a) }));
  const mkJar = (j) => { j.s = solid(g); put(j.s, prism(P, front, disc(j.x, j.y, 11), disc(j.x, j.y, 9.8), ZT, ZJ)); };
  const far = jars.filter((j) => j.x + j.y < 0), near = jars.filter((j) => j.x + j.y >= 0);
  far.forEach(mkJar);
  const col = mk("g", {}, g);
  put(solid(col), prism(P, front, disc(0, 0, 3, 24), null, ZT, ZH - 6));
  put(solid(col), prism(P, front, disc(0, 0, 6, 32), disc(0, 0, 5, 32), ZH - 6, ZH));
  near.forEach(mkJar);
  // the basket: its arm, hanger, and a mesh body with one band
  const bk = mk("g", {}, g);
  const arm = mk("path", { class: "nf sil" }, bk), hang = mk("path", { class: "nf lo" }, bk);
  const body = solid(bk), band = mk("path", { class: "nf lo" }, bk);

  const tw = tween(ANG[0]);
  let goal = ANG[0], from = ANG[0], last = NaN, isFar = null, chosen = null;

  function draw(now) {
    const a = tval(tw, now), lift = clamp(Math.min(Math.abs(a - from), Math.abs(goal - a)) / (Math.PI / 7), 0, 1);
    const z = LOW + 16 * up * lift, key = a.toFixed(4) + z.toFixed(2);
    if (key === last) return;
    last = key;
    const bx = RJ * Math.cos(a), by = RJ * Math.sin(a), c = Math.cos(a), s = Math.sin(a);
    arm.setAttribute("d", open([P(5 * c, 5 * s, ZA), P(bx, by, ZA)]) + open([P(5 * c, 5 * s, ZA - 2), P(bx, by, ZA - 2)]));
    hang.setAttribute("d", open([P(bx, by, ZA - 2), P(bx, by, z + HB)]));
    put(body, prism(P, front, disc(bx, by, 7, 32), disc(bx, by, 6, 32), z, z + HB));
    band.setAttribute("d", open(disc(bx, by, 7, 32).filter((q) => q.nu + q.nv > -0.2).map((q) => P(q.u, q.v, z + HB / 2))));
    const f = bx + by < -4;
    if (f !== isFar) { isFar = f; if (f) col.before(bk); else g.appendChild(bk); }
  }

  const B = register(stage, (dt, now) => { draw(now); return !tdone(tw, now); });
  bag.add(B.unregister);

  function choose(j) {
    const now = performance.now();
    const k = j ? j.k : 0;
    const target = goal + wrap(ANG[k] - goal);
    if (target !== goal) { if (tdone(tw, now)) from = tval(tw, now); goal = target; tset(tw, goal, now, 0); }
    chosen = j;
    jars.forEach((q) => q.s.sil.classList.toggle("hi", q.k === k));
    read.textContent = j ? "jar " + (k + 1) : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZJ);
      let best = null, bd = 20;
      for (const j of jars) { const d = Math.hypot(x - j.x, y - j.y); if (d < bd) { bd = d; best = j; } }
      if (best !== chosen) choose(best);
    },
    leave: () => choose(null),
  }));
  bag.add(() => svg.replaceChildren());
  choose(null);
  draw(performance.now());
  return { set: (v) => { up = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "watchcleaningmachine",
  means: "A watch cleaning machine: the pointer picks a jar, and the arm lifts the basket out and swings it over to that jar.",
  rules: [1, 2, 5, 8],
  range: [0.3, 1, 1],
  tour: [[122, 139], [200, 101], [278, 139], null],
  mount,
});
