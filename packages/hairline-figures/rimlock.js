/**
 * Rim lock: a box lock case screwed to a door face, a keyhole and a knob
 * spindle on its front, a square bolt in its end.
 * The pointer's place along the lock is how far the key has turned: the bolt
 * follows on a spring, out of the case. At rest the bolt is
 * half thrown, bright. The slider is how quickly the bolt follows.
 *
 * The pattern: a continuous throw (terrain's spring, on one length); the hit
 * is on a fixed plane through the bolt's height.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 60, CY = 16, CZ = 44, BZ = [20, 28], E0 = 3, E1 = 26, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[0, -4, 0], [CX + 28, CY + 4, 0], [CX + 28, -4, 0], [0, CY + 4, 0], [0, 0, CZ], [CX + 28, CY, CZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the case, and on its front face the keyhole, the spindle and four screws
  const cs = box(0, 0, CX, CY, 0, CZ, 3, 1.2);
  const ring = (x, z, r) => poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x + r * Math.cos(a), CY, z + r * Math.sin(a)); }));
  const key = ring(22, 15, 2.6) + seg(P(21, CY, 12.6), P(21, CY, 7)) + seg(P(23, CY, 12.6), P(23, CY, 7)) + seg(P(21, CY, 7), P(23, CY, 7));
  const spin = poly([P(19, CY, 29), P(25, CY, 29), P(25, CY, 35), P(19, CY, 35)]) + ring(22, 32, 6);
  const screws = ring(6, 6, 1.4) + ring(54, 6, 1.4) + ring(6, 38, 1.4) + ring(54, 38, 1.4);
  mk("path", { class: "nf lo", d: key + spin + screws }, cs.g);

  // the bolt
  const bolt = solid(g);
  bolt.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const e = Math.round((E0 + (E1 - E0) * sp.x) * 100) / 100;
    if (e === last) return;
    last = e;
    const [o, i] = rings(CX, 4, CX + e, 12, 1, 0.5);
    put(bolt, prism(P, front, o, i, BZ[0], BZ[1]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : Math.round(E0 + (E1 - E0) * t) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, (BZ[0] + BZ[1]) / 2);
      aim(x < -12 || x > 100 || y < -30 || y > 46 ? null : clamp((x - 6) / 74, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rimlock",
  means: "A rim lock on a door face: the further along it the pointer is, the further the bolt shoots out of the case.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 170], [230, 180], [275, 184], null],
  mount,
});
