/**
 * Sublimator: a sublimation apparatus, a glass tube with a vacuum side arm
 * and a ground joint, the crude solid lying in its foot, and a cold finger
 * standing down through the joint on its flange, water ports at its head.
 * The pointer is how far the crystals have grown: they climb the cold finger
 * toward the pointer's height on a spring, bigger near the tip, while the
 * crude below sinks. At rest a first crust sits on the tip, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on a height); the hit reads
 * the pointer against the finger's fixed axis on screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RO = 16, ZJ = 58, RF = 8, ZT = 12, LO = 4, HI = 38, REST = 16, N = 46;
const disc = (r, n, x = 0, y = 0) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 3.1, C = Cam(45, 0.5, S);
  fit(C, [[-20, -20, 0], [20, 20, 0], [34, 0, 50], [-20, 20, 0], [0, 0, 98], [22, 0, 84]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tubeX = (x0, x1, y, z, r) => { const e = (x) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x, y + r * Math.cos(a), z + r * Math.sin(a)); }); return [e(x0), e(x1)]; };

  // the outer tube and its joint collar, the crude in its foot
  put(solid(g), prism(P, front, circ(RO, 56), circ(RO - 1.4, 56), 0, ZJ));
  const crude = mk("path", { class: "nf lo" }, g);
  // the vacuum side arm, toward the viewer's right
  const [a0, a1] = tubeX(RO - 2, 34, 0, 48, 3.2);
  mk("path", { class: "sil", d: poly(hull(a0.concat(a1))) }, g);
  mk("path", { class: "nf lo", d: poly(a1) }, g);
  put(solid(g), prism(P, front, circ(RO + 2, 56), circ(RO + 0.6, 56), ZJ - 6, ZJ));
  // the cold finger through the glass, its flange on the joint, then its head
  put(solid(g), prism(P, front, circ(RF, 40), null, ZT, ZJ));
  const xt = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(RO + 3, 56), circ(RO + 1.6, 56), ZJ, ZJ + 4));
  put(solid(g), prism(P, front, circ(RF, 40), circ(RF - 1.2, 40), ZJ + 4, 86));
  const [b0, b1] = tubeX(RF - 2, 22, 0, 78, 2.4);
  mk("path", { class: "sil", d: poly(hull(b0.concat(b1))) }, g);
  mk("path", { class: "nf lo", d: poly(b1) }, g);
  put(solid(g), prism(P, front, disc(2.4, 16), disc(1.4, 16), 86, 96));

  // crystal seats on the finger's near side, tip first
  const seats = [];
  for (let j = 0; j < N; j++) {
    const a = Math.PI / 4 + (((j * 0.618) % 1) - 0.5) * 2.6, f = j / N;
    seats.push({ a, z: ZT + 1 + f * HI, f });
  }
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(h) {
    if (h === last) return;
    last = h;
    let d = "";
    for (const s of seats) {
      if (s.z > ZT + h) continue;
      const L = 2.4 + 3.6 * (1 - (s.z - ZT) / (h + 1)), c = Math.cos(s.a), n = Math.sin(s.a), w = 1.3 + L * 0.3;
      const at = (r, dz) => P(r * c, r * n, s.z + dz);
      d += poly([at(RF, -w), at(RF + L * 0.45, -w * 0.8), at(RF + L, 0.6), at(RF + L * 0.45, w), at(RF, w)]);
    }
    d += poly(ringAt(P, circ(RF + 0.4 + Math.min(h, 12) * 0.12, 28), ZT - 0.4));
    xt.setAttribute("d", d);
    const m = 7 * (1 - (h - LO) / (HI - LO)) + 1;
    crude.setAttribute("d", poly(hull(ringAt(P, circ(RO - 3, 32), 1.2).concat(ringAt(P, circ(RO - 8, 24), 1.2 + m)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const [ax, ay] = P(0, 0, 0), zs = ay - P(0, 0, 1)[1];

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 6) + " mg";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - ax) > 36 * S ? null : clamp((ay - sy) / zs - ZT, LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sublimator",
  means: "A sublimation apparatus: crystals climb the cold finger toward the pointer's height while the crude solid below sinks.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 230], [207, 176], [207, 150], null],
  mount,
});
