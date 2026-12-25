/**
 * Solar system room: a museum model on four stepped rings, the sun on a
 * column at the top and one planet on a post standing on each step, each in
 * its own groove. The pointer's bearing is the date: every planet travels
 * round its step on one spring, the inner ones farther than the outer, and
 * the planet whose step is under the pointer is bright. At rest they stand
 * spread round the sun, the ringed one bright. The slider is how far the
 * outer planets lag behind.
 *
 * The pattern: a continuous turn (officechairs' spring, on one angle); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const STEPS = [78, 61, 44, 28], RISE = 5, SUN = 13, SUNZ = 52;
// from the inner step out: orbit radius, planet radius, post height, rest bearing
const PLANETS = [
  { o: 22, r: 3.6, h: 9, a: 118 },
  { o: 36, r: 6, h: 13, a: 10 },
  { o: 52.5, r: 7.4, h: 16, a: 78, ring: true },
  { o: 69.5, r: 9, h: 17, a: -58, band: true },
];
const FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lag = value;
  const C = Cam(45, 0.5, 1.98);
  const ext = [[0, 0, SUNZ + SUN * 1.2]];
  for (let k = 0; k < 12; k++) ext.push([78 * Math.cos(rad(k * 30)), 78 * Math.sin(rad(k * 30)), 0], [80 * Math.cos(rad(k * 30)), 80 * Math.sin(rad(k * 30)), 34]);
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ball = (c, r, a0 = 0, a1 = 360, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const t = rad(a0 + ((a1 - a0) * i) / n); return [c[0] + r * C.S * Math.cos(t), c[1] + r * C.S * Math.sin(t)]; });
  const oval = (c, r, k, a0, a1, tilt = 0) => Array.from({ length: 33 }, (_, i) => {
    const t = rad(a0 + ((a1 - a0) * i) / 32), x = r * C.S * Math.cos(t), y = r * C.S * k * Math.sin(t), q = rad(tilt);
    return [c[0] + x * Math.cos(q) - y * Math.sin(q), c[1] + x * Math.sin(q) + y * Math.cos(q)];
  });

  // the stepped rings, the groove of each planet cut in its step
  STEPS.forEach((R, k) => {
    put(solid(g), prism(P, front, circ(R, 80), circ(R - 1.6, 80), k * RISE, (k + 1) * RISE));
    mk("path", { class: "nf lo", d: poly(ringAt(P, circ(PLANETS[3 - k].o, 72), (k + 1) * RISE)) }, g);
  });

  // the sun on its column, with a collar of short rays round its waist
  const sun = { g: mk("g", {}, g), depth: 0 };
  put(solid(sun.g), prism(P, front, circ(8, 40), circ(6.8, 40), 20, 23));
  put(solid(sun.g), prism(P, front, circ(2.4, 24), null, 23, SUNZ - SUN + 2));
  const sc = P(0, 0, SUNZ);
  mk("path", { class: "nf", d: Array.from({ length: 16 }, (_, i) => {
    const t = rad(i * 22.5), q = (r) => [sc[0] + r * C.S * Math.cos(t), sc[1] + r * C.S * Math.sin(t)];
    return open([q(SUN + 2.4), q(SUN + (i % 2 ? 4.4 : 6.6))]);
  }).join("") }, sun.g);
  mk("path", { class: "sil", d: poly(ball(sc, SUN)) }, sun.g);
  mk("path", { class: "nf lo", d: open(ball(sc, SUN - 2.4, 190, 285, 16)) }, sun.g);

  const all = PLANETS.map((p, k) => {
    const grp = mk("g", {}, g), z = (4 - k) * RISE;
    return { ...p, k, z, g: grp, foot: solid(grp), post: solid(grp), far: mk("path", { class: "nf" }, grp), body: mk("path", { class: "sil" }, grp), mark: mk("path", { class: "nf lo" }, grp), near: mk("path", { class: "nf" }, grp) };
  });
  const sp = spring(0);
  let last = "", order = "";
  const speed = (p) => Math.pow(PLANETS[0].o / p.o, lag);

  function draw() {
    const key = sp.x.toFixed(4) + "|" + lag;
    if (key === last) return;
    last = key;
    for (const p of all) {
      const a = rad(p.a) + sp.x * speed(p), x = p.o * Math.cos(a), y = p.o * Math.sin(a);
      const at = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
      p.depth = x + y;
      put(p.foot, prism(P, front, at(3.4), null, p.z, p.z + 1.4));
      put(p.post, prism(P, front, at(0.9), null, p.z + 1.4, p.z + p.h));
      const c = P(x, y, p.z + p.h + p.r * 0.9);
      p.body.setAttribute("d", poly(ball(c, p.r)));
      if (p.ring) {
        p.far.setAttribute("d", open(oval(c, p.r * 1.9, 0.34, 180, 360, -16)));
        p.near.setAttribute("d", open(oval(c, p.r * 1.9, 0.34, 0, 180, -16)) + open(oval(c, p.r * 1.45, 0.3, 14, 166, -16)));
      } else if (p.band) p.mark.setAttribute("d", open(oval([c[0], c[1] - 4], p.r * 0.95, 0.34, 8, 172)) + open(oval([c[0], c[1] + 2], p.r * 0.97, 0.34, 8, 172)));
      else p.mark.setAttribute("d", open(ball(c, p.r - 1.6, 190, 280, 12)));
    }
    const near = [...all, sun].sort((p, q) => p.depth - q.depth), o = near.map((p) => p.k ?? "s").join("");
    if (o !== order) { order = o; for (const p of near) g.append(p.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function go(at) {
    let pick = FAV;
    if (at) {
      const r = Math.hypot(at[0], at[1]), d = Math.atan2(at[1], at[0]) - rad(PLANETS[FAV].a);
      if (r > 3) sp.t += d - sp.t - Math.PI * 2 * Math.round((d - sp.t) / (Math.PI * 2));
      all.forEach((p) => { if (Math.abs(p.o - r) < Math.abs(all[pick].o - r)) pick = p.k; });
    } else sp.t = 0;
    for (const p of all) for (const el of [p.body, p.ring ? p.near : p.body]) el.classList.toggle("hi", p.k === pick);
    const turn = sp.t / (Math.PI * 2);
    read.textContent = at ? Math.round((turn - Math.floor(turn)) * 365) + " days" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 10); go(Math.hypot(q[0], q[1]) > 98 ? null : q); },
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  go(null);
  return { set: (v) => { lag = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "solarsystemroom",
  means: "A solar system model on stepped rings: the pointer turns the date, and the planets travel round the sun, the inner ones faster.",
  rules: [1, 3, 5, 8],
  range: [0.1, 0.5, 1],
  tour: [[110, 190], [200, 120], [300, 190], null],
  mount,
});
