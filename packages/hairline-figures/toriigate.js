/**
 * Torii gates: five gates in a row over a stone path that climbs in five
 * steps. Each gate is two round posts on plinths, a tie beam, a short strut
 * and a curved top beam with lifted ends. The pointer picks a gate by its
 * resting middle: it rises off its plinths and the others follow lower, in
 * turn from it. At rest the gates stand in a line and the front one is
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, nearest resting middle.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, PITCH = 27, RISE = 5, W = 17, H = 44, R = 2.3, FAV = N - 1, HALF = 26;
const LIFT = [19, 11, 6, 2, 0];
const yOf = (k) => k * PITCH + 14, zOf = (k) => (N - 1 - k) * RISE + 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  const L = N * PITCH;
  fit(C, [[-27, 0, 0], [27, 0, 0], [27, L + 4, -4], [-27, L + 4, -4], [-HALF, yOf(0), zOf(0) + H + 32], [HALF, yOf(0), zOf(0) + H + 32]], 200, 161);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b);
    return prism(P, front, a, i, z0, z1);
  };

  // the ground slab, then the path climbing away in five steps, far to near
  put(solid(g), box(-27, -2, 27, L + 4, -4, 0, 4, 1.2));
  for (let k = 0; k < N; k++) {
    const y0 = k * PITCH, s = solid(g);
    put(s, box(-22, y0, 22, y0 + PITCH, 0, zOf(k), 1, 1));
    mk("path", { class: "nf lo", d: seg(P(-7, y0 + 3, zOf(k)), P(-7, y0 + PITCH - 3, zOf(k))) + seg(P(7, y0 + 3, zOf(k)), P(7, y0 + PITCH - 3, zOf(k))) }, s.g);
  }

  // the curved top beam: its top line sweeps up to both ends
  const sweep = [];
  for (let i = 0; i <= 16; i++) { const t = (i / 16) * 2 - 1; sweep.push([t * (HALF - 1 + Math.abs(t)), H + 5 + 5 * Math.abs(t) ** 2.6]); }
  const under = sweep.map(([x, z]) => [x * 0.93, z - 4.6]);
  const post = circ(R, 20), cap = circ(R - 0.5, 20);

  const gates = [];
  for (let k = 0; k < N; k++) {
    const y = yOf(k), base = zOf(k), grp = mk("g", {}, g), items = [];
    const foot = (cx) => put(solid(grp), box(cx - 4, y - 4, cx + 4, y + 4, base, base + 2.5, 1.5, 0.8));
    const add = (cls, f) => items.push([mk("path", { class: cls }, grp), f]);
    const at = (ring, cx) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + y }));
    const addBox = (x0, y0, x1, y1, z0, z1) => { add("sil", (z) => box(x0, y0, x1, y1, z + z0, z + z1, 0.5, 0.5).sil); add("nf lo", (z) => box(x0, y0, x1, y1, z + z0, z + z1, 0.5, 0.5).crease); };
    const addPost = (cx) => add("sil", (z) => poly(hull(ringAt(P, at(post, cx), z).concat(ringAt(P, at(cap, cx), z + H)))));
    foot(-W); foot(W);
    addBox(-W - 5, y - 1.2, W + 5, y + 1.2, H - 12, H - 8);
    addPost(-W);
    addPost(W);
    addBox(W + R, y - 1.2, W + 5, y + 1.2, H - 12, H - 8);
    addBox(-1.6, y - 1.2, 1.6, y + 1.2, H - 8, H);
    const Y0 = y - 3.4, Y1 = y + 3.4, p = (list, yy, z) => list.map(([x, h]) => P(x, yy, z + h));
    add("sil", (z) => poly([...p(sweep, Y0, z), p(under, Y0, z).pop(), ...p(under, Y1, z).reverse(), p(sweep, Y1, z)[0]]));
    add("nf lo", (z) => open([...p(sweep, Y1, z), p(sweep, Y0, z).pop()]));
    gates.push({ items, base: base + 2.5, z: tween(0), last: NaN });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of gates) {
      const z = tval(t.z, now);
      if (z !== t.last) { t.last = z; for (const [el, f] of t.items) el.setAttribute("d", f(t.base + z)); }
      if (!tdone(t.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = gates.map((t, k) => P(0, yOf(k), t.base + H * 0.75));
  function hit([sx, sy]) {
    let best = -1, bd = 44;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx) + Math.abs(m[1] - sy) * 0.35; if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    gates.forEach((t, k) => {
      tset(t.z, a < 0 ? 0 : LIFT[Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.items.forEach(([el]) => { if (el.classList.contains("sil")) el.classList.toggle("hi", k === (a < 0 ? FAV : a)); });
    });
    read.textContent = a < 0 ? "rest" : "gate " + (N - a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (q) => setActive(hit(q)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "toriigate",
  means: "Five torii gates over a climbing stone path: the gate under the pointer rises, and the others follow lower in turn.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[128, 206], [202, 151], [277, 97], null],
  mount,
});
