/**
 * AI molecule design: a processor chip with pins along its edges and a die
 * on top, a post rising from the die to a ball-and-stick molecule, a centre
 * atom bonded to a ring of six. The ring is still being assembled: its atoms
 * sit at uneven heights. The pointer picks the atom nearest it on the ring's
 * plane: that atom lifts to be placed, its neighbours lift a little,
 * staggered round the ring, and the bonds follow. At rest one atom is raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many on a plane; the hit is on the ring's rest plane.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, RR = 24, H = 42, AR = 5.5, CR = 7, LIFT = 14, FAV = 1;
const REST = [0, 9, 2, 5, 1, 3];
const disc = (x, y, r, n = 20) => circ(Math.max(r, 0.01), n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-32, -32, 0], [32, 32, 0], [32, -32, 0], [-32, 32, 0], [0, 0, H + CR + 2], [-RR, -RR, H + LIFT + AR + 2], [RR, RR, H - 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ball = (x, y, z, r) => { const pts = []; for (let i = -3; i <= 3; i++) { const t = (i / 3) * Math.PI / 2; pts.push(...ringAt(P, disc(x, y, r * Math.cos(t)), z + r * Math.sin(t))); } return poly(hull(pts)); };

  // the chip: body, die, pins on the two near edges, the post
  const [o, i] = rings(-30, -30, 30, 30, 4, 1.6);
  const chip = solid(g);
  put(chip, prism(P, front, o, i, 0, 5));
  let pins = "";
  for (let k = -3; k <= 3; k++) { const t = k * 7.5; pins += seg(P(30, t, 2.5), P(34, t, 2.5)) + seg(P(t, 30, 2.5), P(t, 34, 2.5)); }
  mk("path", { class: "nf lo", d: pins }, chip.g);
  const [d0, d1] = rings(-14, -14, 14, 14, 2.5, 1);
  put(solid(g), prism(P, front, d0, d1, 5, 7));
  put(solid(g), prism(P, front, disc(0, 0, 2.2, 16), disc(0, 0, 1.4, 16), 7, H - CR + 1));

  const atoms = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2 + Math.PI / 4;
    atoms.push({ k, x: RR * Math.cos(a), y: RR * Math.sin(a), z: tween(REST[k]), last: NaN });
  }
  const bonds = mk("path", { class: "nf lo" }, g);
  // paint the atoms far to near; the centre atom sits in its depth slot
  const order = atoms.slice().sort((p, q) => p.x + p.y - (q.x + q.y));
  let centreDone = false;
  const centre = { x: 0, y: 0 };
  for (const at of order) {
    if (!centreDone && at.x + at.y > 0) { centre.el = mk("path", { d: ball(0, 0, H, CR) }, g); centreDone = true; }
    at.el = mk("path", { class: "sil" }, g);
  }
  if (!centreDone) centre.el = mk("path", { d: ball(0, 0, H, CR) }, g);

  let bondLast = "";
  function draw(now) {
    const zs = atoms.map((at) => H + tval(at.z, now));
    atoms.forEach((at, k) => { const z = zs[k]; if (z !== at.last) { at.last = z; at.el.setAttribute("d", ball(at.x, at.y, z, AR)); } });
    let d = "";
    atoms.forEach((at, k) => {
      const nx = atoms[(k + 1) % N];
      d += seg(P(0, 0, H), P(at.x, at.y, zs[k])) + seg(P(at.x, at.y, zs[k]), P(nx.x, nx.y, zs[(k + 1) % N]));
    });
    if (d !== bondLast) { bonds.setAttribute("d", d); bondLast = d; }
  }

  const B = register(stage, (_dt, now) => {
    draw(now);
    return atoms.some((at) => !tdone(at.z, now));
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    let best = -1, bd = Infinity;
    atoms.forEach((at, k) => { const dd = Math.hypot(at.x - x, at.y - y); if (dd < bd) { bd = dd; best = k; } });
    return bd < 16 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const ring = (k, j) => { const d = Math.abs(k - j) % N; return Math.min(d, N - d); };
    atoms.forEach((at, k) => {
      const d = a < 0 ? 0 : ring(k, a), z = a < 0 ? REST[k] : d === 0 ? LIFT : d === 1 ? 4 : 0;
      tset(at.z, z, now, from < 0 ? 0 : ring(k, from) * stag);
      at.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "atom " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aidrugdesign",
  means: "A ball-and-stick molecule assembling over a chip: the atom under the pointer lifts to be placed and its bonded neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 162], [245, 120], [160, 130], null],
  mount,
});
