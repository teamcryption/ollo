/**
 * Saladin box: a long malting box filled flush with a bed of grain, and the
 * turner carriage spanning it, two end trucks on the walls under a beam with
 * a row of helical screws dipping into the bed. The pointer drives the
 * carriage along the box on a spring: behind it the bed shows the furrows
 * the screws have turned, ahead it lies smooth. At rest the carriage stands a
 * third of the way down, bright. The slider is how far it follows.
 *
 * The pattern: a continuous aim (spring on the carriage's position); the hit
 * is on the bed's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 140, W = 44, ZB = 16, ZT = 30, REST = 46, YS = [9, 17.5, 26.5, 35];
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let share = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, -5, 0], [L, W + 5, 0], [L, -5, 0], [0, W + 5, 0], [0, -5, ZT + 5], [L, W + 5, ZT + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = solid(g);
  const [or, oi] = rings(0, 0, L, W, 5, 1.6);
  put(box, prism(P, front, or, oi, 0, ZB));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(3.2, 3.2, L - 3.2, W - 3.2, 2.5, 4), ZB)) }, box.g);
  const furrows = mk("path", { class: "nf lo" }, g);
  const far = solid(g), screws = YS.map(() => ({ s: solid(g) })), near = solid(g), beam = solid(g);
  beam.sil.classList.add("hi");

  const pos = spring(REST);
  let last = NaN;
  function draw() {
    if (pos.x === last) return;
    last = pos.x;
    const x = pos.x;
    furrows.setAttribute("d", YS.map((y) => seg(P(5, y, ZB), P(x - 5, y, ZB))).join(""));
    put(far, prism(P, front, ...rings(x - 6, -4, x + 6, 3, 2.5, 1), ZB, ZT));
    screws.forEach((o, k) => {
      const y = YS[k], ph = (x * 0.5 + k) % 4;
      put(o.s, { sil: prism(P, front, disc(x, y, 2), null, ZB, ZT).sil, crease: [0, 4, 8, 12].map((z) => seg(P(x - 1.4, y + 1.4, ZB + ph + z), P(x + 1.4, y - 1.4, ZB + ph + z + 1.6))).join("") });
    });
    put(near, prism(P, front, ...rings(x - 6, W - 3, x + 6, W + 4, 2.5, 1), ZB, ZT));
    put(beam, prism(P, front, ...rings(x - 3.5, -5, x + 3.5, W + 5, 2, 0.8), ZT, ZT + 5));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    pos.t = x === null ? REST : lerp(REST, x, share);
    read.textContent = x === null ? "rest" : Math.round(pos.t * 0.25) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZB);
      set(x < -14 || x > L + 14 || y < -24 || y > W + 24 ? null : clamp(x, 9, L - 9));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { share = v; }, destroy: bag.dispose };
}

hairline({
  name: "saladinbox",
  means: "A Saladin malting box: the turner carriage runs along the grain bed to the pointer, leaving furrows behind its screws.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[254, 195], [160, 150], [287, 212], null],
  mount,
});
