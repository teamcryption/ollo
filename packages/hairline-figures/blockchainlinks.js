/**
 * Blockchain: cubes stand in a curve on a round plinth, each held to the one
 * before it by a steel link. The pointer picks how long the chain is: the
 * blocks up to it swing in and close up, the ones after it swing out and
 * come loose, staggered from the pointer. At rest the newest block is swung
 * out, bright, its link reaching for the chain. The slider is how far a
 * loose block swings.
 *
 * The pattern: a discrete choice along a curve, staggered by distance; the
 * hit is each block's linked place, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, ringAt, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 5, R = 68, HALF = 18, H = 36, BASE = 114, A0 = 97, STEP = 62, LAG = 60, ZL = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value, over = -1;
  const C = Cam(45, 0.5, 1.33);
  fit(C, [[-80, -80, 0], [80, 80, -8], [80, -80, 0], [-80, 80, 0], [-62, -62, H]], 200, 168);
  const P = proj(C), front = facing(C);
  const disc = (r, z0, z1) => put(solid(svg), prism(P, front, circ(r, 72), circ(r - 2.4, 72), z0, z1));
  disc(BASE, -8, 0);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(R + 30, 72), 0)) + poly(ringAt(P, circ(R - 30, 72), 0)) }, svg);
  disc(24, 0, 6);
  const tally = Array.from({ length: N }, (_, k) => { const a = (A0 + k * STEP) * Math.PI / 180, d = flatDot(svg, C, 2.6, "dot off"); place(d, P(15 * Math.cos(a), 15 * Math.sin(a), 6)); return d; });
  const layer = mk("g", {}, svg);
  // turns a ring by a, then moves it to x, y; normals turn with it
  const turn = (ring, a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  const sq = (h, r) => rrect(-h, -h, h, h, r, 5);
  const cube = sq(HALF, 2.4), crease = sq(HALF - 1.5, 1.4), inset = sq(HALF - 7, 3);
  const rod = rrect(-16, -9, 16, 9, 9, 8), hole = rrect(-9.5, -3.2, 9.5, 3.2, 3.2, 8);

  const items = Array.from({ length: N }, (_, k) => {
    const b = solid(layer), marks = mk("path", { class: "nf lo" }, b.g);
    let link = null;
    if (k) { link = solid(layer); link.sil.setAttribute("fill-rule", "evenodd"); }
    const a = (A0 + k * STEP) * Math.PI / 180;
    return { k, a, home: [R * Math.cos(a), R * Math.sin(a)], b, marks, link, out: tween(k === N - 1 ? 1 : 0), last: "" };
  });
  function draw(it, o) {
    const r = R + swing * o, a = it.a + o * 0.16, x = r * Math.cos(a), y = r * Math.sin(a), t = a + Math.PI / 2 - o * 0.75;
    put(it.b, prism(P, front, turn(cube, t, x, y), turn(crease, t, x, y), 0, H));
    let d = poly(ringAt(P, turn(inset, t, x, y), H));
    for (let s = 0; s < 4; s++) {
      const q = t + s * Math.PI / 2, n = { nu: Math.cos(q), nv: Math.sin(q) };
      if (!front({ u: 0, v: 0, ...n })) continue;
      const at = (w, z) => P(x + n.nu * HALF - n.nv * w, y + n.nv * HALF + n.nu * w, z);
      d += seg(at(-10, 26), at(10, 26)) + seg(at(-10, 18), at(3, 18)) + seg(at(-10, 10), at(7, 10));
    }
    it.marks.setAttribute("d", d);
    it.depth = x + y;
    if (it.link) {
      const u = t - STEP * Math.PI / 360, back = R * Math.sin(STEP * Math.PI / 360), lx = x - Math.cos(u) * back, ly = y - Math.sin(u) * back;
      const p = prism(P, front, turn(rod, u, lx, ly), null, ZL, ZL + 6);
      put(it.link, { sil: p.sil + poly(ringAt(P, turn(hole, u, lx, ly), ZL + 6)), crease: "" });
      it.ldepth = lx + ly;
    }
  }
  function paint(now) {
    let moved = false;
    for (const it of items) { const o = tval(it.out, now), key = o.toFixed(3) + swing; if (key !== it.last) { it.last = key; draw(it, o); moved = true; } }
    if (!moved) return;
    const all = items.flatMap((it) => it.link ? [[it.depth, it.b.g], [it.ldepth, it.link.g]] : [[it.depth, it.b.g]]).sort((a, b) => a[0] - b[0]);
    layer.append(...all.map((q) => q[1]));
  }
  const B = register(stage, (dt, now) => { paint(now); return items.some((it) => !tdone(it.out, now)); });
  bag.add(B.unregister);

  function aim() {
    const now = performance.now(), n = over < 0 ? N - 2 : over;
    for (const it of items) {
      tset(it.out, it.k > n ? 1 : 0, now, over < 0 ? 0 : Math.abs(it.k - over) * LAG);
      it.b.sil.classList.toggle("hi", it.k === (over < 0 ? N - 1 : over));
    }
    tally.forEach((d, k) => d.setAttribute("class", k <= n ? "dot m" : "dot off"));
    read.textContent = over < 0 ? "rest" : over + 1 + (over ? " blocks" : " block");
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, H / 2), far = (it) => Math.hypot(x - it.home[0], y - it.home[1]);
      const best = items.reduce((a, b) => (far(b) < far(a) ? b : a));
      over = far(best) > 60 ? -1 : best.k;
      aim();
    },
    leave: () => { over = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  paint(performance.now()); aim();
  return { set: (v) => { swing = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "blockchainlinks",
  means: "A blockchain: blocks swing in and link up to the one under the pointer, and the rest swing loose.",
  rules: [1, 2, 4, 8],
  range: [14, 28, 32],
  tour: [[129, 183], [193, 110], [279, 177], null],
  mount,
});
