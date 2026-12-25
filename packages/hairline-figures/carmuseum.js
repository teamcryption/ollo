/**
 * Car museum: a spiral display ramp winding one full turn round a round
 * core, a lantern roof on the core, five cars parked along the ramp, all on
 * a round plinth. The pointer's bearing round the museum turns the whole
 * ramp so the featured car swings to face it; the read-out is the turn in
 * degrees. At rest the ramp sits a little turned and the roof lantern is
 * bright.
 *
 * The pattern: a continuous aim (spring on one angle), with paint order
 * re-sorted far to near round the core as it turns.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, DA = (Math.PI * 2) / N, RI = 13, RO = 42, Z0 = 3, RISE = 5.2, TH = 2.4, RC = 28, F = 7;
const CARS = [1, 3, 5, 7, 9], REST = 0.35 - (F + 0.5) * DA;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-52, -52, -3], [52, 52, -3], [52, -52, -3], [-52, 52, -3], [0, 0, 70], [-40, -40, Z0 + N * RISE + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (R, n) => rrect(-R, -R, R, R, R, n);
  put(solid(g), prism(P, front, disc(52, 14), disc(50, 14), -3, 0));
  const back = mk("g", {}, g), coreG = mk("g", {}, g), fore = mk("g", {}, g);
  put(solid(coreG), prism(P, front, circ(12, 24), null, 0, 64));
  const lantern = solid(coreG);
  put(lantern, prism(P, front, disc(15, 8), disc(13.6, 8), 64, 68));

  const plates = [], cars = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g);
    plates.push({ i, grp, under: mk("path", {}, grp), top: mk("path", { class: "sil" }, grp) });
  }
  for (const i of CARS) {
    const grp = mk("g", {}, g);
    cars.push({ i, grp, body: solid(grp), cabin: solid(grp) });
  }
  const turned = (ring, a, cx, cy) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const BODY = rrect(-7.5, -4.5, 7.5, 4.5, 2.2, 4), CAB = rrect(-4.5, -3.6, 2.5, 3.6, 1.8, 4);

  const phi = spring(REST);
  let last = NaN, order = "";
  function draw(p) {
    if (p === last) return;
    last = p;
    const items = [];
    plates.forEach((pl) => {
      const a0 = p + pl.i * DA, zb = Z0 + pl.i * RISE, top = [], low = [];
      for (let s = 0; s <= 8; s++) { const a = a0 + (DA * s) / 8, z = zb + (RISE * s) / 8; top.push(P(RO * Math.cos(a), RO * Math.sin(a), z)); low.push(P(RO * Math.cos(a), RO * Math.sin(a), z - TH)); }
      for (let s = 8; s >= 0; s--) { const a = a0 + (DA * s) / 8, z = zb + (RISE * s) / 8; top.push(P(RI * Math.cos(a), RI * Math.sin(a), z)); low.push(P(RI * Math.cos(a), RI * Math.sin(a), z - TH)); }
      pl.top.setAttribute("d", poly(top));
      pl.under.setAttribute("d", poly(low));
      const am = a0 + DA / 2;
      items.push({ el: pl.grp, z: 27 * (Math.cos(am) + Math.sin(am)), f: Math.cos(am) + Math.sin(am) > 0.2 });
    });
    cars.forEach((c) => {
      const am = p + (c.i + 0.5) * DA, cx = RC * Math.cos(am), cy = RC * Math.sin(am), z = Z0 + (c.i + 0.5) * RISE - 1;
      put(c.body, prism(P, front, turned(BODY, am + Math.PI / 2, cx, cy), null, z, z + 4.5));
      put(c.cabin, prism(P, front, turned(CAB, am + Math.PI / 2, cx, cy), null, z + 4.5, z + 8));
      items.push({ el: c.grp, z: RC * (Math.cos(am) + Math.sin(am)) + 3, f: Math.cos(am) + Math.sin(am) > 0.2 });
    });
    items.sort((a, b) => a.z - b.z);
    const key = items.map((it) => (it.f ? "f" : "b")).join("") + items.map((it) => it.z).join();
    if (key !== order) { order = key; for (const it of items) (it.f ? fore : back).appendChild(it.el); }
  }
  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(phi.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  const feat = cars.find((c) => c.i === F);
  let on = null;
  function aim(ang) {
    const live = ang !== null;
    if (live !== on) { on = live; lantern.sil.classList.toggle("hi", !live); feat.body.sil.classList.toggle("hi", live); feat.cabin.sil.classList.toggle("hi", live); }
    let t = REST;
    if (live) {
      let d = ang - (F + 0.5) * DA - REST;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      t = REST + d * reach;
    }
    phi.t = t;
    const deg = Math.round(((((t - REST) * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = live ? deg + "°" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 25);
    if (Math.hypot(x, y) > 62) return aim(null);
    aim(Math.atan2(y, x));
  }
  aim(null);
  bag.add(pointer(stage, { move, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "carmuseum",
  means: "A car museum's spiral display ramp round a core: the ramp turns so the featured car swings round to face the pointer.",
  rules: [1, 3, 5, 6],
  range: [0.3, 0.65, 1],
  tour: [[100, 172], [200, 235], [322, 167], null],
  mount,
});
