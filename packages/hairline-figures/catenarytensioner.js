/**
 * Catenary tensioner: a round mast on its footing, a bracket at its head
 * holding a large pulley wheel, the contact wire running off the wheel's top,
 * and a rope down from the wheel to a stack of round weights hanging free.
 * The nearer the pointer comes to the stack, the further the weights drop,
 * paying the rope out. At rest the stack hangs halfway down, bright. The
 * slider is the drop's reach.
 *
 * The pattern: one continuous drop on a spring; the hit is the distance to the
 * stack's rest pose.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MT = 100, WX = 14, WY = 0, WZ = 94, WR = 12, SX = WX + WR, ND = 6, DH = 3.4, ZREST = 42, ZMIN = 8;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-34, WY, WZ + WR], [-10, -10, 0], [10, 10, 0], [SX + 7, WY + 7, ZMIN], [SX + 7, WY, WZ + WR], [-10, 10, 0]], 200, 166);
  const P = proj(C), front = HL.facing(C);
  const g = mk("g", {}, svg);

  const [fo, fi] = rings(-10, -10, 10, 10, 3, 1.2);
  put(solid(g), prism(P, front, fo, fi, 0, 4));
  put(solid(g), prism(P, front, disc(0, 0, 3.5), disc(0, 0, 2.6), 4, MT));
  const [bo, bi] = rings(-2, -1.6, WX, 1.6, 1, 0.5);
  put(solid(g), prism(P, front, bo, bi, WZ - 2, WZ + 2));
  // the pulley wheel: a thick disc standing in the x–z plane
  const wheel = solid(g), ring = (y, r) => {
    const pts = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push(P(WX + r * Math.cos(a), y, WZ + r * Math.sin(a))); }
    return pts;
  };
  put(wheel, { sil: poly(hull(ring(WY - 2, WR).concat(ring(WY + 2, WR)))), crease: poly(ring(WY + 2, WR - 1.5)) + poly(ring(WY + 2, 2.5)) });
  mk("path", { class: "nf", d: seg(P(WX, WY, WZ + WR), P(-34, WY, WZ + WR)) }, g);
  const stack = [];
  for (let k = 0; k < ND; k++) { const s = solid(g); s.sil.classList.add("hi"); stack.push(s); }
  const rope = mk("path", { class: "nf" }, g);

  const drop = spring(ZREST);
  let drawn = NaN;
  function draw() {
    const z = drop.x;
    if (Math.abs(z - drawn) < 1e-3) return;
    drawn = z;
    stack.forEach((s, k) => put(s, prism(P, front, disc(SX, WY, 7), disc(SX, WY, 5.8), z + k * DH, z + (k + 1) * DH - 0.5)));
    const top = z + ND * DH - 0.5;
    rope.setAttribute("d", seg(P(SX, WY, top), P(SX, WY, WZ)) + open([P(SX - 2, WY, top), P(SX - 2, WY, top + 2.5), P(SX + 2, WY, top + 2.5), P(SX + 2, WY, top)]));
  }
  const B = register(stage, (dt) => { const m = stepS(drop, dt); draw(); return m; });
  bag.add(B.unregister);

  const anchor = P(SX, WY, ZREST + (ND * DH) / 2);
  function aim(t) {
    drop.t = t == null ? ZREST : clamp(ZREST - (ZREST - ZMIN) * t * reach, ZMIN, ZREST);
    read.textContent = t == null ? "rest" : Math.round(drop.t) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - anchor[0], p[1] - anchor[1]);
      aim(d > 140 ? null : clamp(1 - (d - 16) / 100, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "catenarytensioner",
  means: "A catenary tensioner: the weight stack hanging from the mast's pulley drops lower, paying out rope, as the pointer nears.",
  rules: [1, 3, 5],
  range: [0.6, 1, 1],
  tour: [[290, 245], [265, 220], [247, 197], null],
  mount,
});
