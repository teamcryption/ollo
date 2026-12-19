/**
 * Shakuhachi: one bamboo flute lying on two low cradles, flared at the root
 * end, a blowing edge at the other, five finger holes along its top, each
 * under a round finger pad. The pointer picks a hole by where it stands: the
 * pads lift one by one from the root end up to it, staggered from the
 * pointer, and the chosen pad is bright. At rest the first pad is lifted.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the hole
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -66, X1 = 62, Z = 12, R0 = 6, R1 = 4.4, HX = [-36, -21, -6, 9, 24], LIFT = 9;
const rad = (x) => R0 + (R1 - R0) * (x - X0) / (X1 - X0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[X0, -8, 0], [X1, 8, 0], [X0, 0, Z + R0], [X1, 0, Z + R1 + LIFT + 4]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ring = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), Z + r * Math.sin(t)); });
  const arc = (x, r) => Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (0.2 + 0.6 * i / 8); return P(x, r * Math.cos(t), Z + r * Math.sin(t)); });
  const disc = (r, x, y) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // cradles, the tube, its joints and blowing edge, then the holes and their pads
  for (const x of [-44, 34]) { const [o, i] = rings(x - 4, -9, x + 4, 9, 2, 0.8); put(solid(g), prism(P, front, o, i, 0, Z - 2)); }
  mk("path", { class: "sil", d: poly(hull(ring(X0, R0).concat(ring(X1, R1)))) }, g);
  mk("path", { class: "nf lo", d: [-50, -10, 40].map((x) => "M" + arc(x, rad(x)).map((p) => p.join(",")).join("L")).join("") + poly(ring(X1, R1)) }, g);
  mk("path", { class: "nf lo", d: seg(P(X1 - 3, -2.5, Z + R1 - 0.3), P(X1, -2.5, Z + R1)) }, g);
  const pads = HX.map((x, k) => {
    const top = Z + rad(x);
    mk("path", { class: "nf lo", d: poly(circ(1.6, 14).map((q) => P(x + q.u, q.v, top))) }, g);
    return { k, x, top, el: solid(g), z: tween(k === 0 ? LIFT : 0), last: "" };
  });

  function draw(p, z) {
    const key = z.toFixed(2);
    if (key === p.last) return false;
    p.last = key;
    put(p.el, prism(P, front, disc(2.8, p.x, 0), disc(2, p.x, 0), p.top + z, p.top + z + 1.4));
    return true;
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pads) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The hole whose resting middle is nearest the pointer's x on screen; -1 off the flute. */
  const mids = pads.map((p) => P(p.x, 0, p.top));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    pads.forEach((p, k) => {
      tset(p.z, a < 0 ? (k === 0 ? LIFT : 0) : k <= a ? LIFT : 0, now, a < 0 ? 0 : Math.abs(k - a) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? 0 : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) + " open";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "shakuhachi",
  means: "A bamboo flute with five finger pads: they lift one by one from the root end up to the hole under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[150, 122], [192, 143], [234, 165], null],
  mount,
});
