/**
 * Pension pot: a row of six flower pots on a plank, each plant taller than the
 * last, the way savings compound, with a coin standing half buried in every
 * pot's soil. The pointer picks a pot by where it is along the row: its plant
 * grows tall, the plants beside it grow less, staggered from it. At rest the
 * plants climb in a curve, one pot bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the pot whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, XC = [9, 27, 45, 63, 81, 99], YC = 10, PZ = 11, FAV = 4;
const H = XC.map((_, k) => 5 * Math.pow(1.38, k));
const YRS = ["5 yrs", "10 yrs", "15 yrs", "20 yrs", "25 yrs", "30 yrs"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-2, -2, -4], [110, -2, -4], [-2, 22, -4], [110, 22, -4], [99, YC, PZ + H[5] * 2.5 + 4], [9, YC, PZ + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [o, i] = rings(-2, -2, 110, 22, 3, 1.2); put(solid(g), prism(P, front, o, i, -4, 0)); }

  const foot = circ(5, 24), top = circ(7.5, 24), inner = circ(6.3, 24);
  const at = (ring, x, z) => ring.map((s) => ({ u: s.u + x, v: s.v + YC, nu: s.nu, nv: s.nv }));
  const pots = XC.map((x, k) => {
    const pot = solid(g);
    const f = at(foot, x, 0), t = at(top, x, PZ), n = at(inner, x, PZ);
    pot.sil.setAttribute("d", poly(hull(ringAt(P, f, 0).concat(ringAt(P, t, PZ)))));
    pot.cr.setAttribute("d", poly(ringAt(P, n, PZ - 0.6)));
    // the coin standing half buried in the soil
    const c = [];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; c.push(P(x + 3 + 2.3 * Math.cos(a), YC + 1, PZ - 0.6 + 2.3 * Math.sin(a))); }
    mk("path", { d: poly(c) }, g);
    const stem = solid(g), leaves = mk("path", {}, g);
    return { k, x, pot, stem, leaves, h: tween(H[k] * (k === FAV ? 1.15 : 1)), last: NaN };
  });
  const stemRing = circ(0.8, 8), stemIn = circ(0.4, 8);

  function leaf(x, z, dir, len) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, w = 1.6 * Math.sin(Math.PI * t) * (len / 5);
      pts.push([t * len, w]);
    }
    for (let i = 7; i > 0; i--) { const t = i / 8; pts.push([t * len, -0.4 * Math.sin(Math.PI * t)]); }
    const ca = Math.cos(0.55), sa = Math.sin(0.55);
    return poly(pts.map(([u, w]) => P(x + dir * (u * ca - w * sa), YC, z + u * sa + w * ca)));
  }
  function draw(p, h) {
    if (h === p.last) return;
    p.last = h;
    put(p.stem, prism(P, front, at(stemRing, p.x, 0), at(stemIn, p.x, 0), PZ - 1, PZ + h));
    let d = "";
    const n = Math.max(1, Math.floor(h / 6));
    for (let i = 0; i < n; i++) { const z = PZ + 3 + (i * (h - 4)) / n; d += leaf(p.x, z, i % 2 ? -1 : 1, 4 + Math.min(2, h / 12)); }
    d += leaf(p.x, PZ + h - 1, 1, 3.5) + leaf(p.x, PZ + h - 1, -1, 3.5);
    p.leaves.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pots) { draw(p, tval(p.h, now)); if (!tdone(p.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = pots.map((p) => P(p.x, YC, PZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 18 && sy > mids[best][1] - 90 && sy < mids[best][1] + 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pots.forEach((p, k) => {
      const t = a < 0 ? H[k] * (k === FAV ? 1.15 : 1) : H[k] * (1 + 1.5 * Math.max(0.1, 1 - 0.35 * Math.abs(k - a)));
      tset(p.h, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.pot.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : YRS[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pensionpot",
  means: "Six pots with coins in the soil, each plant taller than the last: the one under the pointer grows, its neighbours less.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[118, 130], [217, 180], [283, 213], null],
  mount,
});
