/**
 * Startup funding: a flower pot on a desk with a seedling in its soil and
 * coins pressed into the soil round the stem, and four stacks of coins in a
 * row before it, one per funding round, each taller than the last. The
 * pointer picks a stack: its top coin hops, the stacks beside it hop a
 * little after it, that round's coins drop into the soil and the seedling
 * grows to that round's height. At rest it is a young sprout on the seed
 * round, that stack's top coin bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, run, ringAt, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 22, PY = -6, SZ = 33, HT = [14, 34, 50, 66], NAME = ["pre", "seed", "ser A", "ser B"];
const SX = [50, 66, 82, 98], SY = 20, CNT = [2, 4, 7, 11], CH = 2.4, FAV = 1, NODES = [6, 20, 36, 52];
const SOIL = [[14, -12], [30, -1], [15, 1], [29, -13]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -28, 0], [112, 34, 0], [112, -28, 0], [-6, 34, 0], [PX, PY, SZ + HT[3] + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-6, -28, 112, 34, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));

  // the pot: a tapered body, a lip, the soil and the coins pressed into it
  const foot = disc(PX, PY, 13), top = disc(PX, PY, 18), body = solid(g);
  put(body, { sil: poly(hull(ringAt(P, foot, 4).concat(ringAt(P, top, 29)))), crease: open(ringAt(P, run(disc(PX, PY, 16.5), front), 29)) });
  const lip = solid(g);
  put(lip, prism(P, front, disc(PX, PY, 20), disc(PX, PY, 18.6), 28, SZ + 1));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(PX, PY, 17.6, 40), SZ)) }, lip.g);
  const soil = SOIL.map(() => solid(g));
  const soilPaths = SOIL.map(([x, y]) => prism(P, front, disc(x, y, 3.6, 16), disc(x, y, 2.6, 16), SZ - 0.5, SZ + 0.6));

  // the seedling: leaves behind the stem, the stem, leaves in front
  const back = mk("path", { class: "nf" }, g), stem = mk("path", { class: "sil" }, g), fore = mk("path", { class: "nf" }, g);
  const veins = mk("path", { class: "nf lo" }, g);
  function leaf(zb, phi, len) {
    const c = Math.cos(phi), s = Math.sin(phi), pts = [], vein = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, w = len * 0.42 * Math.sin(Math.PI * t); pts.push([t * len, w, t * len * 0.3]); }
    for (let i = 12; i >= 0; i--) { const t = i / 12, w = len * 0.42 * Math.sin(Math.PI * t); pts.push([t * len, -w, t * len * 0.3]); }
    const map = ([a, w, u]) => P(PX + a * c - w * s, PY + a * s + w * c, zb + u);
    return { d: poly(pts.map(map)), v: seg(map([1, 0, 0]), map([len * 0.85, 0, len * 0.26])), near: c + s > 0 };
  }

  // the rounds: a stack of coins each, the top coin separate so it can hop
  const stacks = SX.map((x, k) => {
    const grp = mk("g", {}, g), s = solid(grp);
    put(s, prism(P, front, disc(x, SY, 6.5), disc(x, SY, 5.3), 4, 4 + (CNT[k] - 1) * CH));
    let rims = "";
    for (let i = 1; i < CNT[k] - 1; i++) rims += open(ringAt(P, run(disc(x, SY, 6.5, 24), front), 4 + i * CH));
    mk("path", { class: "nf lo", d: rims }, grp);
    return { k, x, top: solid(grp), z: tween(0), last: NaN };
  });
  const grow = tween(HT[FAV]);
  let lastH = NaN;

  function drawPlant(h) {
    if (h === lastH) return;
    lastH = h;
    const pts = [], L = [], R = [];
    for (let i = 0; i <= 8; i++) { const z = SZ + (h * i) / 8, bend = Math.sin((i / 8) * 2.2) * 2; L.push(P(PX - 1 + bend, PY + bend * 0.4, z)); R.push(P(PX + 1 + bend, PY + bend * 0.4, z)); }
    stem.setAttribute("d", poly(L.concat(R.reverse())));
    const leaves = [];
    NODES.forEach((n, j) => { if (h > n + 3) { const len = Math.min(18, 8 + (h - n) * 0.45), phi = j * 1.6 + 0.4; leaves.push(leaf(SZ + n, phi, len), leaf(SZ + n, phi + Math.PI, len)); } });
    leaves.push(leaf(SZ + h - 1, 2.6, 9), leaf(SZ + h - 1, 2.6 + Math.PI, 9));
    back.setAttribute("d", leaves.filter((l) => !l.near).map((l) => l.d).join(""));
    fore.setAttribute("d", leaves.filter((l) => l.near).map((l) => l.d).join(""));
    veins.setAttribute("d", leaves.filter((l) => l.near).map((l) => l.v).join(""));
  }
  function drawTop(s, z) {
    if (z === s.last) return;
    s.last = z;
    const z0 = 4 + (CNT[s.k] - 1) * CH + z;
    put(s.top, prism(P, front, disc(s.x, SY, 6.5), disc(s.x, SY, 5.3), z0 + 0.2, z0 + CH));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(grow, now);
    drawPlant(tval(grow, now));
    for (const s of stacks) { drawTop(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = stacks.map((s) => P(s.x, SY, 4 + (CNT[s.k] * CH) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 36 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, r = a < 0 ? FAV : a;
    act = a;
    stacks.forEach((s, k) => {
      const d = Math.abs(k - a);
      tset(s.z, a < 0 ? 0 : d === 0 ? 7 : d === 1 ? 2.5 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.top.sil.classList.toggle("hi", k === r);
    });
    tset(grow, HT[r], now, 0);
    soil.forEach((s, i) => put(s, i <= r ? soilPaths[i] : { sil: "", crease: "" }));
    read.textContent = a < 0 ? "rest" : NAME[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "venturecapital",
  means: "A seedling pot with a coin stack per funding round: the stack under the pointer drops coins in the soil and the plant grows.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[196, 238], [217, 236], [238, 234], null],
  mount,
});
