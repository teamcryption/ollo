/**
 * Mortise lock: the thin case that sits inside a door, its forend plate on
 * the edge, a follower square and a cylinder hole on its side, a latch above
 * and a deadbolt below. The pointer's place along the lock is the throw: the
 * latch slides out first, then the deadbolt follows, both on one spring. At
 * rest the latch is out, bright, and the deadbolt home. The slider is how
 * quickly they follow.
 *
 * The pattern: a continuous throw split into two staggered parts; the hit is
 * on a fixed plane through the case's middle.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 54, LY = 10, LZ = 64, FX = LX + 3, REST = 0.3;
const latchOut = (t) => 3 + 9 * clamp(t / 0.5, 0, 1), boltOut = (t) => 2 + 20 * clamp((t - 0.3) / 0.7, 0, 1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, -3, -6], [FX + 22, LY + 3, -6], [FX + 22, -3, -6], [0, LY + 3, -6], [0, 0, LZ + 6], [FX, LY + 3, LZ + 6]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (f, r, n = 20) => poly(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(...f(r * Math.cos(a), r * Math.sin(a))); }));

  // the case, its side showing the follower square and the cylinder hole
  const cs = box(0, 0, LX, LY, 0, LZ, 2.5, 1);
  const side = (x, z) => [x, LY, z];
  const fol = poly([P(22, LY, 42), P(30, LY, 42), P(30, LY, 50), P(22, LY, 50)]) + ring((u, v) => side(26 + u, 46 + v), 7);
  const cyl = ring((u, v) => side(26 + u, 22 + v), 4.5) + poly([P(24.5, LY, 18), P(27.5, LY, 18), P(27.5, LY, 12), P(24.5, LY, 12)]);
  mk("path", { class: "nf lo", d: fol + cyl }, cs.g);

  // the latch and the deadbolt, then the forend they slide through
  const latch = solid(g), bolt = solid(g);
  const fe = box(LX, -3, FX, LY + 3, -6, LZ + 6, 1.5, 0.6);
  const face = (y, z) => [FX, y, z];
  mk("path", { class: "nf lo", d: ring((u, v) => face(5 + u, -1 + v), 1.6) + ring((u, v) => face(5 + u, LZ + 1 + v), 1.6) }, fe.g);
  g.appendChild(latch.g); g.appendChild(bolt.g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const el = latchOut(sp.x), eb = boltOut(sp.x), key = el.toFixed(2) + "," + eb.toFixed(2);
    if (key === last) return;
    last = key;
    let [o, i] = rings(FX, 2, FX + el, 8, 1.2, 0.5);
    put(latch, prism(P, front, o, i, 42, 50));
    [o, i] = rings(FX, 1.5, FX + eb, 8.5, 1, 0.5);
    put(bolt, prism(P, front, o, i, 14, 26));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    latch.sil.classList.toggle("hi", t == null);
    bolt.sil.classList.toggle("hi", t != null);
    read.textContent = t == null ? "rest" : Math.round(boltOut(t)) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, LZ / 2);
      aim(x < -16 || x > FX + 34 || y < -40 || y > 50 ? null : clamp((x - 4) / (FX + 10), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mortiselock",
  means: "A mortise lock: the further along it the pointer is, the latch slides out of the forend, then the deadbolt after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [210, 210], [259, 221], null],
  mount,
});
