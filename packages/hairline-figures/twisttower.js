/**
 * Twisting tower: fourteen square floor plates stacked round a glazed core on
 * a plaza, each turned a little past the one below. The pointer moves across
 * to wring the tower: every plate has its own spring, softer the higher it
 * is, so the twist climbs the building. At rest it is turned part way with
 * one plate bright. The slider is how far it can twist.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle per plate);
 * the hit is the pointer's screen place, against plates at rest heights.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 14, H = 8.2, BZ = 4, R = 23, PL = 37, REST = 62, FAV = 9;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.82);
  const TOP = BZ + N * H;
  fit(C, [[PL, PL, 0], [-PL, PL, 0], [PL, -PL, 0], [0, 0, TOP + 16]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sq = (h, r, b) => rings(-h, -h, h, h, r, b);
  put(solid(g), prism(P, front, ...sq(PL, 6, 1.8), 0, 2));
  put(solid(g), prism(P, front, ...sq(29, 4, 1.4), 2, BZ));
  const [plate, plateIn] = sq(R, 4, 1.6), [wall] = sq(R - 4.5, 2, 1);

  const floors = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g);
    const k = (100 / (1 + i * 0.05));
    floors.push({ i, wall: solid(grp), mull: mk("path", { class: "nf lo" }, grp), slab: solid(grp), sp: spring(0, { k, c: 1.8 * Math.sqrt(k) }), last: NaN });
  }
  const crown = solid(g);
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, circ(1.6, 16), TOP + 5), P(0, 0, TOP + 17)])) }, g);

  function draw(f) {
    const a = f.sp.x;
    if (a === f.last) return;
    f.last = a;
    const z = BZ + f.i * H, r = rad(a), w = turn(wall, r), h = R - 4.5;
    put(f.wall, prism(P, front, w, null, z, z + H - 2.2));
    f.wall.sil.setAttribute("class", "lo");
    let d = "";
    for (let s = 0; s < 4; s++) {
      const b = r + (s * Math.PI) / 2, c = Math.cos(b), q = Math.sin(b);
      if (!front({ u: 0, v: 0, nu: c, nv: q })) continue;
      for (const t of [-9, 0, 9]) { const x = h * c - t * q, y = h * q + t * c; d += seg(P(x, y, z), P(x, y, z + H - 2.2)); }
    }
    f.mull.setAttribute("d", d);
    put(f.slab, prism(P, front, turn(plate, r), f.i === N - 1 ? turn(plateIn, r) : null, z + H - 2.2, z + H));
    if (f.i === N - 1) { const [o, n] = sq(9, 2.5, 1.2); put(crown, prism(P, front, turn(o, r), turn(n, r), TOP, TOP + 5)); }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const f of floors) { if (stepS(f.sp, dt)) m = true; draw(f); }
    return m;
  });
  bag.add(B.unregister);

  const y0 = P(0, 0, BZ)[1], y1 = P(0, 0, TOP)[1];
  let over = null;
  function retarget() {
    const T = over ? clamp((over[0] - 200) / 75, -1, 1) * most : REST;
    const near = over ? clamp(Math.floor(((over[1] - y0) / (y1 - y0)) * N), 0, N - 1) : FAV;
    for (const f of floors) {
      f.sp.t = (T * f.i) / (N - 1);
      f.slab.sil.classList.toggle("hi", f.i === near);
    }
    read.textContent = over ? Math.round(T) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - 200) < 130 ? p : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  for (const f of floors) { f.sp.x = f.sp.t; draw(f); }
  return { set: (v) => { most = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "twisttower",
  means: "A tower of fourteen floor plates: move the pointer across and the plates wring round the core, most at the top.",
  rules: [1, 3, 5, 8],
  range: [60, 135, 180],
  tour: [[140, 120], [200, 160], [262, 90], null],
  mount,
});
