/**
 * Film editing table: a flatbed desk with a feed plate on the left, a take-up
 * plate on the right, an upright viewer screen at the back and a picture head
 * the film runs through. The pointer's place along the desk is where the film
 * should stand: it runs across on a spring, frame lines sliding under the
 * head, and both plates spin with it. At rest the viewer screen is bright; the
 * take-up plate takes the bright while the pointer drives the film. The
 * slider is how quickly the film follows.
 *
 * The pattern: a continuous position (spring); the hit is on the desk's top
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 160, D = 68, TZ = 16, PY = 38, LX = 32, RX = 128, PR = 25, FEED = 18, TAKE = 11, REST = 40;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [62, 6, TZ + 46], [98, 6, TZ + 46]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(0, 0, W, D, 6, 2);
  put(solid(g), prism(P, front, dr, di, 0, TZ));

  function plate(x, roll) {
    const s = solid(g);
    put(s, prism(P, front, disc(x, PY, PR), disc(x, PY, PR - 2), TZ, TZ + 1.5));
    const spokes = mk("path", { class: "nf lo" }, g);
    const wound = mk("path", { class: "lo" }, g);
    put(solid(g), prism(P, front, disc(x, PY, 3.5, 16), disc(x, PY, 2.2, 16), TZ + 1.5, TZ + 4.5));
    return { x, roll, s, spokes, wound };
  }
  const feed = plate(LX, FEED);
  // the viewer: an upright screen at the back, its glass on the face toward the desk
  const [vr, vi] = rings(60, 4, 100, 12, 2.5, 1);
  put(solid(g), prism(P, front, vr, vi, TZ, TZ + 46));
  const glass = mk("path", { d: poly(fillet([P(64, 12, TZ + 42), P(96, 12, TZ + 42), P(96, 12, TZ + 12), P(64, 12, TZ + 12)], [2, 2, 2, 2], 3)), class: "nf" }, g);
  const take = plate(RX, TAKE);
  const x0 = LX + FEED, x1 = RX - TAKE, fz = TZ + 1.8;
  mk("path", { d: poly(fillet([P(x0, PY - 3, fz), P(x1, PY - 3, fz), P(x1, PY + 3, fz), P(x0, PY + 3, fz)], [0.5, 0.5, 0.5, 0.5], 2)) }, g);
  const frames = mk("path", { class: "nf lo" }, g);
  const [hr, hi] = rings(72, PY - 7, 88, PY + 7, 3, 1);
  put(solid(g), prism(P, front, hr, hi, TZ, TZ + 9));

  const pos = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  // film leaves the feed roll and winds onto the take-up roll as it runs
  function spin(p, roll, a) {
    p.roll = roll;
    p.wound.setAttribute("d", poly(disc(p.x, PY, roll).map((q) => P(q.u, q.v, TZ + 1.6))));
    let d = "";
    for (let k = 0; k < 3; k++) {
      const t = a + (k * 2 * Math.PI) / 3, c = Math.cos(t), s = Math.sin(t);
      d += seg(P(p.x + c * (p.roll + 2), PY + s * (p.roll + 2), TZ + 1.6), P(p.x + c * (PR - 3), PY + s * (PR - 2.5), TZ + 1.6));
    }
    p.spokes.setAttribute("d", d);
  }
  function draw() {
    const v = Math.round(pos.x * 100) / 100;
    if (v === last) return;
    last = v;
    spin(feed, FEED - v * 0.07, v / FEED);
    spin(take, TAKE - 5 + v * 0.11, v / TAKE);
    let d = "";
    for (let x = x0 + (((v % 6) + 6) % 6); x < x1; x += 6) d += seg(P(x, PY - 3, fz), P(x, PY + 3, fz));
    frames.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (!on) pos.t = REST;
    glass.classList.toggle("hi", !on);
    take.s.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round(pos.t) + "fr" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      on = x > -10 && x < W + 10 && y > -30 && y < D + 15;
      if (on) pos.t = Math.round(clamp(x, 0, W) * 0.75);
      retarget();
    },
    leave: () => { on = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { pos.k = 100 * v; pos.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "moviola",
  means: "A flatbed film editing table: the film runs across toward the pointer and the plates spin under it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[122, 134], [247, 197], [196, 171], null],
  mount,
});
