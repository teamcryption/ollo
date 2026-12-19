/**
 * Flux tower: a guyed mast on a small pad, with two booms at different
 * heights, each carrying a sonic sensor head at its tip. The pointer is where
 * the wind is read from: both booms swing round the mast to face it, the
 * lower one a little behind the upper. At rest they point two ways, the upper
 * head bright. The slider is how quickly they follow (spring).
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle per boom);
 * the hit is the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const MAST = 98, GUY = 70, GR = 36, LV = [[92, 24, rad(30), 1], [58, 18, rad(-60), 0.55]];
const turn = (ring, a, dx = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: (q.u + dx) * c - q.v * s, v: (q.u + dx) * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-GR, -GR, 0], [GR, GR, 0], [GR, -GR, 0], [-GR, GR, 0], [-26, -26, MAST + 6], [26, 26, MAST + 6], [26, -26, MAST + 6], [-26, 26, MAST + 6]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-12, -12, 12, 12, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  let wires = "";
  for (const deg of [100, 220, 340]) {
    const x = GR * Math.cos(rad(deg)), y = GR * Math.sin(rad(deg));
    wires += seg(P(0, 0, GUY), P(x, y, 0));
    place(flatDot(g, C, 1.4, "dot off"), P(x, y, 0));
  }
  mk("path", { class: "nf lo", d: wires }, g);
  const mast = solid(g);
  put(mast, prism(P, front, circ(1.8, 16), null, 3, MAST));

  const ARM = (len) => rings(0, -1.1, len, 1.1, 0.6, 0.3)[0], HEAD = [circ(3, 24), circ(2.2, 24)];
  const booms = LV.map(([h, len, rest, f], k) => {
    const grp = mk("g", {}, g), arm = solid(grp), head = solid(grp);
    if (k === 0) head.sil.classList.add("hi");
    return { h, len, rest, arm, head, grp, ring: ARM(len), sp: spring(rest, { k: 100 * value * f, c: 18 * Math.sqrt(value * f) }), f, drawn: NaN, far: null };
  });

  function draw(b) {
    const a = b.sp.x;
    if (Math.abs(a - b.drawn) < 1e-4) return;
    b.drawn = a;
    put(b.arm, prism(P, front, turn(b.ring, a), null, b.h, b.h + 2.2));
    put(b.head, prism(P, front, turn(HEAD[0], a, b.len), turn(HEAD[1], a, b.len), b.h + 1, b.h + 7));
    const far = Math.cos(a) + Math.sin(a) < 0;
    if (far !== b.far) { b.far = far; if (far) mast.g.before(b.grp); else mast.g.after(b.grp); }
  }
  booms.forEach(draw);
  const B = register(stage, (dt) => {
    let m = false;
    booms.forEach((b) => { if (stepS(b.sp, dt)) m = true; draw(b); });
    return m;
  });
  bag.add(B.unregister);

  function aim(a) {
    booms.forEach((b) => { const to = a === null ? b.rest : a; b.sp.t = b.sp.t + wrap(to - b.sp.t); });
    read.textContent = a === null ? "rest" : Math.round(((a * 180) / Math.PI + 360) % 360) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.hypot(x, y) < 3 ? null : Math.atan2(y, x)); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (s) => booms.forEach((b) => { b.sp.k = 100 * s * b.f; b.sp.c = 18 * Math.sqrt(s * b.f); }),
    destroy: bag.dispose,
  };
}

hairline({
  name: "fluxtower",
  means: "A guyed flux tower: both boom sensors swing round the mast to face the pointer, the lower one a little behind.",
  rules: [1, 2, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[304, 266], [75, 266], [200, 120], null],
  mount,
});
