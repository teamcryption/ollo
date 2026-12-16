/**
 * Colosseum: an oval arena of arcades and stepped seats on a low base, with
 * its tall outer ring still standing at the back and broken down in steps at
 * both ends. The arena floor is cut into five lifts: the one nearest the
 * pointer rises highest out of the ring and its neighbours rise less. At rest
 * the floor is a low wave with one lift bright. The slider is how high the
 * lifts go.
 *
 * The pattern: a falloff along a row (terrain), one spring per lift; the lift
 * is picked by its resting screen x.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const RX = 84, RY = 70, OUT = 1, INN = 0.94, DRUM = 0.87, DZ = 26, FZ = 16;
const BOWL = [[0.79, 26], [0.7, 23.4], [0.61, 20.8], [0.52, 18.2]];
// the outer ring: from, to (degrees), height; it breaks down in steps at both ends
const RING = [[74, 88, 25], [88, 104, 37], [104, 296, 50], [296, 308, 37], [308, 319, 25]];
const N = 5, AX = 0.44 * RX, AY = 0.44 * RY, LIFTS = [1, 3, 8, 4, 1.5], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.82);
  const E = (k, a) => [RX * k * Math.cos(rad(a)), RY * k * Math.sin(rad(a))];
  const all = [];
  for (let a = 0; a < 360; a += 6) all.push([...E(1.07, a), -5]);
  for (let a = 104; a < 296; a += 6) all.push([...E(1, a), 50]);
  fit(C, all, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const at = (k, a, z) => P(...E(k, a), z);
  const arc = (k, a0, a1, z) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 3)); return Array.from({ length: n + 1 }, (_, i) => at(k, lerp(a0, a1, i / n), z)); };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const LEFT = 180 - Math.atan(RY / RX) * 180 / Math.PI, RIGHT = LEFT - 180;
  // an opening with a round head on an oval face
  const arch = (k, a, da, z0, z1) => {
    const r = da * RX * k / 57.3, pts = [at(k, a - da, z0)];
    for (let i = 0; i <= 8; i++) { const t = Math.PI - i * Math.PI / 8; pts.push(at(k, a + da * Math.cos(t), z1 - r + r * Math.sin(t))); }
    return poly([...pts, at(k, a + da, z0)]);
  };
  const ring = (near) => {
    const cut = LEFT - 4, parts = RING.flatMap(([a, b, h]) => (near ? (a < cut ? [[a, Math.min(b, cut), h]] : []) : b > cut ? [[Math.max(a, cut), b, h]] : []));
    const slabs = parts.flatMap(([a, b, h]) => { const n = Math.ceil((b - a) / 4); return Array.from({ length: n }, (_, i) => [lerp(a, b, i / n), lerp(a, b, (i + 1) / n), h]); });
    slabs.sort((p, q) => Math.cos(rad(p[0] - 45)) - Math.cos(rad(q[0] - 45)));
    for (const [a, b, h] of slabs) line(poly(hull([a, b].flatMap((t) => [OUT, INN].flatMap((k) => [at(k, t, 0), at(k, t, h)])))), "fo");
    for (const [a, b, h] of parts) {
      line(open(arc(OUT, a, b, h)) + open(arc(INN, a, b, h)), "nf sil");
      if (!near) for (let t = Math.ceil(a / 9) * 9; t < b - 3; t += 9) if (h > 40) line(arch(INN, t + 2, 2.1, 37, 46));
    }
    // the broken ends, facing the viewer
    RING.forEach(([a, b, h], i) => {
      const t = i < 2 ? a : i === 2 ? (near ? a : b) : b, lo = i === 0 || i === RING.length - 1 ? 0 : i < 2 || (i === 2 && near) ? RING[i - 1][2] : RING[i + 1][2];
      if (near === (i < 2 || (i === 2 && near))) line(poly([at(OUT, t, lo), at(OUT, t, h), at(INN, t, h), at(INN, t, lo)]), "sil");
    });
    if (near) {
      line(open(arc(OUT, RING[0][0], LEFT, 0)), "nf sil");
      RING.slice(0, 3).forEach(([a, b, h]) => {
        for (let t = a + 4; t < Math.min(b, LEFT - 3); t += 8) for (let z = 1; z < h - 8; z += 12) line(arch(OUT, t, 2.5, z, z + 9.4));
      });
    } else line(seg(at(OUT, LEFT, 0), at(OUT, LEFT, 50)), "nf sil");
  };

  line(poly(hull(arc(1.07, 0, 360, -5).concat(arc(1.07, 0, 360, 0)))), "sil");
  line(open(arc(1.05, RIGHT, LEFT, 0)));
  ring(false);
  // the inner drum with its two arcades, then the seats, each step inside the last
  line(poly(hull(arc(DRUM, 0, 360, 0).concat(arc(DRUM, 0, 360, DZ)))), "sil");
  line(open(arc(DRUM, RIGHT, LEFT, 13)));
  for (let a = RIGHT + 8; a < 74; a += 9) for (const z of [1, 14]) line(arch(DRUM, a, 2.7, z, z + 9.6));
  line(poly(arc(DRUM - 0.015, 0, 360, DZ)));
  for (const [k, z] of BOWL) line(poly(arc(k, 0, 360, z)), "");
  for (let a = 12; a < 360; a += 24) line(open(BOWL.map(([k, z]) => at(k, a, z))));
  line(poly(arc(0.47, 0, 360, FZ)));

  // the lifts: slices of the oval floor, back to front along x
  const lifts = LIFTS.map((h, i) => {
    const x0 = -AX + (2 * AX * i) / N + 0.5, x1 = -AX + (2 * AX * (i + 1)) / N - 0.5, y = (x, k) => k * AY * Math.sqrt(Math.max(0, 1 - (x / AX) ** 2));
    const side = (a, b, s, k) => Array.from({ length: 9 }, (_, j) => { const x = lerp(a, b, j / 8); return [x, s * (y(x, 1) - k)]; });
    const el = mk("g", {}, g);
    return { i, rest: h, foot: side(x0, x1, 1, 0).concat(side(x1, x0, -1, 0)), lip: side(x0 + 1.4, x1 - 1.4, 1, 1.4).concat(side(x1 - 1.4, x0 + 1.4, -1, 1.4)), sil: mk("path", { class: "sil" }, el), cr: mk("path", { class: "nf lo" }, el), h: spring(h), last: NaN, sx: P((x0 + x1) / 2, 0, 0)[0] };
  });
  ring(true);

  const B = register(stage, (dt) => {
    let m = false;
    for (const l of lifts) {
      if (stepS(l.h, dt)) m = true;
      if (l.h.x === l.last) continue;
      const z = FZ + (l.last = l.h.x), up = (q, t) => P(q[0], q[1], t);
      l.sil.setAttribute("d", poly(hull(l.foot.map((q) => up(q, FZ)).concat(l.foot.map((q) => up(q, z))))));
      l.cr.setAttribute("d", open(l.lip.slice(0, 11).map((q) => up(q, z))) + open(l.lip.slice(9, 18).map((q) => up(q, z)).slice(0, 1).concat([up(l.lip[9], z)])));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    if (p) for (const l of lifts) if (Math.abs(p[0] - l.sx) < Math.abs(p[0] - lifts[act].sx)) act = l.i;
    for (const l of lifts) {
      l.h.t = p ? high * clamp(1 - (Math.abs(p[0] - l.sx) - Math.abs(p[0] - lifts[act].sx)) / 80, 0.1, 1) : l.rest;
      l.sil.classList.toggle("hi", l.i === act);
    }
    read.textContent = p ? Math.round(lifts[act].h.t / 4) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "colosseum",
  means: "An oval arena with a broken outer ring: the floor rises out of it in five lifts, highest where the pointer is.",
  rules: [1, 3, 5, 9],
  range: [30, 48, 58],
  tour: [[160, 160], [200, 180], [240, 200], null],
  mount,
});
