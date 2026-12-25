/**
 * Crowdfunding: a big glass jar of coins among a half ring of small backers,
 * each standing on a coin, with a goal pennant on a pole at the full mark.
 * The pointer picks a backer: it hops, its neighbours hop less, and the
 * coins in the jar climb toward the goal. At rest the jar is under half
 * full, the top of the coins bright. The slider is the stagger.
 *
 * The pattern: one of many round an arc; the hit is the backer whose resting
 * middle is nearest the pointer's screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.8, N = 6, CX = 40, CY = 40, R = 28, HOP = 15, L0 = 8, GOAL = 62, REST_L = 0.4, B0 = 5;
const REST = [0, 2, 0, 1, 0, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 104, 0], [104, 0, 0], [100, 100, 0], [CX - 15, CY - 15, 78], [78, 6, 86]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const disc = (x, y, r, n) => circ(r, n || 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (p, x, y, r, b, z0, z1, n) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };

  const slab = solid(g), sr = rrect(0, 0, 104, 104, 26, 14), si = rrect(1.6, 1.6, 102.4, 102.4, 24.4, 14);
  put(slab, prism(P, front, sr, si, 0, B0));
  // the goal: a pole with a pennant pointing at the full mark
  drum(g, 78, 6, 4.5, 1, B0, B0 + 3);
  drum(g, 78, 6, 1.3, 0.5, B0 + 3, 86, 12);
  mk("path", { class: "sil", d: poly([P(77, 7, 80), P(77, 7, 60), P(61, 23, 70)]) }, g);

  // the jar: glass behind, coins inside, glass outline in front
  const glass = hull([[R - 3, B0], [R, B0 + 4], [R, 66], [R - 3, 71], [R - 7, 74], [R - 6, 79]].flatMap(([r, z]) => ringAt(P, disc(CX, CY, r, 56), z)));
  mk("path", { d: poly(glass) }, g);
  const coins = mk("path", {}, g), edges = mk("path", { class: "nf lo" }, g), heap = mk("g", {}, g);
  const top = mk("path", {}, heap), loose = [];
  for (const [x, y, z] of [[-10, -8, 0], [6, -12, 0], [-9, 10, 0], [11, 3, 0], [0, 0, 2.5]]) loose.push({ x: CX + x, y: CY + y, z, s: solid(heap) });
  mk("path", { class: "nf sil", d: poly(glass) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(CX, CY, R - 6, 48), 79)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(CX, CY, R - 8, 48), 79)) + open(ringAt(P, run(disc(CX, CY, R - 7, 48), front), 74)) }, g);
  const lv = tween(REST_L), inR = R - 3;
  let lvLast = NaN;
  function drawLevel(t) {
    if (t === lvLast) return;
    lvLast = t;
    const z = L0 + (GOAL - L0) * t, ring = disc(CX, CY, inR, 48), arc = run(ring, front);
    coins.setAttribute("d", poly(hull(ringAt(P, ring, L0).concat(ringAt(P, ring, z)))));
    let d = "";
    for (let h = L0 + 6; h < z - 2; h += 6) d += open(ringAt(P, arc, h));
    edges.setAttribute("d", d);
    top.setAttribute("d", poly(ringAt(P, ring, z)));
    for (const c of loose) put(c.s, prism(P, front, disc(c.x, c.y, 7, 24), disc(c.x, c.y, 5.2, 24), z + c.z, z + c.z + 2.5));
  }

  // the backers: a coin underfoot, a tapered body, a round head
  const men = [];
  for (let k = 0; k < N; k++) {
    const a = ((-21 + k * 26.4) * Math.PI) / 180, x = CX + 51 * Math.cos(a), y = CY + 51 * Math.sin(a);
    men.push({ k, x, y, z: tween(REST[k]), last: NaN });
  }
  for (const m of men.slice().sort((a, b) => a.x + a.y - b.x - b.y)) {
    drum(g, m.x, m.y, 9, 1.6, B0, B0 + 3);
    m.g = mk("g", {}, g);
    m.body = mk("path", { class: "sil" }, m.g);
    m.foot = mk("path", { class: "nf lo" }, m.g);
    m.head = mk("path", { class: "sil" }, m.g);
  }
  function draw(m, h) {
    if (h === m.last) return;
    m.last = h;
    const z = B0 + 3 + h, foot = disc(m.x, m.y, 6.5);
    m.body.setAttribute("d", poly(hull([[6.5, 0], [6.5, 2.5], [4.6, 11], [2.6, 15]].flatMap(([r, q]) => ringAt(P, disc(m.x, m.y, r), z + q)))));
    m.foot.setAttribute("d", open(ringAt(P, run(foot, front), z + 2.5)));
    const [hx, hy] = P(m.x, m.y, z + 18);
    m.head.setAttribute("d", poly(circ(5.2 * S, 28).map((q) => [hx + q.u, hy + q.v])));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(lv, now);
    drawLevel(tval(lv, now));
    for (const m of men) { draw(m, tval(m.z, now)); if (!tdone(m.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = men.map((m) => P(m.x, m.y, B0 + 12)[0]);
  function hit([sx, sy]) {
    if (sy < 20 || sy > 305) return -1;
    let best = -1, bd = 30;
    mids.forEach((x, k) => { if (Math.abs(x - sx) < bd) { bd = Math.abs(x - sx); best = k; } });
    return best;
  }
  const levelOf = (a) => (a < 0 ? REST_L : 0.58 + 0.42 * ((N - 1 - a) / (N - 1)));

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const m of men) {
      const d = Math.abs(m.k - a);
      tset(m.z, a < 0 ? REST[m.k] : d === 0 ? HOP : d === 1 ? 7 : d === 2 ? 3 : 0, now, from < 0 ? 0 : Math.abs(m.k - from) * stag);
      m.body.classList.toggle("hi", m.k === a);
      m.head.classList.toggle("hi", m.k === a);
    }
    top.classList.toggle("hi", a < 0);
    tset(lv, levelOf(a), now, 0);
    read.textContent = a < 0 ? "rest" : Math.round(levelOf(a) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "crowdfunding",
  means: "A jar of coins among its backers: the one under the pointer hops, its neighbours follow, and the coins climb to the goal pennant.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[117, 193], [200, 219], [283, 193], null],
  mount,
});
