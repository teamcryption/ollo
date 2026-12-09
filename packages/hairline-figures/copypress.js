/**
 * Copy press: a cast-iron letter copying press, a heavy bed with a letter book
 * on it, two columns and a crosshead, a screw through the crosshead and a
 * spoked wheel on top. The pointer's height is how far to press: the wheel
 * turns on a spring and the platen lowers toward the book. At rest the platen
 * hangs part way down, the wheel's rim bright. The slider is how quickly the
 * press follows.
 *
 * The pattern: one continuous value (a spring) read from the pointer's height,
 * tested against the press's fixed screen box.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BOOK = 12, HI = 40, REST = 30, CH = 58, WZ = 76, WR = 22;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-32, -24, 0], [32, 24, 0], [32, -24, 0], [-32, 24, 0], [-WR, WR, WZ + 2], [WR, -WR, WZ + 2], [0, 0, WZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-32, -24, 32, 24, 0, 8, 3, 1.4);
  box(-20, -15, 20, 15, 8, BOOK, 1.5, 1);
  mk("path", { class: "lo nf", d: seg(P(-20, 15, 10), P(20, 15, 10)) }, g);
  box(-30, -4, -23, 4, 8, CH, 2, 0.8);
  // the moving parts: screw below the crosshead, then the platen
  const lowScrew = solid(g), platen = solid(g);
  box(23, -4, 30, 4, 8, CH, 2, 0.8);
  box(-32, -6, 32, 6, CH, CH + 7, 3, 1.2);
  put(solid(g), prism(P, front, disc(0, 0, 2.6), null, CH + 7, WZ));
  put(solid(g), prism(P, front, disc(0, 0, 4.5), disc(0, 0, 3.6), WZ - 2, WZ + 3));
  const spokes = mk("path", { class: "nf sil" }, g);
  const rimRing = circ(WR, 64), rim = mk("path", { class: "sil" }, g), rimIn = mk("path", { class: "lo nf" }, g);
  const ring2 = ringAt(P, rimRing, WZ), ring3 = ringAt(P, rimRing, WZ + 2.2);
  rim.setAttribute("d", poly(ring2) + poly(ring3));
  rim.setAttribute("class", "nf sil");
  rimIn.setAttribute("d", poly(ringAt(P, circ(WR - 1.6, 64), WZ + 2.2)));
  const [po, pi] = rings(-21, -16, 21, 16, 2.5, 1.2);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const top = P(0, 0, WZ + 4)[1], bot = P(0, 0, BOOK)[1], left = P(-32, 24, 0)[0], right = P(32, -24, 0)[0];
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const h = sp.x;
    put(lowScrew, prism(P, front, disc(0, 0, 2.6), null, h + 4, CH));
    put(platen, prism(P, front, po, pi, h, h + 4));
    const a = (HI - h) * 0.12, d = [];
    for (let i = 0; i < 4; i++) { const t = a + (i * Math.PI) / 2; d.push(seg(P(4 * Math.cos(t), 4 * Math.sin(t), WZ + 1), P((WR - 1) * Math.cos(t), (WR - 1) * Math.sin(t), WZ + 1))); }
    spokes.setAttribute("d", d.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    rim.classList.toggle("hi", over === null);
    platen.sil.classList.toggle("hi", over !== null);
    read.textContent = over !== null ? `${Math.round((over - BOOK) * 2)} mm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      if (p[0] < left - 10 || p[0] > right + 10 || p[1] < top - 20 || p[1] > bot + 40) over = null;
      else over = clamp(HI - (HI - BOOK) * ((p[1] - top) / (bot - top)), BOOK, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "copypress",
  means: "A letter copying press: the spoked wheel turns and the platen lowers toward the letter book as the pointer moves down.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 105], [173, 176], [205, 235], null],
  mount,
});
