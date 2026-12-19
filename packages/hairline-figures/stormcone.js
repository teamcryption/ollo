/**
 * Storm cone: a signal mast on a plinth, a yard across its head, and a black
 * cone on the halyard at the near yard arm. The pointer is how high the cone
 * should fly: it is hoisted up the halyard to the pointer's height, on a
 * spring. At rest it hangs half-hoisted, bright. The slider is how quickly
 * the cone follows.
 *
 * The pattern: a continuous hoist (a spring on a height); the hit reads the
 * pointer against the halyard's fixed vertical, never the cone.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const MH = 122, YA = 24, YZ = 110, HY = 18, CR = 10, CH = 17, LOW = 14, REST = 58;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [0, -YA, MH + 4], [0, YA, YZ + 2], [0, 0, MH + 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(-26, -26, 26, 26, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, 9));
  const yard = (y0, y1) => { const [r, i] = rings(-2, y0, 2, y1, 1.6, 0.6); put(solid(g), prism(P, front, r, i, YZ, YZ + 3.5)); };
  yard(-YA, -2);
  put(solid(g), prism(P, front, disc(0, 0, 3.4, 24), disc(0, 0, 2, 24), 9, MH));
  put(solid(g), prism(P, front, disc(0, 0, 5, 24), disc(0, 0, 3.4, 24), MH, MH + 3.5));
  yard(2, YA);
  // the halyard, from the yard arm down to its cleat on the plinth
  mk("path", { class: "nf lo", d: seg(P(0, HY, YZ), P(0, HY, 9)) }, g);
  place(flatDot(g, C, 1.6, "dot off"), P(0, HY, 9));
  const cone = solid(g);
  cone.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  /** The cone, point down, its broad top at z + CH. */
  function draw() {
    const z = Math.round(sp.x * 4) / 4;
    if (z === last) return;
    last = z;
    cone.sil.setAttribute("d", poly(hull(ringAt(P, disc(0, HY, CR, 36), z + CH).concat([P(0, HY, z)]))));
    cone.cr.setAttribute("d", poly(ringAt(P, disc(0, HY, CR - 1.6, 36), z + CH)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const base = P(0, HY, 0), ez = P(0, HY, 1)[1] - base[1];
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round((over + CH) / 6) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const z = (p[1] - base[1]) / ez;
      over = Math.abs(p[0] - base[0]) > 90 || z < -24 || z > MH + 24 ? null : clamp(z - CH / 2, LOW, YZ - CH - 2);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "stormcone",
  means: "A storm signal mast: the black cone is hoisted up the halyard to the pointer's height, and settles half-hoisted at rest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[175, 146], [175, 60], [175, 240], null],
  mount,
});
