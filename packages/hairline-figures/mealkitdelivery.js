/**
 * Meal kit box: a delivery carton standing open, its four flaps folded out,
 * and the ingredient packs inside it: a zipped pouch, a jar, a carton and a
 * lidded tub. The pointer picks a pack by where it is along the box: it
 * rises clear of the rim, the packs beside it rise a little, staggered from
 * it. At rest the packs sit at uneven heights, one peeking out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on a fixed plane
 * through the box's rim, nearest pack along x; the walls nearest us are
 * painted after the packs, so a pack rises from inside the box.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 44, H = 30, T = 2;
const PK = [
  { xc: 9.5, ring: rrect(4, 16, 15, 28, 3, 4), h: 30, lid: 0 },
  { xc: 24, ring: rrect(17.5, 15.5, 30.5, 28.5, 6.5, 8), h: 25, lid: 4 },
  { xc: 37.5, ring: rrect(32, 12, 43, 32, 2, 4), h: 28, lid: 0 },
  { xc: 51, ring: rrect(45, 16, 57, 28, 6, 8), h: 20, lid: 3 },
];
const REST = [3, 0, 8, 6], FAV = 2, LIFT = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-16, -14, 0], [W + 16, D + 14, 0], [W + 16, -14, 48], [-16, D + 14, 0], [24, 22, H + LIFT + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.5) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  // a flap: a hinged plate with its thickness, as one hull
  const flap = (a, b, d) => {
    const pts = [];
    for (const p of [a, b]) for (const q of [[0, 0, 0], d]) for (const t of [0, -1.2]) pts.push(P(p[0] + q[0], p[1] + q[1], p[2] + q[2] + t));
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  };

  flap([0, 0, H], [W, 0, H], [0, -12, 17]);
  flap([0, 0, H], [0, D, H], [-14, 0, 15]);
  box(0, 0, W, T, 0, H);
  box(0, 0, T, D, 0, H);

  const packs = PK.map((p, k) => {
    const grp = mk("g", {}, g);
    return { k, ...p, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN };
  });

  const fr = box(W - T, 0, W, D, 0, H);
  box(0, D - T, W, D, 0, H);
  mk("path", { class: "nf lo", d: open([P(W / 2 - 5, D, H), P(W / 2 - 5, D, H - 9)]) + open([P(W / 2 + 5, D, H), P(W / 2 + 5, D, H - 9)]) }, g);
  flap([W, 0, H], [W, D, H], [13, 0, -11]);
  flap([0, D, H], [W, D, H], [0, 13, -10]);

  function draw(p, z) {
    if (z === p.last) return;
    p.last = z;
    const inner = p.ring.map((s) => ({ ...s, u: s.u - s.nu * 1.2, v: s.v - s.nv * 1.2 }));
    const pr = prism(P, front, p.ring, inner, z, z + p.h);
    p.sil.setAttribute("d", pr.sil);
    p.cr.setAttribute("d", pr.crease + (p.lid ? open(ringAt(P, p.ring, z + p.h - p.lid).filter((_, i) => front(p.ring[i]))) : ""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    packs.forEach((p) => { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    if (x < -4 || x > W + 4 || y < -4 || y > D + 4) return -1;
    let best = 0;
    PK.forEach((p, k) => { if (Math.abs(p.xc - x) < Math.abs(PK[best].xc - x)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    packs.forEach((p, k) => {
      const z = a < 0 ? REST[k] : k === a ? LIFT : clamp(10 - 4 * Math.abs(k - a), 0, 10);
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "pack " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "mealkitdelivery",
  means: "An open meal kit box: the ingredient pack under the pointer rises clear of the rim, the packs beside it rise a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[170, 110], [200, 120], [230, 130], null],
  mount,
});
