/**
 * Water filter pump: a squat bottle with a cap, a pump barrel standing on the
 * cap and a T handle on its rod. The pointer's place across the bottle sets
 * the stroke: the handle goes down on a spring and the water line inside the
 * bottle rises with it. At rest the handle is up and bright, the bottle a
 * quarter full. The slider is the stroke's depth.
 *
 * The pattern: one continuous value (a spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, ringAt, run, unproj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 32, HB = 46, RC = 11, ZC = HB + 6, RP = 7, ZP = ZC + 34, STROKE = 22, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-16, 0, ZP + STROKE + 10], [16, 0, ZP + STROKE + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bottle, its graduation ticks and the water line, then cap and barrel
  const bottle = solid(g);
  put(bottle, prism(P, front, circ(RB, 64), circ(RB - 2, 64), 0, HB));
  const nr = Math.SQRT1_2 * RB;
  let ticks = "";
  for (let z = 10; z < HB - 4; z += 9) ticks += seg(P(nr - 0.2, nr - 0.2, z), P(nr, nr, z)) + seg(P(nr, nr, z), P(nr + 2.2, nr - 2.2, z));
  mk("path", { class: "nf lo", d: ticks }, bottle.g);
  const water = mk("path", { class: "nf lo" }, g);
  const frontRun = run(circ(RB, 64), front);
  put(solid(g), prism(P, front, circ(RC, 40), circ(RC - 1.4, 40), HB, ZC));
  put(solid(g), prism(P, front, circ(RP, 32), circ(RP - 1.2, 32), ZC, ZP));
  const rod = solid(g), handle = solid(g);
  const [hr, hi] = rings(-16, -3.5, 16, 3.5, 3, 1);

  const s = spring(REST);
  let last = NaN, over = null;

  function draw() {
    const t = Math.round(s.x * 500) / 500;
    if (t === last) return;
    last = t;
    const hz = ZP + 2 + (1 - t) * STROKE;
    put(rod, prism(P, front, circ(1.8, 16), null, ZP, hz));
    put(handle, prism(P, front, hr, hi, hz, hz + 5));
    water.setAttribute("d", open(ringAt(P, frontRun, 4 + (HB - 10) * (0.25 + 0.7 * t))));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function setOver(u) {
    over = u;
    s.t = u === null ? REST : clamp(u * depth, REST, 1);
    handle.sil.classList.toggle("hi", u === null);
    water.setAttribute("class", u === null ? "nf lo" : "nf hi");
    read.textContent = u === null ? "rest" : Math.round((0.25 + 0.7 * s.t) * 100) * 10 + " ml";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      setOver(Math.hypot(x, y) > RB + 36 ? null : clamp(0.5 + (x - y) / (RB * 2.4), 0, 1));
    },
    leave: () => setOver(null),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(null);
  draw();
  return { set: (v) => { depth = v; if (over !== null) setOver(over); }, destroy: bag.dispose };
}

hairline({
  name: "filterpump",
  means: "A water filter pump on a bottle: across the bottle the pointer pushes the handle down and the water line rises.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[150, 258], [276, 258], [322, 258], null],
  mount,
});
