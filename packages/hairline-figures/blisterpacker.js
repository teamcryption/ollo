/**
 * Blister packer: a long machine bed with a foil web running along its top,
 * a row of formed blister pockets on the web, the first few still empty and
 * the rest holding a tablet, and a sealing press standing over the far end:
 * four posts, a head, a ram and the sealing plate. The pointer's height over
 * the press is where the plate comes down to, on a spring, clamped to the web.
 * At rest the plate hangs half raised and the first filled pocket is bright.
 * The slider is the line's rate, read out as packs.
 *
 * The pattern: a continuous input driving one part (spring); the hit is the
 * pointer's height on a fixed column through the press.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BED = 16, WEB = 17, DOME = 2.6, PX = 30, ZLO = WEB + DOME + 0.2, ZHI = 50, HEAD = 62, REST = 0.08, MARK = 3;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rate = value;
  const C = Cam(45, 0.5, 2.12);
  fit(C, [[-66, -16, 0], [66, 16, 0], [66, -16, 0], [-66, 16, 0], [PX - 18, -16, HEAD + 16], [PX + 18, 16, HEAD + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-64, -14, 64, 14, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, BED));
  const post = (x, y) => put(solid(g), prism(P, front, disc(x, y, 2.2, 16), disc(x, y, 1.4, 16), BED, HEAD));
  post(PX - 15, -13); post(PX + 15, -13);
  const [wr, wi] = rings(-62, -8, 62, 8, 2, 0.8);
  put(solid(g), prism(P, front, wr, wi, BED, WEB));

  // the pockets: low domes on the web, a tablet's rim in the ones past the hopper end
  let markEl = null;
  for (let k = 0; k < 10; k++) {
    const x = -54 + k * 12, s = solid(g);
    s.sil.setAttribute("d", poly(hull(ringAt(P, disc(x, 0, 4), WEB).concat(ringAt(P, disc(x, 0, 2.8), WEB + DOME)))));
    if (k >= 2) s.cr.setAttribute("d", poly(ringAt(P, disc(x, 0, 1.6, 14), WEB + DOME)));
    if (k === MARK) markEl = s.sil;
  }

  const plate = solid(g), ram = solid(g);
  post(PX - 15, 13); post(PX + 15, 13);
  const [hr, hi] = rings(PX - 18, -16, PX + 18, 16, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, HEAD, HEAD + 6));
  put(solid(g), prism(P, front, disc(PX, 0, 8, 28), disc(PX, 0, 6.6, 28), HEAD + 6, HEAD + 16));
  const [pr, pi] = rings(PX - 13, -11, PX + 13, 11, 3, 1);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(sp.x * 500) / 500;
    if (v === last) return;
    last = v;
    const z = lerp(ZHI, ZLO, v);
    put(plate, prism(P, front, pr, pi, z, z + 3));
    put(ram, prism(P, front, disc(PX, 0, 2.6, 16), disc(PX, 0, 1.8, 16), z + 3, HEAD));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height on the press's own column, from fixed screen points
  const base = P(PX, 0, 0), unit = base[1] - P(PX, 0, 1)[1];
  function aim(on, p) {
    let t = REST;
    if (on) {
      const z = (base[1] - p[1]) / unit;
      on = Math.abs(p[0] - base[0]) < 150 && z > -10 && z < HEAD + 30;
      if (on) t = clamp((ZHI - z) / (ZHI - ZLO), 0, 1);
    }
    sp.t = t;
    plate.sil.classList.toggle("hi", on);
    markEl.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(0.2, 1, t) * rate) + " packs" : "rest";
    B.wake();
  }
  aim(false);
  bag.add(pointer(stage, { move: (p) => aim(true, p), leave: () => aim(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rate = v; }, destroy: bag.dispose };
}

hairline({
  name: "blisterpacker",
  means: "A blister packer: the sealing plate over the row of filled pockets presses down to the pointer's height, clamped to the web.",
  rules: [1, 3, 5, 6],
  range: [40, 60, 90],
  tour: [[245, 140], [245, 190], [245, 165], null],
  mount,
});
