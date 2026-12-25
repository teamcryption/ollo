/**
 * Database cluster: a leader, a tall cylinder of discs on its plinth, and
 * three follower databases linked to it along the floor. The pointer picks a
 * database: the leader's discs part, and the copies it lacks travel out along
 * the link, one after another, and stack up with gaps between them; the other
 * followers open a little. At rest the followers are part filled, and the
 * leader's top disc is bright. The slider is the stagger.
 *
 * The pattern: one of many, picked by the resting middles; a copy is
 * painted over the leader it leaves and the stack it lands on.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SLOTS = 4, H = 8.5, R = 14, LR = 19, LZ = 9, PAD = 2, HAVE = [3, 2, 3];
const AT = [[0, 72], [56, 56], [72, 0]];
const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-22, 92, -4], [76, 76, -4], [92, -22, -4], [0, 0, LZ + SLOTS * H + 22], [-22, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cyl = (s, x, y, r, z0, z1) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - 1.6), z0, z1));
  const base = solid(g), o = rrect(-24, -24, 94, 94, 24, 14), i = rrect(-22, -22, 92, 92, 22, 14);
  put(base, prism(P, front, o, i, -4, 0));
  // the links, a pair of rails from the leader to each follower
  const links = AT.map(([x, y]) => {
    const l = Math.hypot(x, y), nx = (-y / l) * 2, ny = (x / l) * 2;
    return mk("path", { class: "nf lo", d: seg(P(nx, ny, 0), P(x + nx, y + ny, 0)) + seg(P(-nx, -ny, 0), P(x - nx, y - ny, 0)) }, g);
  });
  cyl(solid(g), 0, 0, LR + 4, 0, LZ);
  AT.forEach(([x, y]) => cyl(solid(g), x, y, R + 3, 0, PAD));

  const world = mk("g", {}, g), discs = [];
  const add = (f, k, home) => {
    const s = solid(world);
    const lamp = mk("path", { class: "nf lo" }, s.g);
    discs.push({ f, k, s, lamp, t: tween(home ? 1 : 0), gap: tween(0), key: "", depth: 0 });
  };
  for (let k = 0; k < SLOTS; k++) add(-1, k, true);
  AT.forEach((_, f) => { for (let k = 0; k < SLOTS; k++) add(f, k, k < HAVE[f]); });
  const lead = tween(0);

  function draw(d, now) {
    const t = d.f < 0 ? 1 : tval(d.t, now), gp = tval(d.f < 0 ? lead : d.gap, now), lg = tval(lead, now), key = t + "," + gp + (t < 1 ? "," + lg : "");
    if (key === d.key) return;
    d.key = key;
    const [x1, y1] = d.f < 0 ? [0, 0] : AT[d.f];
    const zh = (d.f < 0 ? LZ : PAD) + d.k * (H + gp), zs = LZ + SLOTS * H + (SLOTS - 1) * lg + Math.max(0, d.k - (HAVE[d.f] || 0)) * (H + 1);
    // a copy grows out of the leader's top, clears its rim, then comes down on its slot
    const s = clamp((t - 0.15) / 0.85, 0, 1), w = clamp((s - 0.4) / 0.6, 0, 1), h = H * clamp(t / 0.15, 0.05, 1);
    const x = x1 * s, y = y1 * s, z = zs + (zh - zs) * w * w * (3 - 2 * w), r = d.f < 0 ? LR : R;
    // a copy not yet made is not in the drawing
    d.home = d.f >= 0 && t < 0.02;
    cyl(d.s, x, y, r, z, z + h);
    // two lamps and a slot round its near side
    const on = (a, e) => P(x + r * Math.cos(a), y + r * Math.sin(a), z + (e * h) / H), arc = [];
    for (let j = 0; j < 8; j++) arc.push(seg(on(0.95 + j * 0.06, H / 2 - 0.6), on(1.01 + j * 0.06, H / 2 - 0.6)));
    d.lamp.setAttribute("d", arc.join("") + seg(on(0.62, H / 2 - 0.6), on(0.68, H / 2 - 0.6)) + seg(on(0.44, H / 2 - 0.6), on(0.5, H / 2 - 0.6)));
    d.depth = x1 + y1 + d.k * 0.01;
  }
  let order = "";
  const B = register(stage, (_dt, now) => {
    let m = !tdone(lead, now);
    for (const d of discs) { draw(d, now); if (!tdone(d.t, now) || !tdone(d.gap, now)) m = true; }
    const by = discs.filter((d) => !d.home).sort((a, b) => a.depth - b.depth), k = by.map((d) => discs.indexOf(d)).join();
    if (k !== order) { order = k; world.replaceChildren(...by.map((d) => d.s.g)); }
    return m;
  });
  bag.add(B.unregister);

  const mids = [P(0, 0, LZ + 2 * H), ...AT.map(([x, y]) => P(x, y, PAD + 1.5 * H))];
  function hit([sx, sy]) {
    let best = -2, bd = 62;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 1.1); if (d < bd) { bd = d; best = k - 1; } });
    return best;
  }
  let act = -3;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    let copies = 0;
    tset(lead, a === -2 ? 0 : a === -1 ? 5 : 3.5, now, 0);
    for (const d of discs) {
      const own = d.f === a && a >= 0;
      if (d.f >= 0) {
        // the chosen one fills up; from the leader, every follower does
        const home = d.k < HAVE[d.f] || own || a === -1;
        if (home && a !== -2 && (own || a === -1)) copies++;
        const wait = a === -2 ? 0 : (d.f - Math.max(a, 0)) ? Math.abs(d.f - Math.max(a, 0)) * stag : Math.max(0, d.k - HAVE[d.f]) * stag * 2;
        tset(d.t, home ? 1 : 0, now, wait);
        tset(d.gap, a === -2 ? 0 : own ? 4.5 : 1.6, now, wait);
      }
      d.s.sil.classList.toggle("hi", a === -2 ? d.f < 0 && d.k === SLOTS - 1 : d.f === a);
    }
    links.forEach((l, f) => l.classList.toggle("lo", !(a === f || a === -1)));
    read.textContent = a === -2 ? "rest" : copies + " copies";
    B.wake();
  }
  setActive(-2);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-2) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "databasecluster",
  means: "A database cluster: the leader's discs part, and copies travel along the link to fill the database under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 110],
  tour: [[101, 189], [200, 217], [200, 123], null],
  mount,
});
