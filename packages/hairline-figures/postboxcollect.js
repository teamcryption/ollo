/**
 * Postbox collection: a round pillar postbox on its plinth, a domed cap
 * with a lip, a letter slot under it and a collection door on its front,
 * and a mail sack on the pavement before it. The pointer over the box opens
 * the door and letters fly out into the sack, one after another; the higher
 * the pointer, the more letters. At rest the door is shut but for a crack,
 * the sack holds two letters, and the slot is bright. The slider is the
 * stagger.
 *
 * The pattern: a single object answering; the hit is a fixed screen box of
 * the rest pose, the count read from the pointer's height on it.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 12, H = 44, SX = 33, SY = 3, N = 4, HA = rad(71), DA = rad(19);
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-15, -15, 0], [SX + 12, SY + 12, 0], [-15, 15, 0], [SX + 12, SY - 12, 0], [0, 0, 54]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(14.5, 40), circ(13.3, 40), 0, 3));
  const body = solid(g);
  put(body, prism(P, front, circ(R, 40), circ(R - 1.2, 40), 3, H));
  // the cap: a lip, then a dome
  const cap = solid(g), cp = [];
  for (const [r, z] of [[13.6, H], [13.6, H + 2.4], [12, H + 4.5], [9, H + 7], [5, H + 8.4]]) cp.push(...ringAt(P, circ(r, 40), z));
  cap.sil.setAttribute("d", poly(hull(cp)));
  cap.cr.setAttribute("d", open(ringAt(P, run(circ(13.6, 40), front), H + 2.4)));
  // points on the drum's surface
  const onR = (a, z, r = R + 0.15) => [r * Math.cos(a), r * Math.sin(a), z];
  const arc = (a0, a1, z, n = 10) => Array.from({ length: n + 1 }, (_, i) => onR(lerp(a0, a1, i / n), z));
  const slot = mk("path", { class: "nf", d: poly(arc(rad(26), rad(64), 39).concat(arc(rad(64), rad(26), 36.6)).map((p) => P(...p))) }, g);
  mk("path", { class: "nf lo", d: poly(arc(HA, DA, 30).concat(arc(DA, HA, 10)).map((p) => P(...p))) }, g);
  // the door, hinged on its left edge
  const door = mk("path", { class: "sil" }, g), knob = mk("path", { class: "nf lo" }, g);
  const doorPts = arc(HA, DA, 30).concat(arc(DA, HA, 10)), hx = R * Math.cos(HA), hy = R * Math.sin(HA);
  const dA = tween(0.18);
  let lastA = NaN;
  function drawDoor(a) {
    if (a === lastA) return;
    lastA = a;
    const c = Math.cos(a), s = Math.sin(a), rot = ([x, y, z]) => P(hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c, z);
    door.setAttribute("d", poly(doorPts.map(rot)));
    const k = onR(DA + rad(6), 20, R + 0.6);
    knob.setAttribute("d", open([rot([k[0], k[1], 18.6]), rot([k[0], k[1], 21.4])]));
  }

  // letters: flat cards in the plane facing the viewer, flying from the door to the sack
  const tx = -Math.SQRT1_2, ty = Math.SQRT1_2;
  const card = (cx, cy, cz, tilt) => {
    const c = Math.cos(tilt), s = Math.sin(tilt), out = [];
    for (const [u, w] of [[-4.5, -3], [4.5, -3], [4.5, 3], [-4.5, 3]]) { const uu = u * c - w * s, ww = u * s + w * c; out.push(P(cx + tx * uu, cy + ty * uu, cz + ww)); }
    return poly(out);
  };
  const lg = mk("g", {}, g);
  mk("path", { d: card(SX - 2, SY + 1, 20, 0.3) + card(SX + 2, SY - 2, 21, -0.25) }, lg);
  const letters = [];
  for (let k = 0; k < N; k++) letters.push({ k, el: mk("path", {}, lg), t: tween(0), last: NaN });
  function drawLetter(L, t) {
    if (t === L.last) return;
    L.last = t;
    if (t < 0.02) { L.el.setAttribute("d", ""); return; }
    const ox = (L.k - 1.5) * 2.4;
    L.el.setAttribute("d", card(lerp(9, SX + ox, t), lerp(9, SY - ox, t), lerp(20, 21 + L.k * 0.6, t) + 12 * Math.sin(Math.PI * t), (L.k % 2 ? 1 : -1) * (0.2 + 1.2 * t)));
  }
  // the sack, open at the top
  const sack = solid(g), sp = [];
  for (const [r, z] of [[8, 0], [10.5, 4], [11, 10], [9.6, 16]]) sp.push(...ringAt(P, disc(SX, SY, r), z));
  sack.sil.setAttribute("d", poly(hull(sp)));
  sack.cr.setAttribute("d", poly(ringAt(P, disc(SX, SY, 9.6), 16)));

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(dA, now);
    drawDoor(tval(dA, now));
    letters.forEach((L) => { drawLetter(L, tval(L.t, now)); if (!tdone(L.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const box = [[-14, -14, 0], [14, 14, 0], [-14, 14, 0], [14, -14, 0], [0, 0, H + 8]].map((p) => P(...p));
  const bx0 = Math.min(...box.map((p) => p[0])), bx1 = Math.max(...box.map((p) => p[0]));
  const by0 = Math.min(...box.map((p) => p[1])), by1 = Math.max(...box.map((p) => p[1]));
  function hit([sx, sy]) {
    if (sx < bx0 || sx > bx1 || sy < by0 || sy > by1) return -1;
    return clamp(Math.ceil(((by1 - sy) / (by1 - by0)) * N), 1, N);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    tset(dA, a < 0 ? 0.18 : 1.9, now, 0);
    letters.forEach((L, k) => tset(L.t, k < a ? 1 : 0, now, a < 0 ? (N - 1 - k) * stag : 200 + k * stag));
    door.classList.toggle("hi", a > 0);
    slot.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "letters " + a;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "postboxcollect",
  means: "A pillar postbox and a mail sack: the door swings open and letters fly into the sack; the higher the pointer, the more letters.",
  rules: [1, 2, 5, 8],
  range: [40, 90, 160],
  tour: [[172, 190], [172, 140], [172, 93], null],
  mount,
});
