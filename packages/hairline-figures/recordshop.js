/**
 * Record shop: a wall of sleeves on ledges, a listening post with two decks
 * and headphones on hooks, and a long browser of three bins on the floor. The
 * pointer flicks through the bins: the sleeve under it rises and shows its
 * record, and the sleeves around it come up less with distance. At rest one
 * sleeve in the middle bin stands pulled, bright. The slider is how high they
 * come.
 *
 * The pattern: a falloff over a field (terrain), one spring per sleeve; the
 * hit is read on the bins' top, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer,
  poly, prism, proj, put, register, ringAt, rings, rrect, seg, solid, spring,
  stepS, unproj,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // circles on the planes y = y and x = x
  const oy = (y, x, z, r, n = 28) => poly(circ(r, n).map((q) => P(x + q.u, y, z + q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, g, line, wire, box, cyl, fy, fx, oy, top };
}

const X0 = 28, BIN = 27, Y0 = 46, STEP = 6.2, N = 8, TOP = 22, LOW = 5, OUT = 27, FAV = 2 * N + 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, wire, box, cyl, fy, fx, oy, top } = kit(svg, 1.78, 112, 102, 82);
  let reach = value;

  // the sleeve wall: two ledges of covers, each with its own picture
  const art = [
    (x, z) => oy(4, x + 9, z + 9, 6) + oy(4, x + 9, z + 9, 2),
    (x, z) => [4, 8, 12].map((k) => seg(P(x + 3, 4, z + k + 1), P(x + 15, 4, z + k + 1))).join(""),
    (x, z) => poly(fillet([P(x + 3, 4, z + 4), P(x + 15, 4, z + 4), P(x + 9, 4, z + 14)], [1, 1, 1], 3)),
    (x, z) => oy(4, x + 6.5, z + 9, 4) + oy(4, x + 11.5, z + 9, 4),
  ];
  for (const [row, z] of [[0, 30], [1, 56]]) {
    box(g, 20, 0, 108, 6, z - 2.4, z, 0.8, 0.5);
    for (let i = 0; i < 4; i++) { const x = 23 + i * 21.4; line(g, fy(4, x, z, x + 18, z + 18, 0.8), ""); line(g, art[(i + row * 2 + (row && i > 1 ? 1 : 0)) % 4](x, z)); }
  }

  // the listening post: a counter, two decks, headphones on their hooks
  box(g, 0, 20, 20, 92, 0, 28, 1.6);
  for (const y of [24, 59]) {
    line(g, fx(20, y, 4, y + 29, 24, 1.2));
    box(g, 2, y, 18, y + 28, 28, 32, 1.4);
    cyl(g, 10, y + 18, 7.4, 32, 33.4, 1); line(g, poly(ringAt(P, disc(10, y + 18, 2.4, 20), 33.4)), "nf");
    wire(g, [[5, y + 4, 34], [12, y + 5, 34], [13, y + 13, 34]], "nf sil");
    const m = y + 15, z = 58;
    line(g, seg(P(0, m, z + 11), P(3, m, z + 11)), "nf sil");
    for (const r of [9.4, 11]) wire(g, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [2, m + r * Math.cos(a), z + r * Math.sin(a)]; }), "nf sil");
    for (const s of [-1, 1]) { line(g, poly(hull([0, 5].flatMap((x) => circ(5, 20).map((q) => P(1 + x, m + s * 9.6 + q.u * 0.55, z - 3 + q.v))))), "sil"); line(g, poly(circ(3.4, 18).map((q) => P(6, m + s * 9.6 + q.u * 0.55, z - 3 + q.v)))); }
  }

  // the browser: a plinth, the case, three open bins
  box(g, X0 + 3, 45, X0 + 3 * BIN - 3, 92, 0, 4);
  box(g, X0, 40, X0 + 3 * BIN, 95, 4, TOP, 1.6);
  for (let b = 0; b < 3; b++) {
    const x = X0 + b * BIN;
    line(g, top(TOP, x + 1.4, 42, x + BIN - 1.4, 93, 0.8), "nf");
    line(g, fy(95, x + 2.4, 6.4, x + BIN - 2.4, 19.6, 1)); line(g, oy(95, x + BIN / 2, 13, 5) + oy(95, x + BIN / 2, 13, 1.4));
  }
  // every sleeve is drawn only above the bin's top; nearer ranks are painted later
  const items = [];
  for (let j = 0; j < N; j++) for (let b = 0; b < 3; b++) {
    const p = mk("g", {}, g);
    items.push({ i: b * N + j, b, j, x: X0 + b * BIN + BIN / 2, y: Y0 + j * STEP, disc: line(p, "", ""), hole: line(p, ""), sil: line(p, "", "sil"), art: line(p, ""), h: spring(LOW), last: NaN });
  }
  const fall = (it, f) => Math.exp(-(((it.j - (f % N)) / 3.6) ** 2) - ((it.b - Math.floor(f / N)) * 0.58) ** 2);
  function draw(it, h) {
    const z = TOP + h, w = 11, cut = (r, up) => poly(circ(r, 32).map((q) => P(it.x + q.u, it.y, Math.max(TOP, z - 10.8 + up + q.v))));
    const peek = clamp((h - 9) * 0.5, 0, 8);
    it.disc.setAttribute("d", peek ? cut(10.2, peek) : ""); it.hole.setAttribute("d", peek ? cut(7.8, peek) : "");
    it.sil.setAttribute("d", poly(fillet([P(it.x - w, it.y, TOP), P(it.x + w, it.y, TOP), P(it.x + w, it.y, z), P(it.x - w, it.y, z)], [0.1, 0.1, 2, 2], 3)));
    it.art.setAttribute("d", h > 9 ? cut(6.4, 0) : "");
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const it of items) { if (stepS(it.h, dt)) m = true; if (it.h.x !== it.last) draw(it, it.last = it.h.x); }
    return m;
  });
  bag.add(B.unregister);

  function pick(p) {
    let act = FAV;
    if (p) { const [x, y] = unproj(C, p[0], p[1], TOP + LOW); act = clamp(Math.floor((x - X0) / BIN), 0, 2) * N + clamp(Math.round((y - Y0) / STEP), 0, N - 1); }
    for (const it of items) {
      it.h.t = LOW + ((it.i * 5) % 3) * 0.7 + (p ? OUT * reach : 15) * fall(it, act) ** (p ? 1 : 5);
      it.sil.classList.toggle("hi", it.i === act);
    }
    read.textContent = p ? "record " + (act + 1) : "rest";
    B.wake();
  }
  pick(null);
  for (const it of items) it.h.x = it.h.t;
  bag.add(pointer(stage, { move: pick, leave: () => pick(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "recordshop",
  means: "A record shop cut open: the sleeve under the pointer rises from its bin and shows its record, its neighbours less.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[170, 190], [225, 225], [140, 220], null],
  mount,
});
