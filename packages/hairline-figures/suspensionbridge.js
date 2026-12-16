/**
 * Suspension bridge: two tall portal towers standing in the water, main
 * cables sweeping between them, hangers, and a long deck from shore to shore.
 * The pointer sends a wave through the deck; its crest, bright, stays under
 * the pointer and the cables give with it. At rest a small swell sits off
 * centre. The slider is how high the wave stands.
 *
 * The pattern: one bump with a floor, its place and its height on springs.
 */
const {
  Cam, clamp, facing, fit, fillet, open, poly, prism, proj, rings, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const L = 220, TW = [52, 168], TOP = 92, DZ = 30, Y0 = 18, Y1 = 42, M = 110;
const XS = [...Array(L / 2 + 1)].map((_, i) => i * 2);
const HANG = [...Array(21)].map((_, i) => 10 + i * 10).filter((x) => TW.every((t) => Math.abs(x - t) > 5));
const REST = [124, 5];

const calm = (x) => { const d = clamp(Math.min(x, L - x, ...TW.map((t) => Math.abs(x - t))) / 22, 0, 1); return d * d * (3 - 2 * d); };
const wave = (x, c, a) => a * calm(x) * Math.exp(-(((x - c) / 44) ** 2)) * Math.cos((x - c) / 14);
const cable = (x) => {
  if (x > TW[0] && x < TW[1]) return 40 + (TOP - 40) * ((x - M) / (M - TW[0])) ** 2;
  const t = (x <= TW[0] ? x : L - x) / TW[0];
  return DZ + 1 + (TOP - DZ - 1) * (0.55 * t + 0.45 * t * t);
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-8, 62, 0], [L + 8, -2, 0], [L + 8, 62, 0], [TW[0], 12, TOP + 4], [TW[1], 12, TOP + 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the water, its ripples, the two shores
  box(g, -8, -2, L + 8, 62, 0, 5, 4, 1.5);
  line(g, [[24, 8, 16], [84, 4, 20], [120, 10, 14], [72, 55, 22], [104, 50, 12], [140, 56, 18], [30, 56, 10], [184, 54, 14]].map(([x, y, w]) => seg(P(x, y, 5), P(x + w, y, 5))).join(""));
  box(g, -8, 4, 14, 56, 5, DZ - 5, 4, 1.4);
  box(g, L - 14, 4, L + 8, 56, 5, DZ - 5, 4, 1.4);
  // far cable, far legs
  const farC = line(g, "", "nf"), farH = line(g, "");
  for (const x of TW) { box(g, x - 8, 7, x + 8, 53, 5, 11, 5, 1.2); box(g, x - 4, 11, x + 4, 17.6, 11, TOP, 1.2); }
  const deck = line(g, "", "sil"), edge = line(g, ""), mid = line(g, ""), crest = line(g, "", "nf sil hi");
  // span, tower, span, tower, span: the near cable runs into each tower and out of it
  const spans = [[0, TW[0] - 4], [TW[0] + 4, TW[1] - 4], [TW[1] + 4, L]].map(([x0, x1], k) => {
    const s = { x0, x1, hang: line(g, ""), rope: line(g, "", "nf sil") }, x = TW[k];
    if (k > 1) return s;
    box(g, x - 4, 42.4, x + 4, 49, 11, TOP, 1.2);
    box(g, x - 3, 16.6, x + 3, 43.4, 56, 62, 0.8, 0.6);
    box(g, x - 5, 10, x + 5, 50, TOP - 8, TOP, 1.6);
    return s;
  });
  // a small sailing boat on the near water
  const bx = 112, by = 54;
  line(g, poly(fillet([P(bx - 9, by, 9), P(bx + 11, by, 9), P(bx + 6, by, 5), P(bx - 6, by, 5)], [1, 1, 3, 3], 3)), "sil");
  line(g, poly(fillet([P(bx, by, 10.5), P(bx, by, 25), P(bx + 8, by, 10.5)], [0.6, 1, 1], 3)), "");

  const c = spring(REST[0]), a = spring(REST[1]);
  let lc = NaN, la = NaN;
  function draw() {
    if (c.x === lc && a.x === la) return;
    lc = c.x; la = a.x;
    const w = (x) => wave(x, lc, la), dz = (x) => DZ + w(x), cz = (x) => cable(x) + 0.55 * w(x);
    const along = (y, f, xs = XS) => xs.map((x) => P(x, y, f(x)));
    const low = (x) => dz(x) - 4.6;
    deck.setAttribute("d", poly([...along(Y0, dz), P(L, Y0, DZ - 4.6), ...along(Y1, low).reverse(), P(0, Y1, DZ)]));
    edge.setAttribute("d", open([...along(Y1, dz), P(L, Y0, DZ)]));
    mid.setAttribute("d", XS.filter((x) => x % 12 === 4 && x < L - 6).map((x) => seg(P(x, 30, dz(x)), P(x + 6, 30, dz(x + 6)))).join(""));
    farC.setAttribute("d", open(along(15, cz)));
    farH.setAttribute("d", HANG.map((x) => seg(P(x, 15, cz(x)), P(x, Y0, dz(x)))).join(""));
    for (const s of spans) {
      s.rope.setAttribute("d", open(along(45, cz, XS.filter((x) => x >= s.x0 && x <= s.x1))));
      s.hang.setAttribute("d", HANG.filter((x) => x > s.x0 && x < s.x1).map((x) => seg(P(x, 45, cz(x)), P(x, Y1, dz(x)))).join(""));
    }
    const lit = [...Array(19)].map((_, i) => clamp(lc - 18 + i * 2, 0, L));
    crest.setAttribute("d", open(along(Y1, dz, lit)));
  }
  const B = register(stage, (dt) => { const m = stepS(c, dt), n = stepS(a, dt); draw(); return m || n; });
  bag.add(B.unregister);

  function leave() { [c.t, a.t] = REST; read.textContent = "rest"; B.wake(); }
  function move([px]) {
    // only where the pointer stands along the bridge counts: its screen x
    c.t = clamp((px - C.ox) / C.S / Math.SQRT1_2 + 30, 12, L - 12);
    a.t = reach;
    read.textContent = Math.round(Math.max(...XS.map((x) => wave(x, c.t, a.t))) * 5) + " cm";
    B.wake();
  }
  draw(); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "suspensionbridge",
  means: "A suspension bridge: a wave runs through the deck, its crest under the pointer, and the cables give with it.",
  rules: [1, 3, 5, 8],
  range: [5, 14, 16],
  tour: [[110, 130], [190, 170], [280, 210], null],
  mount,
});
