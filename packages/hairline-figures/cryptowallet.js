/**
 * Crypto wallet: a hardware wallet standing on a round plinth, a screen and a
 * button on its face, a key card in the slot behind it and a coin half way
 * into the slot on its top. Eight coins stand round it on a turntable. The
 * pointer picks a coin: the table turns to bring it to the front, where it
 * rises on its peg, its neighbours less, while the coin on top drops in. At
 * rest that top coin is bright. The slider is the stagger.
 *
 * The pattern: one of many round a ring; the hit is on the ring's rest places.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, TURN = (Math.PI * 2) / N, RING = 43, CR = 10.5, TOP = 72, FRONT = Math.PI / 4, OFF = FRONT + TURN * 0.35;
const REST = [5, 1, 0, 3, 1, 0, 2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-40, 40, 0], [40, -40, 0], [40, 40, 0], [0, 0, TOP + 17]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  put(solid(g), prism(P, front, circ(57), circ(55.4), 0, 7));
  put(solid(g), prism(P, front, circ(53), circ(51.8), 7, 10));
  const ring = mk("g", {}, g);

  // the wallet and its key card, one group the coins pass behind and before
  const mid = mk("g", {}, ring);
  const card = box(mid, -6, -19, 33, -16.5, 1.2, 0.5, 10, 56);
  mk("path", { class: "nf lo", d: poly([[22, 40], [30, 40], [30, 48], [22, 48]].map(([x, z]) => P(x, -16.5, z))) + seg(P(20, -16.5, 32), P(30, -16.5, 32)) }, card.g);
  const body = box(mid, -18, -8, 18, 8, 6, 1.4, 10, TOP);
  const face = (x, z, w, h, r) => {
    const pts = [];
    for (const [cx, cz, a0] of [[w - r, h - r, 0], [r - w, h - r, 90], [r - w, r - h, 180], [w - r, r - h, 270]]) for (let i = 0; i <= 5; i++) { const a = ((a0 + i * 18) * Math.PI) / 180; pts.push(P(x + cx + r * Math.cos(a), 8, z + cz + r * Math.sin(a))); }
    return poly(pts);
  };
  mk("path", { class: "nf lo", d: face(0, 54, 11, 11, 2) + face(0, 27, 5.5, 5.5, 5.5) + open([[-8, 48], [-4, 54], [0, 51], [7, 60]].map(([x, z]) => P(x, 8, z))) }, body.g);
  mk("path", { class: "nf lo", d: poly([[-12, -2], [12, -2], [12, 2], [-12, 2]].map(([x, y]) => P(x, y, TOP))) }, body.g);
  const inn = mk("path", { class: "sil" }, mid), innc = mk("path", { class: "nf lo" }, mid);

  const coins = REST.map((h, k) => {
    const grp = mk("g", {}, ring);
    return { k, peg: solid(grp), grp, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(h) };
  });
  const rot = tween(0), drop = tween(4);
  let lastRot = NaN, lastDrop = NaN;

  function drawCoin(c, r, z) {
    const key = r * 1e3 + z;
    if (key === c.last) return;
    c.last = key;
    const a = OFF + c.k * TURN + r, n = [Math.cos(a), Math.sin(a)], x = RING * n[0], y = RING * n[1], zc = 10 + CR + 1 + z;
    const disc = (R, off) => circ(R, 32).map((q) => P(x - n[1] * q.u + n[0] * off, y + n[0] * q.u + n[1] * off, zc + q.v));
    const peg = circ(2.2, 14).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(c.peg, prism(P, front, peg, peg, 10, 12 + z));
    c.sil.setAttribute("d", poly(hull([...disc(CR, 1.6), ...disc(CR, -1.6)])));
    const s = n[0] + n[1] >= 0 ? 1.6 : -1.6, hex = disc(4.6, s).filter((_, i) => i % 8 === 0);
    c.cr.setAttribute("d", Math.abs(n[0] + n[1]) < 0.25 ? "" : poly(disc(CR - 1.8, s)) + poly(hex));
  }
  function order(r) {
    const depth = (c) => Math.cos(OFF + c.k * TURN + r - FRONT);
    const s = coins.slice().sort((a, b) => depth(a) - depth(b));
    ring.append(...s.filter((c) => depth(c) < 0).map((c) => c.grp), mid, ...s.filter((c) => depth(c) >= 0).map((c) => c.grp));
  }
  function drawDrop(v) {
    if (v === lastDrop) return;
    lastDrop = v;
    const arc = (R, y) => circ(R, 64).filter((q) => q.v + v >= 0).sort((a, b) => a.u - b.u).map((q) => P(q.u, y, TOP + q.v + v));
    const f = [...arc(11, 1.4), ...arc(11, -1.4)];
    inn.setAttribute("d", f.length > 3 ? poly(hull([...f, ...[-1, 1].flatMap((s) => [1.4, -1.4].map((y) => P(s * Math.sqrt(Math.max(0, 121 - v * v)), y, TOP)))])) : "");
    innc.setAttribute("d", v > -7 ? open(circ(8.6, 64).map((q, i, A) => A[(i + 48) % 64]).filter((q) => q.v + v >= 0.6).map((q) => P(q.u, 1.4, TOP + q.v + v))) : "");
  }

  const B = register(stage, (_dt, now) => {
    const r = tval(rot, now);
    if (r !== lastRot) { lastRot = r; order(r); }
    let m = !tdone(rot, now) || !tdone(drop, now);
    for (const c of coins) { drawCoin(c, r, tval(c.z, now)); if (!tdone(c.z, now)) m = true; }
    drawDrop(tval(drop, now));
    return m;
  });
  bag.add(B.unregister);

  const spots = coins.map((c) => P(RING * Math.cos(OFF + c.k * TURN), RING * Math.sin(OFF + c.k * TURN), 22));
  const hub = P(0, 0, 22);
  function hit([x, y]) {
    if (Math.hypot((x - hub[0]) / 155, (y - hub[1]) / 125) > 1) return -1;
    let best = 0, bd = Infinity;
    spots.forEach((s, k) => { const d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, gap = (k, j) => Math.min((k - j + N) % N, (j - k + N) % N);
    act = a;
    let to = a < 0 ? 0 : FRONT + 0.24 - OFF - a * TURN;
    if (to < -Math.PI) to += Math.PI * 2;
    tset(rot, to, now, 0);
    tset(drop, a < 0 ? 4 : -12, now, 0);
    coins.forEach((c, k) => {
      tset(c.z, a < 0 ? REST[k] : [17, 8, 3, 0, 0][gap(k, a)], now, from < 0 ? 0 : gap(k, from) * stag);
      c.sil.classList.toggle("hi", k === a);
    });
    inn.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "coin " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cryptowallet",
  means: "A hardware wallet ringed by coins: the coin under the pointer comes round to the front and rises as one drops in the slot.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[90, 190], [200, 250], [310, 190], null],
  mount,
});
