/**
 * Cliff village: white cube houses, some domed, some barrel-roofed, on four
 * terraces stepping down a cliff to the sea, with a stair running down beside
 * them. The pointer picks a terrace: its houses slide forward to the edge, and
 * those on the terraces above and below come part of the way, staggered from
 * it. At rest one terrace stands forward, bright. The slider is the stagger.
 *
 * The pattern: stepped parts, each tested on its own resting height.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, run, seg, tdone, tset, tval, tween,
  unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const TD = 31, TH = 21, Z0 = 6, XW = 92, X1 = 110, N = 4, FAV = 1, OUT = 14, HD = 15;
const REST = [2, 11, 4, 0], zOf = (k) => Z0 + (N - 1 - k) * TH;
// each house: where it starts, how wide, how high, and its roof: dome, barrel or flat
const HOUSES = [
  [[4, 20, 14, "d"], [28, 17, 20, "f"], [49, 22, 13, "b"], [75, 15, 17, "f"]],
  [[2, 17, 17, "f"], [23, 23, 13, "d"], [50, 15, 19, "f"], [69, 21, 13, "b"]],
  [[5, 22, 13, "b"], [31, 15, 18, "f"], [50, 22, 14, "d"], [76, 14, 14, "f"]],
  [[3, 15, 17, "f"], [22, 21, 12, "b"], [47, 15, 16, "f"], [66, 22, 13, "d"]],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const YE = N * TD, C = Cam(45, 0.5, 1.62);
  fit(C, [[-4, YE + 14, -3], [X1 + 4, -4, -3], [X1 + 4, YE + 14, -3], [0, 0, zOf(0) + 18], [30, 2, zOf(0) + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the sea, with a few ripples
  box(g, -4, -4, X1 + 4, YE + 14, -3, 0, 4, 1.6);
  line(g, [[8, 26, 5], [40, 64, 9], [78, 94, 5]].map(([a, b, y]) => seg(P(a, YE + y, 0), P(b, YE + y, 0))).join(""));

  /** One house: its walls, roof, door and windows, as functions of how far it has slid. */
  function house(p, [x, w, h, roof], y0, z) {
    const body = solid(p), top = roof === "f" ? null : solid(p), marks = line(p, ""), cx = x + w / 2;
    const draw = (o) => {
      const y = y0 + o, yf = y + HD, [a, i] = rings(x, y, x + w, yf, 1.2, roof === "f" ? 1.8 : 0.9);
      put(body, prism(P, front, a, i, z, z + h));
      if (roof === "d") {
        const r = HD / 2 - 0.6, c = P(cx, y + HD / 2, z + h), R = r * C.S, arc = [];
        for (let t = 0; t <= 24; t++) { const q = Math.PI + (t / 24) * Math.PI; arc.push([c[0] + R * Math.cos(q), c[1] + R * Math.sin(q)]); }
        put(top, { sil: poly(hull(ringAt(P, disc(cx, y + HD / 2, r), z + h).concat(arc))), crease: open(ringAt(P, run(disc(cx, y + HD / 2, r * 0.8), front), z + h + r * 0.58)) });
      } else if (roof === "b") {
        const r = HD / 2 - 0.5, end = (xx) => Array.from({ length: 19 }, (_, t) => P(xx, y + HD / 2 - r * Math.cos((t / 18) * Math.PI), z + h + r * 0.85 * Math.sin((t / 18) * Math.PI)));
        put(top, { sil: poly(hull(end(x + 0.8).concat(end(x + w - 0.8)))), crease: open(end(x + w - 1.6)) });
      }
      const at = (u, v) => P(u, yf, z + v), dx = x + 4.6, arch = Array.from({ length: 9 }, (_, t) => at(dx - 2.2 * Math.cos((t / 8) * Math.PI), 6 + 2.2 * Math.sin((t / 8) * Math.PI)));
      const win = (u, v) => poly([at(u, v), at(u + 2.8, v), at(u + 2.8, v + 3.6), at(u, v + 3.6)]);
      const side = (t, v) => poly([P(x + w, y + t, z + v), P(x + w, y + t + 2.8, z + v), P(x + w, y + t + 2.8, z + v + 3.6), P(x + w, y + t, z + v + 3.6)]);
      marks.setAttribute("d", open([at(dx - 2.2, 0.4), ...arch, at(dx + 2.2, 0.4)]) + win(x + w - 5.4, 4.6) + (h > 15 ? win(x + 3.2, 11.4) + win(x + w - 5.4, 11.4) : "") + side(6, h > 15 ? 10.5 : 5));
    };
    return { sil: [body.sil].concat(top ? [top.sil] : []), draw };
  }

  const tiers = HOUSES.map((list, k) => {
    const y = k * TD, z = zOf(k);
    box(g, 0, y, X1, y + TD, 0, z, 2, 1.4);
    // rock showing in the cliff's end and face
    if (z > 12) line(g, [[4, 0.3], [13, 0.62], [20, 0.4]].map(([t, f]) => open([P(X1, y + t, z * f), P(X1, y + t + 4, z * f - 2.4), P(X1, y + t + 8, z * f - 1.4)])).join(""));
    const grp = mk("g", {}, g), homes = list.map((h) => house(grp, h, y + 1, z));
    // the stair down to this terrace from the one above
    if (k > 0) for (let s = 0; s < 5; s++) box(g, XW + 4, y + s * 3.6, X1 - 3, y + (s + 1) * 3.6, z, z + TH * (1 - (s + 1) / 6), 0.5, 0.5);
    return { k, homes, a: tween(REST[k]), last: NaN };
  });

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of tiers) {
      const o = tval(t.a, now);
      if (o !== t.last) { t.last = o; for (const h of t.homes) h.draw(o); }
      if (!tdone(t.a, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  /** The terrace whose resting floor puts the pointer nearest its own middle. */
  function hit([sx, sy]) {
    let best = -1, bd = 26;
    for (let k = 0; k < N; k++) {
      const [x, y] = unproj(C, sx, sy, zOf(k) + 8), d = Math.abs(y - (k * TD + 12)) + Math.max(0, -x, x - X1);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const t of tiers) {
      const d = Math.abs(t.k - a);
      tset(t.a, a < 0 ? REST[t.k] : [OUT, 7, 2, 0][d], now, from < 0 ? 0 : Math.abs(t.k - from) * stag);
      for (const h of t.homes) for (const s of h.sil) s.classList.toggle("hi", t.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : (a + 1) * 4 + " homes";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hillfunicularvillage",
  means: "White cubes and domes on a terraced cliff: the houses on the terrace under the pointer slide out, the next terraces follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[246, 73], [175, 169], [139, 216], null],
  mount,
});
