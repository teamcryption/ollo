/**
 * Front panel: a rack-mounted minicomputer face, a row of ten toggle switches
 * under a row of indicator lamps, a run lamp at the left. The pointer picks a
 * switch by where it stands: every switch up to it flips up, the rest flip
 * down, staggered out from it, and each lamp lights as its switch passes.
 * At rest a few bits are set and the run lamp is bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (bookshelf), on a face plane.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, PIT = 13, W = N * PIT + 22, D = 24, H = 46, ZS = 15, ZL = 33, LL = 12, ANG = 40;
const REST = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1];
const X = (i) => 11 + PIT * i + PIT / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [W, D + LL, 0], [W, 0, 0], [0, D + LL, 0], [0, 0, H], [W, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ring, inner] = rings(0, 0, W, D, 4, 1.6);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  mk("path", { class: "lo", d: seg(P(4, D, 25), P(W - 4, D, 25)) }, g);
  const faceRing = (x, z, r) => poly(Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * Math.PI * 2;
    return P(x + r * Math.cos(t), D, z + r * Math.sin(t));
  }));
  const run = mk("path", { class: "dot", d: faceRing(7, ZL, 2.2) }, g);

  /** A lever from its pivot, as the hull of two rings round its axis. */
  function lever(q, d) {
    const u = [1, 0, 0], v = [0, -d[2], d[1]], pts = [];
    for (const [o, r] of [[0, 1.3], [LL, 2.1]]) {
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
        pts.push(P(q[0] + d[0] * o + c * u[0] + s * v[0], q[1] + d[1] * o + c * u[1] + s * v[1], q[2] + d[2] * o + c * u[2] + s * v[2]));
      }
    }
    return poly(hull(pts));
  }

  const sw = [];
  for (let i = 0; i < N; i++) {
    const x = X(i), lamp = mk("path", { class: REST[i] ? "dot m" : "dot off", d: faceRing(x, ZL, 2) }, g);
    mk("path", { class: "nf", d: faceRing(x, ZS, 2.8) }, g);
    sw.push({ x, lamp, lev: mk("path", { class: "sil" }, g), tw: tween(REST[i] ? 1 : -1), last: NaN, lit: !!REST[i] });
  }

  function draw(s, v) {
    if (v === s.last) return;
    s.last = v;
    const a = (v * ANG * Math.PI) / 180;
    s.lev.setAttribute("d", lever([s.x, D, ZS], [0, Math.cos(a), Math.sin(a)]));
    if ((v > 0) !== s.lit) { s.lit = v > 0; s.lamp.setAttribute("class", s.lit ? "dot m" : "dot off"); }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of sw) { draw(s, tval(s.tw, now)); if (!tdone(s.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const piv = sw.map((s) => P(s.x, D, ZS));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    piv.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 14 && Math.abs(piv[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    sw.forEach((s, k) => {
      tset(s.tw, a < 0 ? (REST[k] ? 1 : -1) : k <= a ? 1 : -1, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.lev.classList.toggle("hi", k === a);
    });
    run.setAttribute("class", a < 0 ? "dot" : "dot m");
    read.textContent = a < 0 ? "rest" : a + 1 + " bits";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "frontpanel",
  means: "A minicomputer front panel: switches flip up to the one under the pointer, and their lamps light along.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 80],
  tour: [[119, 146], [183, 178], [264, 219], null],
  mount,
});
