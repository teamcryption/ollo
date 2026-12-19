/**
 * Material board: an interior designer's sample board with six finishes
 * laid out on it: a square of small tiles, a timber plank, a swatch of cloth
 * with pinked edges, a stone slab, a round metal pull and a paint card. The
 * pointer picks a sample: it rises off the board over its own outline, and
 * the samples near it rise a little, staggered by distance. At rest the
 * stone stands raised, bright. The slider is the stagger.
 *
 * The pattern: one of many lying on a plane; the hit is on the samples'
 * outlines at rest.
 */
const {
  Cam, circ, extremes, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, D = 92, Z = 5, LIFT = 34, FAV = 3;
const SAMPLES = [
  { name: "tile", box: [8, 8, 46, 46], h: 3.5, rest: 4 },
  { name: "timber", box: [54, 8, 116, 32], h: 5, rest: 0.4 },
  { name: "cloth", box: [8, 55, 46, 84], h: 1.2, rest: 1.5 },
  { name: "stone", box: [54, 41, 86, 84], h: 7, rest: 12 },
  { name: "metal", box: [93, 40, 115, 62], h: 3, rest: 2 },
  { name: "paint", box: [94, 68, 116, 85], h: 1.2, rest: 0.4 },
];

function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** The marks of a sample's own surface, as line runs of [x, y] on its top. */
function grain({ name, box: [a, b, c, d] }) {
  const out = [], w = c - a, h = d - b;
  if (name === "tile") for (let i = 1; i < 4; i++) out.push([[a + (w * i) / 4, b], [a + (w * i) / 4, d]], [[a, b + (h * i) / 4], [c, b + (h * i) / 4]]);
  if (name === "timber") for (let i = 1; i < 6; i++) {
    const l = [];
    for (let k = 0; k <= 24; k++) { const x = a + 2 + ((w - 4) * k) / 24, e = Math.exp(-(((x - a - 38) / 9) ** 2)); l.push([x, b + (h * i) / 6 + (i < 3 ? -2.2 : i > 3 ? 2.2 : 0) * e * (i === 1 || i === 5 ? 0.5 : 1)]); }
    if (i !== 3) out.push(l); else { out.push(l.slice(0, 12), l.slice(19)); out.push(circ(1, 20).concat(circ(1, 20)[0]).map((q) => [a + 38 + 5 * q.u, b + h / 2 + 2 * q.v])); }
  }
  if (name === "cloth") {
    for (let y = b + 5; y < d - 3; y += 5) out.push([[a + 4, y], [c - 4, y]]);
    for (let x = a + 6.5; x < c - 4; x += 5) out.push([[x, b + 3], [x, d - 3]]);
  }
  if (name === "stone") out.push(
    [[a + 2, b + 12], [a + 9, b + 15], [a + 15, b + 12], [a + 22, b + 17], [c - 2, b + 15]],
    [[a + 15, b + 12], [a + 18, b + 6], [a + 25, b + 2]],
    [[a + 2, b + 29], [a + 8, b + 27], [a + 14, b + 32], [a + 23, b + 29], [c - 2, b + 33]],
    [[a + 14, b + 32], [a + 12, b + 37], [a + 15, d - 2]]);
  if (name === "paint") out.push([[a + w / 3, b + 1], [a + w / 3, d - 1]], [[a + (2 * w) / 3, b + 1], [a + (2 * w) / 3, d - 1]]);
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [8, 8, Z + LIFT + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, Z));

  const items = SAMPLES.map((s) => {
    const [x0, y0, x1, y1] = s.box, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const disc = (r) => circ(r, 44).map((q) => ({ ...q, u: q.u + mx, v: q.v + my }));
    let [ring, inner] = s.name === "metal" ? [disc(11), disc(9.6)] : rings(x0, y0, x1, y1, 1.6, 1.1);
    // pinked edges: the cloth's outline steps in and out all round
    const pink = [];
    if (s.name === "cloth") {
      const edge = (p, q, n, ux, uy) => { for (let i = 0; i < n; i++) { const t = i / n, o = i % 2 ? 0 : 1.8; pink.push([p[0] + (q[0] - p[0]) * t + ux * o, p[1] + (q[1] - p[1]) * t + uy * o]); } };
      edge([x0, y0], [x1, y0], 16, 0, 1); edge([x1, y0], [x1, y1], 12, -1, 0); edge([x1, y1], [x0, y1], 16, 0, -1); edge([x0, y1], [x0, y0], 12, 1, 0);
    }
    mk("path", { class: "nf lo", d: poly(ringAt(P, ring, Z)) }, g);
    return { ...s, ring, inner, pink, disc, mx, my, marks: grain(s), z: tween(s.rest), last: NaN };
  });
  for (const it of items) {
    const grp = mk("g", {}, g);
    it.drop = mk("path", { class: "nf dash" }, grp);
    it.el = solid(grp);
    it.lines = mk("path", { class: "nf lo" }, grp);
    if (it.name === "metal") it.knob = solid(grp);
  }

  function draw(it, lift) {
    const z = Z + lift, zt = z + it.h;
    it.drop.setAttribute("d", lift < 3 ? "" : extremes(P, it.ring).map((q) => seg(P(q.u, q.v, Z), P(q.u, q.v, z))).join(""));
    if (it.pink.length) it.el.sil.setAttribute("d", poly(it.pink.map(([x, y]) => P(x, y, zt))));
    else put(it.el, prism(P, front, it.ring, it.inner, z, zt));
    it.lines.setAttribute("d", it.marks.map((l) => l.slice(1).map((q, i) => seg(P(l[i][0], l[i][1], zt), P(q[0], q[1], zt))).join("")).join(""));
    if (it.knob) put(it.knob, prism(P, front, it.disc(6), it.disc(4.8), zt, zt + 7));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) {
      const l = tval(it.z, now);
      if (l !== it.last) { draw(it, l); it.last = l; }
      if (!tdone(it.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each sample's outline in its rest pose, the nearest one first
  const outs = items.map((it) => hull(ringAt(P, it.ring, Z).concat(ringAt(P, it.ring, Z + it.rest + it.h))));
  function hit([sx, sy]) {
    for (let k = items.length - 1; k >= 0; k--) if (inside(outs[k], sx, sy)) return k;
    return -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const far = (o) => (o < 0 ? 0 : Math.hypot(it.mx - items[o].mx, it.my - items[o].my)), d = far(a);
      tset(it.z, a < 0 ? it.rest : k === a ? LIFT : d < 46 ? 8 : d < 62 ? 4 : 0.4, now, (far(from) / 40) * stag);
      const on = k === (a < 0 ? FAV : a);
      it.el.sil.classList.toggle("hi", on);
      if (it.knob) it.knob.sil.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : items[a].name;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "materialboard",
  means: "A board of material samples, tile, timber, cloth, stone, metal and paint: the one under the pointer rises off it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[179, 141], [264, 177], [224, 240], null],
  mount,
});
