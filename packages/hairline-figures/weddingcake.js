/**
 * Wedding cake: a four-tier cake on a board, on a round table in a long
 * cloth, with a beaded border round the foot of every tier, a heart topper
 * and a cake knife waiting by the board. The pointer picks a tier: it and
 * every tier above it rise off the one beneath, spreading a little apart,
 * staggered from the chosen tier. At rest the cake stands whole, the second
 * tier bright. The slider is the stagger.
 *
 * The pattern: stepped parts; the hit unprojects onto each tier's own rest
 * top and takes the one that puts the pointer nearest its middle.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = [17, 13, 9.5, 6.2], TH = 9, Z0 = 27.5, GAP = 10, FAV = 1;
const disc = (r, n = 48) => circ(r, n);
const base = (k) => Z0 + k * TH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-29, -29, 0], [29, 29, 0], [29, -29, 0], [-29, 29, 0], [0, 0, Z0 + 4 * TH + GAP + 9 + 10]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cyl = (s, r, z0, z1, b) => put(s, prism(P, front, disc(r), b ? disc(r - b) : null, z0, z1));

  // the table in its cloth, a hem line, and the cake board
  cyl(solid(g), 28, 0, 26, 1.4);
  mk("path", { class: "nf lo", d: open(Array.from({ length: 37 }, (_, i) => { const a = -Math.PI / 4 + (i / 36) * Math.PI; return P(28 * Math.cos(a), 28 * Math.sin(a), 4 + 1.2 * Math.sin(a * 8)); })) }, g);
  cyl(solid(g), 20, 26, 27.5, 0.8);

  // the tiers, bottom up: a solid, a bead border, and the heart on the top one
  const tiers = R.map((r, k) => {
    const grp = mk("g", {}, g), s = solid(grp), dots = [];
    for (let j = 0; j < 9; j++) dots.push({ el: flatDot(grp, C, 0.85, "dot off"), a: Math.PI / 4 + ((j - 4) / 4) * 1.45 });
    const heart = k === R.length - 1 ? mk("path", { class: "sil" }, grp) : null;
    return { k, r, s, dots, heart, z: tween(0), last: NaN };
  });

  // the knife, lying by the board
  const kn = rings(10, 21, 24, 23, 0.9, 0.4), kh = rings(24, 21.3, 31, 22.7, 0.7, 0.3);
  put(solid(g), prism(P, front, kn[0], kn[1], 26, 26.5));
  put(solid(g), prism(P, front, kh[0], kh[1], 26, 27.4));

  const heartPts = (z) => Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2, u = 0.3 * 16 * Math.sin(t) ** 3, v = 0.3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return P(u / Math.SQRT2, -u / Math.SQRT2, z + 5.5 + v);
  });
  function draw(t, lift) {
    if (lift === t.last) return;
    t.last = lift;
    const z0 = base(t.k) + lift;
    cyl(t.s, t.r, z0, z0 + TH, 1);
    t.dots.forEach((d) => place(d.el, P(t.r * Math.cos(d.a), t.r * Math.sin(d.a), z0 + 0.9)));
    if (t.heart) t.heart.setAttribute("d", poly(heartPts(z0 + TH)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    tiers.forEach((t) => { draw(t, tval(t.z, now)); if (!tdone(t.z, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 1.5;
    tiers.forEach((t) => {
      const [x, y] = unproj(C, sx, sy, base(t.k) + TH), d = Math.hypot(x, y) / t.r;
      if (d < bd) { bd = d; best = t.k; }
    });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tiers.forEach((t) => {
      tset(t.z, a >= 0 && t.k >= a ? GAP + (t.k - a) * 3 : 0, now, from < 0 ? 0 : Math.abs(t.k - from) * stag);
      t.s.sil.classList.toggle("hi", t.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tier " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "weddingcake",
  means: "A tiered wedding cake on a clothed table: the tier under the pointer and every tier above it rise off the one beneath.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[200, 89], [200, 137], [200, 160], null],
  mount,
});
