/**
 * Underfloor heating: a room edge cut open. A serpentine of warm-water pipe
 * lies on the screed, fed from a manifold in the wall, and seven floorboards
 * lie across it. The board under the pointer slides back along the floor and
 * bares the pipe; the boards beside it follow less, staggered from it. At
 * rest the boards stand staggered, one of them bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a row of strips. A tween per board; the hit is
 * read on the plane of the boards, which never moves.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 144, D = 91, N = 7, BW = D / N, BL = 72, Z = 4, MAXX = L - BL - 3, FAV = 4;
const REST = [60, 46, 66, 52, 24, 44, 62];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-5, -5, -8], [L, D, -8], [L, -5, -8], [-5, D, -8], [-5, -5, 44], [L, -5, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const line = (d, cls) => mk("path", { d, class: cls }, g);

  // the slab, with the insulation line on its two cut faces, and the wall behind
  box(-5, -5, L, D, -8, 0, 2, 1.2);
  line(open([P(-4, D, -4), P(L - 1, D, -4)]) + open([P(L, D - 1, -4), P(L, -4, -4)]), "nf lo");
  box(-5, -5, L, 0, 0, 44, 1.2, 1);
  line(seg(P(-4, 0, 5), P(84, 0, 5)), "nf lo");
  // the manifold: an open cabinet in the wall, two headers, their valves and tails
  const face = (u0, z0, u1, z1, r) => poly(rrect(u0, z0, u1, z1, r, 4).map((q) => P(q.u, 0, q.v)));
  const VX = [96, 104, 112, 120, 128];
  line(face(86, 5, 138, 39, 2), "sil");
  line(face(88.5, 7.5, 135.5, 36.5, 1), "nf lo");
  line(VX.map((x) => seg(P(x, 0, 28), P(x, 0, 8))).join(""), "nf lo");
  line(face(91, 27, 133, 31.5, 2), "");
  line(face(91, 16, 133, 20.5, 2), "");
  for (const x of VX) line(poly(circ(2, 16).map((q) => P(x + q.u, 0, 29.2 + q.v))), "");

  // the pipe: one band with round bends, from the wall and on under the boards
  const xs = [], R = 5.6, Y0 = 13, Y1 = D - 10;
  for (let x = 134; x > 8; x -= 2 * R) xs.push(x);
  const mid = [{ x: xs[0], y: 1, nx: 1, ny: 0 }];
  xs.forEach((x, k) => {
    const down = k % 2 === 0, cy = down ? Y1 : Y0;
    if (k === xs.length - 1) { mid.push({ x, y: cy, nx: down ? 1 : -1, ny: 0 }); return; }
    for (let j = 0; j <= 10; j++) {
      const a = (Math.PI * j) / 10, c = Math.cos(a), s = Math.sin(a) * (down ? 1 : -1);
      mid.push({ x: x - R + R * c, y: cy + R * s, nx: down ? c : -c, ny: down ? s : -s });
    }
  });
  const side = (w) => mid.map((m) => P(m.x + m.nx * w, m.y + m.ny * w, 1.5));
  line(poly(side(1.5).concat(side(-1.5).reverse())), "sil");

  const boards = REST.map((s, k) => {
    const el = solid(g);
    return { k, el, grain: mk("path", { class: "nf lo" }, el.g), s: tween(s), last: NaN };
  });
  function draw(b, s) {
    const y0 = b.k * BW + 0.5, y1 = (b.k + 1) * BW - 0.5, m = (y0 + y1) / 2, z = Z + 3.4;
    const [r, i] = rings(s, y0, s + BL, y1, 1, 0.9);
    put(b.el, prism(P, front, r, i, Z, z));
    b.grain.setAttribute("d", seg(P(s + 8, m - 1.5, z), P(s + 34, m - 1.5, z)) + seg(P(s + 26, m + 1.8, z), P(s + BL - 8, m + 1.8, z)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boards) {
      const s = tval(b.s, now);
      if (s !== b.last) { draw(b, s); b.last = s; }
      if (!tdone(b.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z + 3.4);
    return x < -4 || x > L + 4 || y < 0 || y >= D ? -1 : Math.floor(y / BW);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    boards.forEach((b, k) => {
      const d = Math.abs(k - a), s = a < 0 ? REST[k] : d === 0 ? 2 : d === 1 ? 12 : d === 2 ? 30 : d === 3 ? 50 : MAXX;
      tset(b.s, s, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${(MAXX - 2) * 2} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "underfloorheating",
  means: "A floor cut open over its heating pipe: the board under the pointer slides back and bares the loops, and its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[172, 118], [225, 199], [234, 262], null],
  mount,
});
