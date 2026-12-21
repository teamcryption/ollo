/**
 * Cocktail mixing: a bar on one base. A back bar with a cabinet, a row of
 * seven bottles of different shapes and a shelf of tumblers above, and a
 * counter in front holding a shaker beside a coupe glass. The pointer picks a
 * bottle by where it stands: it lifts off the cabinet, its neighbours a
 * little, staggered from it, and the shaker tips to pour into the glass. At
 * rest the shaker stands lifted, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), with one linked part.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, put, rings, ringAt, run, solid,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const W = 130, N = 7, CZ = 24, TOP = 33, SX = 92, SY = 42, GX = 112;
const BH = [22, 18, 24, 20, 23, 17, 21], BR = [4.2, 5, 3.8, 4.6, 4, 5.4, 4.4], ML = [15, 25, 30, 35, 45, 50, 60];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-4, -4, -3], [W + 4, 58, -3], [W + 4, -4, -3], [-4, 58, -3], [0, 0, 74], [W, 0, 74]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, -4, -4, W + 4, 58, -3, 0, 4, 1.6);
  box(g, 0, 0, W, 3, 0, 72, 1.5, 0.8);
  box(g, 0, 3, W, 14, 0, CZ, 1.5, 0.8);
  mk("path", { d: open([P(0, 14, CZ - 6), P(W, 14, CZ - 6)]), class: "nf lo" }, g);
  // the tumbler shelf
  box(g, 0, 3, W, 12, 50, 52, 1, 0.6);
  for (let k = 0; k < 8; k++) { const x = 10 + k * 15.5; put(solid(g), prism(P, front, disc(x, 8, 3.2), disc(x, 8, 2.4), 52, 59)); }
  // bottles on the cabinet
  const bottles = BH.map((h, k) => {
    const x = 11 + k * 18, el = solid(g);
    return { k, x, h, r: BR[k], el, z: tween(0), last: NaN };
  });
  // the counter, the coupe and the shaker
  box(g, 0, 36, W, 52, 0, TOP - 3, 1.5, 0.8);
  box(g, -2, 34, W + 2, 54, TOP - 3, TOP, 1.5, 0.8);
  const shaker = mk("path", { class: "sil" }, g), shCr = mk("path", { class: "nf lo" }, g);
  const coupe = [];
  for (const [r, z] of [[3.5, 0], [1, 1], [1, 7], [6, 11], [7, 14]]) coupe.push(...ringAt(P, disc(GX, SY, r, 24), TOP + z));
  mk("path", { d: poly(hull(coupe)), class: "" }, g);
  const fill = mk("path", { class: "nf lo" }, g);
  const stream = mk("path", { class: "nf lo" }, g);
  const tilt = tween(12), lift = tween(6);

  function drawBottle(b, z) {
    if (z === b.last) return;
    b.last = z;
    const pts = [], s = CZ + z;
    for (const [rr, hh] of [[b.r, 0], [b.r, b.h * 0.62], [b.r * 0.4, b.h * 0.8], [b.r * 0.32, b.h]]) pts.push(...ringAt(P, disc(b.x, 8, rr), s + hh));
    b.el.sil.setAttribute("d", poly(hull(pts)));
    b.el.cr.setAttribute("d", open(ringAt(P, run(disc(b.x, 8, b.r - 0.8), front), s + b.h * 0.62)));
  }
  let lastS = "";
  function drawShaker(a, l) {
    const key = a.toFixed(2) + l.toFixed(2);
    if (key === lastS) return;
    lastS = key;
    const r = (a * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
    const w = (px, py, pz) => P(SX + px * c + pz * sn, SY + py, TOP + l - px * sn + pz * c);
    const ringW = (rr, z, keep) => circ(rr, 20).filter(keep || (() => true)).map((q) => w(q.u, q.v, z));
    let pts = [];
    for (const [rr, z] of [[5.5, 0], [6.5, 14], [4, 18], [3, 18.5], [3, 22]]) pts = pts.concat(ringW(rr, z));
    shaker.setAttribute("d", poly(hull(pts)));
    shCr.setAttribute("d", open(run(circ(6, 20), front).map((q) => w(q.u, q.v, 14))));
    const mouth = w(0, 0, 22), pour = a > 36;
    stream.setAttribute("d", pour ? open([mouth, P(GX, SY, TOP + 12)]) : "");
    const f = clamp01((a - 12) / 36);
    fill.setAttribute("d", f > 0.05 ? poly(ringAt(P, disc(GX, SY, 2 + 4 * f, 24), TOP + 9 + 4 * f)) : "");
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bottles) { drawBottle(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    drawShaker(tval(tilt, now), tval(lift, now));
    return moving || !tdone(tilt, now) || !tdone(lift, now);
  });
  bag.add(B.unregister);

  const mids = bottles.map((b) => P(b.x, 8, CZ + b.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 11 && Math.abs(mids[best][1] - sy) < 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bottles.forEach((b, k) => {
      const d = Math.abs(k - a), z = a < 0 ? 0 : d === 0 ? 10 : d === 1 ? 3 : 0;
      tset(b.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === a);
    });
    tset(tilt, a < 0 ? 12 : 48, now, 0); tset(lift, a < 0 ? 6 : 16, now, 0);
    shaker.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : ML[a] + "ml";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cocktailmixing",
  means: "A cocktail bar: the bottle under the pointer lifts off the back bar, its neighbours a little, and the shaker tips to pour.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[158, 127], [224, 160], [290, 193], null],
  mount,
});
