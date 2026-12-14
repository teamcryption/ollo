/**
 * Organ bath: a water-jacketed glass chamber on a support, with an inlet and
 * outlet stub on its side, beside a stand rod on a base plate; a clamp on the
 * rod carries an arm out over the chamber, and a force transducer hangs from
 * the arm with its thread running down into the bath. The pointer's height
 * says where the transducer should be: the clamp rises or drops along the
 * rod toward it on a spring, and the thread stretches with it. At rest the
 * transducer sits low, bright. The slider is how far up the clamp can go.
 *
 * The pattern: a continuous height (a spring); the hit reads the pointer's
 * screen height over the figure's fixed span, never the moving arm.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 8, BY = 4, RB = 12, RX = -20, REST = 68, LOW = 58, V = [0.612, 0.612, 0.5];
const at = (ring, x, y) => ring.map((s) => ({ ...s, u: s.u + x, v: s.v + y }));
function cylX(P, x0, x1, y, z, r) {
  const ring = (x) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const A = ring(x0), B = ring(x1);
  return { sil: poly(hull(A.concat(B))), crease: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-30, -18, 0], [30, 22, 0], [30, -18, 0], [-30, 22, 0], [RX, BY, 96], [BX + 8, BY, 92]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base plate, the stand rod (far), then the chamber on its support
  const [pr, pi] = rings(-30, -18, 30, 22, 6, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  put(solid(g), prism(P, front, at(circ(2.4, 24), RX, BY), at(circ(1.6, 24), RX, BY), 3, 96));
  put(solid(g), prism(P, front, at(circ(RB - 3, 40), BX, BY), at(circ(RB - 4.2, 40), BX, BY), 3, 10));
  put(solid(g), prism(P, front, at(circ(RB, 48), BX, BY), at(circ(RB - 2.6, 48), BX, BY), 10, 50));
  put(solid(g), prism(P, front, at(circ(RB + 1.6, 48), BX, BY), at(circ(RB - 2.6, 48), BX, BY), 50, 53));
  for (const z of [17, 43]) put(solid(g), cylX(P, BX + RB - 1, BX + RB + 6, BY, z, 2));

  // what moves: the thread, the clamp on the rod, the arm and the transducer
  const thread = mk("path", { class: "nf lo" }, g);
  const clampS = solid(g), arm = solid(g), td = solid(g);
  const zA = spring(REST);
  let last = NaN;
  function draw() {
    const z = zA.x;
    if (Math.abs(z - last) < 0.01) return;
    last = z;
    thread.setAttribute("d", seg(P(BX, BY, 53), P(BX, BY, z - 6)));
    const [cr, ci] = rings(RX - 4, BY - 4, RX + 4, BY + 4, 2, 0.8);
    put(clampS, prism(P, front, cr, ci, z - 3, z + 3));
    put(arm, cylX(P, RX + 4, BX - 5, BY, z, 1.8));
    const [tr, ti] = rings(BX - 5, BY - 4, BX + 5, BY + 4, 2.5, 1);
    put(td, prism(P, front, tr, ti, z - 6, z + 5));
  }
  td.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(zA, dt); draw(); return m; });
  bag.add(B.unregister);

  const ys = [P(BX, BY, LOW)[1], P(BX, BY, 92)[1]], xs = [P(-30, 22, 0)[0] - 30, P(30, -18, 0)[0] + 30];
  let over = null;
  function retarget() {
    zA.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : ((over - 50) * 0.6).toFixed(1) + " mN";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xs[0] || sx > xs[1] || sy < ys[1] - 40 || sy > P(0, 0, 0)[1] + 40) over = null;
      else over = Math.round(clamp(LOW + ((ys[0] - sy) / (ys[0] - ys[1])) * (92 - LOW), LOW, LOW + (92 - LOW) * high));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "organbath",
  means: "An organ bath: the transducer's clamp rises up its stand toward the pointer's height, stretching the thread into the bath.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[211, 76], [211, 128], [211, 98], null],
  mount,
});
