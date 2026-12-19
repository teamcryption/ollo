/**
 * Popinjay mast: an archery target mast on a square foot, with four tiers of
 * perch arms, longest at the bottom, and two wooden birds perched on each
 * arm. The pointer picks a tier by height and a side by which side of the
 * mast it is on: that arm tilts down toward it and the bird on that side
 * drops down the arm to its end, the other slides in to the mast; the tiers
 * next to it tip a little, staggered. At rest the arms sit slightly askew
 * and the top bird is the bright mark. The slider is the stagger.
 *
 * The pattern: one of a few in a single column (riffle, by height); the hit
 * reads each tier's rest height and the mast's fixed screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZS = [44, 64, 84, 104], LS = [28, 22, 16, 10], RT = [3, -2, 4, -3], T = 16, RR = 1.3;
const RU = [[-0.6, 0.5], [-0.5, 0.7], [-0.7, 0.45], [-0.55, 0.6]], FAV = [3, 1], M = ["9", "13", "17", "21"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-16, -16, 0], [16, 16, 0], [-16, 16, 0], [16, -16, 0], [-30, 0, 62], [30, 0, 36], [0, 0, 118]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-16, -16, 16, 16, 6, 1.5), 0, 5));

  const tiers = ZS.map((z, k) => ({ k, z, L: LS[k], tilt: tween(RT[k]), half: [], birds: [] }));
  const mkBird = (t, side) => {
    const grp = mk("g", {}, g);
    t.birds[side] = { side, u: tween(RU[t.k][side]), sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) };
  };
  // left halves and birds behind the mast, right ones in front
  tiers.forEach((t) => { t.half[0] = mk("path", { class: "sil" }, g); mkBird(t, 0); });
  put(solid(g), prism(P, front, circ(2.6, 24), circ(1.8, 24), 5, 118));
  tiers.forEach((t) => { t.half[1] = mk("path", { class: "sil" }, g); mkBird(t, 1); });

  const at = (t, th, s) => [s * t.L * Math.cos(th), 0, t.z - s * t.L * Math.sin(th)];
  const cap = (a, b) => {
    const R = RR * C.S, pts = [];
    for (const q of [P(...a), P(...b)]) for (let i = 0; i < 16; i++) pts.push([q[0] + R * Math.cos(i * 0.3927), q[1] + R * Math.sin(i * 0.3927)]);
    return poly(hull(pts));
  };
  const foot = circ(3, 16), top = circ(1.8, 16), inner = circ(1.3, 16);
  const shift = (ring, x) => ring.map((q) => ({ ...q, u: q.u + x }));
  function draw(t, now) {
    const th = (tval(t.tilt, now) * Math.PI) / 180;
    t.half[0].setAttribute("d", cap(at(t, th, -1), at(t, th, 0)));
    t.half[1].setAttribute("d", cap(at(t, th, 0), at(t, th, 1)));
    for (const b of t.birds) {
      const [x, , z] = at(t, th, tval(b.u, now)), z0 = z + RR * 0.6;
      b.sil.setAttribute("d", poly(hull(ringAt(P, shift(foot, x), z0).concat(ringAt(P, shift(top, x), z0 + 8)))));
      b.cr.setAttribute("d", open(ringAt(P, run(shift(inner, x), front), z0 + 7.6)));
    }
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    tiers.forEach((t) => { draw(t, now); if (!tdone(t.tilt, now) || t.birds.some((b) => !tdone(b.u, now))) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the tier whose rest height is nearest the pointer, the side of the fixed mast
  const mx = P(0, 0, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - mx) > LS[0] * C.S + 16) return null;
    let best = -1, bd = Infinity;
    tiers.forEach((t, k) => { const d = Math.abs(P(0, 0, t.z + 4)[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd > 40 * C.S / 2.05 ? null : [best, sx < mx ? 0 : 1];
  }
  let key = "x";
  function choose(c) {
    const k2 = c ? c.join() : "rest";
    if (k2 === key) return;
    const now = performance.now(), prev = key;
    key = k2;
    const [a, s] = c || [-1, 0], from = c ? a : Number(prev.split(",")[0]);
    tiers.forEach((t, k) => {
      const sg = s ? 1 : -1, d = Math.abs(k - a), delay = from >= 0 ? Math.abs(k - from) * stag : 0;
      tset(t.tilt, !c ? RT[k] : k === a ? sg * T : sg * clamp(T * 0.4 / d, 0, T), now, delay);
      t.birds.forEach((b, i) => {
        const u = !c || k !== a ? RU[k][i] : i === s ? sg * 0.9 : sg * 0.25;
        tset(b.u, u, now, delay);
        b.sil.classList.toggle("hi", c ? k === a && i === s : k === FAV[0] && i === FAV[1]);
      });
    });
    read.textContent = c ? M[a] + " m" : "rest";
    B.wake();
  }
  choose(null);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "popinjay",
  means: "A popinjay mast: the perch arm at the pointer's height tilts toward it and its bird drops to the end.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[212, 92], [151, 151], [249, 217], null],
  mount,
});
