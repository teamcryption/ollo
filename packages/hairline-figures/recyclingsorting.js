/**
 * Recycling bins: four bins on one kerb, each with a mouth cut to the shape of
 * what it takes: round for a bottle, a wide slot for newspaper, a small round
 * for a can, a square for a carton. The pointer picks a bin: it rolls
 * forward and its item stands up out of the mouth, the ones beside it rise
 * less, and the far ones roll back and drop right in, staggered from it. At rest the items wait at uneven heights, the
 * bottle highest, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is read against
 * the bins' rest centres, which never move.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PITCH = 41, HALF = 17, TOP = 58, N = 4, FAV = 0, REST = [27, 9, 12, 19], REACH = [34, 13, 4, 0], ROLL = 0.55;
const NAMES = ["glass", "paper", "cans", "carton"], COUNT = [12, 48, 30, 21];
const X1 = (N - 1) * PITCH + HALF;
const shift = (ring, x) => ring.map((q) => ({ ...q, u: q.u + x }));
// the mouths, and each item as layers [ring, z0, ring, z1] measured from its foot
const C8 = (r) => circ(r, 36), BOX = (a, b, r) => rrect(-a, -b, a, b, r);
const MOUTH = [C8(10), BOX(13, 5.5, 2), C8(9), BOX(10.5, 10.5, 2)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-HALF - 7, 41, -5], [X1 + 7, 41, -5], [X1 + 7, -24, -5], [0, 0, TOP + 38], [PITCH, 0, TOP + 34], [-HALF, -HALF, TOP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const [kr, ki] = rings(-HALF - 7, -24, X1 + 7, 41, 5, 1.6);
  put(solid(g), prism(P, front, kr, ki, -5, 0));

  /** One part between two levels of an item standing h proud: what is under the rim is cut away. */
  const part = (x, h, r0, z0, r1, z1) => {
    const base = TOP + 5 + h - 34, lo = Math.max(base + z0, TOP + 5), hi = base + z1;
    if (hi <= TOP + 5.05) return "";
    const t = (lo - base - z0) / (z1 - z0), cut = r0.map((q, i) => ({ u: x + q.u + (r1[i].u - q.u) * t, v: q.v + (r1[i].v - q.v) * t }));
    return poly(hull([...ringAt(P, cut, lo), ...ringAt(P, shift(r1, x), hi)]));
  };
  const at = (x, h, pts) => { const z = TOP + 5 + h - 34; return pts.every((q) => z + q[2] >= TOP + 5) ? open(pts.map(([u, v, w]) => P(x + u, v, z + w))) : ""; };
  const flat = (r, z) => [...r, r[0]].map((q) => [q.u, q.v, z]);

  // [outline parts], then [dim marks], for an item standing h proud
  const ITEMS = [
    (x, h) => [[part(x, h, C8(7), 0, C8(7), 17), part(x, h, C8(7), 17, C8(2.8), 25), part(x, h, C8(2.8), 25, C8(2.5), 32), part(x, h, C8(3.4), 31, C8(3.4), 35)], at(x, h, flat(C8(7), 5).filter((q) => q[0] + q[1] >= -0.5).sort((a, b) => b[0] - b[1] - a[0] + a[1]))],
    (x, h) => [[part(x, h, BOX(10.5, 3.2, 2.4), 0, BOX(10.5, 3.2, 2.4), 34)], at(x, h, flat(BOX(9, 1.6, 1.4), 34)) + [28, 23, 18, 13].map((z, i) => at(x, h, [[-7.5, 3.2, z], [i ? 7.5 : 2, 3.2, z]])).join("")],
    (x, h) => [[part(x, h, C8(6.6), 4, C8(6.6), 31), part(x, h, C8(6.6), 31, C8(5.4), 34)], at(x, h, flat(C8(4.3), 34)) + at(x, h, [[-2.4, 0.6, 34], [2.4, 0.6, 34]])],
    (x, h) => [[part(x, h, BOX(7.5, 7.5, 1), 0, BOX(7.5, 7.5, 1), 23), part(x, h, BOX(7.5, 7.5, 1), 23, BOX(7.5, 0.8, 0.5), 31), part(x, h, BOX(7.5, 0.8, 0.5), 31, BOX(7.5, 0.8, 0.5), 35)], at(x, h, [[-7, 7.5, 23], [7.5, 7.5, 23], [7.5, -7, 23]])],
  ];

  const bins = Array.from({ length: N }, (_, k) => {
    const x = k * PITCH, grp = mk("g", {}, g), R = (a, r) => shift(rrect(-a, -a, a, a, r), x);
    const body = solid(grp);
    put(body, { sil: poly(hull([...ringAt(P, R(HALF - 3, 4), 0), ...ringAt(P, R(HALF - 0.8, 5), TOP)])), crease: "" });
    // the emptying door, and the mouth's own shape pressed into it
    const yf = (z) => HALF - 3 + (2.2 * z) / TOP, face = (u, z) => P(x + u, yf(z), z);
    line(grp, poly(rrect(-10.5, 7, 10.5, 48, 2.5).map((q) => face(q.u, q.v))));
    line(grp, poly(MOUTH[k].map((q) => face(q.u * 0.58, 31 + q.v * 0.58))), "nf");
    const lid = solid(grp);
    put(lid, prism(P, front, R(HALF + 0.6, 5), R(HALF - 1, 4), TOP, TOP + 5));
    const m = shift(MOUTH[k], x);
    line(grp, poly(ringAt(P, m, TOP + 5)), "sil");
    // the far wall of the mouth, seen inside it
    line(grp, open(ringAt(P, run(m.map((q) => ({ ...q, u: x + (q.u - x) * 0.86, v: q.v * 0.86 })), (q) => !front(q)), TOP + 3.4)));
    const parts = [0, 1, 2, 3].map(() => line(grp, "", "sil")), marks = line(grp, "");
    return { k, x, grp, lid, parts, marks, t: tween(REST[k]), drawn: NaN };
  });

  function draw(b, h) {
    if (h === b.drawn) return;
    b.drawn = h;
    const o = P(0, 0, 0), f = P(0, h * ROLL, 0);
    b.grp.setAttribute("transform", `translate(${(f[0] - o[0]).toFixed(2)} ${(f[1] - o[1]).toFixed(2)})`);
    const [parts, marks] = ITEMS[b.k](b.x, b.k === 2 ? h * 0.88 : h);
    b.parts.forEach((el, i) => el.setAttribute("d", parts[i] || ""));
    b.marks.setAttribute("d", marks);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bins) { draw(b, tval(b.t, now)); if (!tdone(b.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = bins.map((b) => P(b.x, 0, TOP / 2));
  function hit([sx, sy]) {
    const k = mids.reduce((a, m, i) => (Math.abs(m[0] - sx) < Math.abs(mids[a][0] - sx) ? i : a), 0);
    return Math.abs(mids[k][0] - sx) < 46 && Math.abs(mids[k][1] - sy) < 125 ? k : -1;
  }
  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(0, act);
    act = a;
    for (const b of bins) {
      tset(b.t, a < 0 ? REST[b.k] : REACH[Math.abs(b.k - a)], now, Math.abs(b.k - from) * step);
      const on = b.k === (a < 0 ? FAV : a);
      for (const el of [...b.parts, b.lid.sil]) el.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : COUNT[a] + " " + NAMES[a];
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { step = v; }, destroy: bag.dispose };
}

hairline({
  name: "recyclingsorting",
  means: "Four recycling bins with mouths cut to shape: the one at the pointer rolls out with its item up, the others drop theirs in.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[235, 133], [136, 84], [284, 158], null],
  mount,
});
