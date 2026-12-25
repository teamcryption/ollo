/**
 * Password vault: a small safe on a plinth, its door with a dial, handle and
 * hinges, and on its top a key ring holding six keys, each a bow and a
 * toothed blade. The pointer picks a key by its angle round the ring: the
 * keys fan out from it, staggered by distance. At rest the keys lie in a
 * tight fan, one bright. The slider is the stagger.
 */
const { Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const N = 6, CX = 25, CY = 25, TOP = 42, T = 1.2, FAV = 2, REST0 = 45, RSTEP = 15, FAN = 34;
const restA = Array.from({ length: N }, (_, i) => REST0 + (i - (N - 1) / 2) * RSTEP);
const BLADE = fillet([[12, -1.3], [24, -1.3], [24, 1.3], [22.6, 1.3], [22.6, 2.6], [20.8, 2.6], [20.8, 1.3], [19.2, 1.3], [19.2, 2.8], [17, 2.8], [17, 1.3], [12, 1.3]], Array(12).fill(0.35), 2);
const BOW = Array.from({ length: 16 }, (_, i) => [8 + 4.4 * Math.cos(i * Math.PI / 8), 4.4 * Math.sin(i * Math.PI / 8)]);
const HOLE = Array.from({ length: 10 }, (_, i) => [7 + 1.4 * Math.cos(i * Math.PI / 5), 1.4 * Math.sin(i * Math.PI / 5)]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 3.1, C = Cam(45, 0.5, S);
  fit(C, [[-3, -3, -3], [53, 53, -3], [53, -3, -3], [-3, 53, -3], [0, 0, TOP + 2], [50, 50, TOP]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g); const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  block(-3, -3, 53, 53, -3, 0, 3, 1.4);
  const body = block(0, 0, 50, 50, 0, TOP, 4, 1.6);
  // the door on the face toward us: outline, hinges, dial with ticks, handle
  const F = (x, z) => P(x, 50, z);
  let d = poly(fillet([F(5, 5), F(45, 5), F(45, 37), F(5, 37)], [3, 3, 3, 3], 3));
  d += seg(F(7, 10), F(7, 15)) + seg(F(7, 27), F(7, 32));
  const ring = (cx, cz, r, n) => poly(Array.from({ length: n }, (_, i) => F(cx + r * Math.cos(i * 2 * Math.PI / n), cz + r * Math.sin(i * 2 * Math.PI / n))));
  d += ring(22, 21, 7.5, 24) + ring(22, 21, 4.6, 20);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d += seg(F(22 + 6.2 * Math.cos(a), 21 + 6.2 * Math.sin(a)), F(22 + 7.5 * Math.cos(a), 21 + 7.5 * Math.sin(a))); }
  d += ring(37, 21, 1.6, 10) + seg(F(37, 22.6), F(37, 30));
  mk("path", { class: "nf lo", d }, body.g);

  // the keys: each a group with a lower plate and an upper plate, rotated round the ring
  const kg = mk("g", {}, g);
  const keys = restA.map((a0, k) => {
    const grp = mk("g", {}, kg);
    const lo = mk("path", {}, grp), sil = mk("path", { class: "sil" }, grp), hole = mk("path", { class: "nf lo" }, grp);
    return { k, grp, lo, sil, hole, a: tween(a0), last: NaN };
  });
  const wire = mk("path", { class: "nf" }, g);
  wire.setAttribute("d", poly(Array.from({ length: 24 }, (_, i) => P(CX + 7 * Math.cos(i * Math.PI / 12), CY + 7 * Math.sin(i * Math.PI / 12), TOP + T + 0.3))));

  const at = (pts, deg, z) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return pts.map(([u, v]) => P(CX + u * c - v * s, CY + u * s + v * c, z)); };
  function draw(key, deg) {
    if (deg === key.last) return;
    key.last = deg;
    key.lo.setAttribute("d", poly(at(BOW, deg, TOP)) + poly(at(BLADE, deg, TOP)));
    key.sil.setAttribute("d", poly(at(BOW, deg, TOP + T)) + poly(at(BLADE, deg, TOP + T)));
    key.hole.setAttribute("d", poly(at(HOLE, deg, TOP + T)));
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const key of keys) { draw(key, tval(key.a, now)); if (!tdone(key.a, now)) moving = true; }
    const depth = (key) => { const r = tval(key.a, now) * Math.PI / 180; return Math.cos(r) + Math.sin(r); };
    const sorted = keys.slice().sort((p, q) => depth(p) - depth(q)), o = sorted.map((key) => key.k).join();
    if (o !== order) { order = o; sorted.forEach((key) => kg.appendChild(key.grp)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the safe's top, the key whose resting angle is nearest
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    const r = Math.hypot(x - CX, y - CY);
    if (r < 3 || r > 28) return -1;
    const ang = Math.atan2(y - CY, x - CX) * 180 / Math.PI;
    let best = -1, bd = 14;
    restA.forEach((a0, k) => { const dd = Math.abs(((ang - a0 + 540) % 360) - 180); if (dd < bd) { bd = dd; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    keys.forEach((key, k) => {
      tset(key.a, a < 0 ? restA[k] : restA[a] + (k - a) * FAN, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      key.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "key " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "passwordvault",
  means: "A small safe with a ring of keys on top: the keys fan out from the one under the pointer, one after another.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[234, 129], [193, 137], [166, 129], null],
  mount,
});
