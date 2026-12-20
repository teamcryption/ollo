/**
 * Budget planner: four glass jars in a row, each told by the thing on its lid:
 * a house, a car, an apple, a beach parasol. One pile of coins is shared
 * between them. The pointer picks a jar: coins move to it from the others, its
 * plinth rises and theirs sink, staggered from it. At rest the house has the
 * biggest share, its coins bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 39, R = 14.5, JH = 40, COIN = 4;
const REST = [38, 16, 28, 18], NAME = ["home", "car", "food", "trips"], FAV = 0;
const share = (a, k) => (a < 0 ? REST[k] : k === a ? 52 : Math.round((48 * REST[k]) / (100 - REST[a])));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-21, -21, 0], [3 * STEP + 21, 21, 0], [3 * STEP + 21, -21, 0], [-21, 21, 0], [0, 0, 94], [3 * STEP, 0, 92]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const at = (x, r, n = 44) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));
  const box = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };
  const drum = (el, x, r, b, z0, z1) => put(el, prism(P, front, at(x, r), at(x, r - b), z0, z1));
  const set = (el, d) => el.setAttribute("d", d);
  box(solid(g), -21, -21, 3 * STEP + 21, 21, 9, 1.8, 0, 5);

  // the four tokens: each returns a function that draws it standing at height z
  const tokens = [
    (p, x) => {
      const b = solid(p), roof = mk("path", { class: "sil" }, p), cr = mk("path", { class: "nf lo" }, p);
      return (z) => {
        box(b, x - 8, -7, x + 8, 7, 1, 0.6, z, z + 9);
        const e = [[-10, -9], [-10, 9], [10, -9], [10, 9]].map(([u, v]) => P(x + u, v, z + 9)), a = P(x - 9, 0, z + 19), c = P(x + 9, 0, z + 19);
        set(roof, poly(hull([...e, a, c])));
        set(cr, seg(a, c) + seg(c, e[3]) + poly([[-3, 0], [-3, 6], [2, 6], [2, 0]].map(([u, h]) => P(x + u, 7, z + h))));
      };
    },
    (p, x) => {
      const b = solid(p), cab = solid(p), w = mk("path", { class: "sil" }, p);
      const wheel = (cx, z) => poly(circ(3.4, 20).map((q) => P(cx + q.u, 7.2, z + 3.4 + q.v)));
      return (z) => {
        box(b, x - 14, -7, x + 14, 7, 3, 0.8, z + 2.5, z + 9);
        box(cab, x - 8, -6, x + 6, 6, 2.5, 0.8, z + 9, z + 15);
        set(w, wheel(x - 8, z) + wheel(x + 8, z));
      };
    },
    (p, x) => {
      const b = mk("path", { class: "sil" }, p), cr = mk("path", { class: "nf lo" }, p), leaf = mk("path", { class: "sil" }, p);
      return (z) => {
        const c = P(x, 0, z + 8.5), s = C.S * 9.5;
        set(b, poly(circ(1, 48).map(({ u, v }) => { const a = Math.atan2(v, u), k = 1 - 0.2 * Math.exp(-(((a + Math.PI / 2) / 0.42) ** 2)) - 0.08 * Math.exp(-(((a - Math.PI / 2) / 0.3) ** 2)); return [c[0] + u * k * s * 1.06, c[1] + v * k * s]; })));
        const t = [c[0], c[1] - s * 0.78];
        set(cr, open([t, [t[0] + 1, t[1] - 6], [t[0] + 3, t[1] - 11]]));
        set(leaf, poly(Array.from({ length: 17 }, (_, i) => { const q = i / 16, m = q < 0.5 ? q * 2 : 2 - q * 2, h = Math.sin(m * Math.PI) * (q < 0.5 ? -3.2 : 3.2); return [t[0] + 3 + m * 13 + h * 0.4, t[1] - 5 - m * 6 + h]; })));
      };
    },
    (p, x) => {
      const pole = solid(p), top = mk("path", { class: "sil" }, p), cr = mk("path", { class: "nf lo" }, p);
      return (z) => {
        drum(pole, x, 1.3, 0.4, z, z + 14);
        const rim = ringAt(P, at(x, 14, 32), z + 12), a = P(x, 0, z + 22);
        set(top, poly(hull([...rim, ...ringAt(P, at(x, 8, 24), z + 18.5), a])));
        set(cr, [2, 6, 10, 30].map((i) => seg(a, rim[i])).join(""));
      };
    },
  ];

  const jars = NAME.map((_, k) => {
    const grp = mk("g", {}, g), x = k * STEP;
    const plinth = solid(grp), wall = mk("path", { class: "fo" }, grp), back = mk("path", { class: "lo" }, grp), coins = mk("path", { class: "sil" }, grp), rims = mk("path", { class: "nf lo" }, grp);
    const glass = mk("path", { class: "nf sil" }, grp), lid = solid(grp), tok = tokens[k](mk("g", {}, grp), x);
    return { x, plinth, wall, back, coins, rims, glass, lid, tok, v: tween(REST[k]), last: NaN };
  });
  function draw(j, v) {
    if (v === j.last) return;
    j.last = v;
    const z = 7 + v * 0.42, h = 3 + v * 0.62, body = at(j.x, R), c = at(j.x, 11);
    drum(j.plinth, j.x, 17, 1.4, 5, z);
    set(j.back, poly(ringAt(P, body, z)));
    set(j.coins, poly(hull([...ringAt(P, c, z), ...ringAt(P, c, z + h)])));
    let d = open(ringAt(P, run(at(j.x, 10), front), z + h));
    for (let q = COIN; q < h - 1; q += COIN) d += open(ringAt(P, run(c, front), z + q));
    set(j.rims, d);
    const glass = poly(hull([...ringAt(P, body, z), ...ringAt(P, body, z + JH - 4), ...ringAt(P, at(j.x, 12), z + JH)]));
    set(j.wall, glass);
    set(j.glass, glass);
    drum(j.lid, j.x, 13.5, 1.2, z + JH - 1, z + JH + 4);
    j.tok(z + JH + 4);
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const j of jars) { draw(j, tval(j.v, now)); if (!tdone(j.v, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = jars.map((j, k) => P(j.x, 0, 35 + REST[k] * 0.42));
  function hit([sx, sy]) {
    let best = -1, bd = 34;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return best >= 0 && Math.abs(mids[best][1] - sy) < 85 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    jars.forEach((j, k) => {
      tset(j.v, share(a, k), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      j.coins.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : NAME[a] + " 52%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "budgetplanner",
  means: "Four savings jars, for a house, a car, food and a holiday: coins move into the jar under the pointer from the others.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[120, 130], [195, 170], [275, 200], null],
  mount,
});
