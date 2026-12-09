/**
 * Laser cutter: a desktop laser box with its glass lid raised on the back
 * hinge, a slatted bed inside, two side rails, a gantry beam across them and
 * the laser head riding the beam. The pointer over the bed is where to cut:
 * the beam slides along the rails and the head along the beam to it, on a
 * spring, with its spot on the bed under the nozzle. At rest the head is parked near
 * the back corner and the spot is bright. The slider is the spring.
 *
 * The pattern: a continuous aim (terrain's spring); the hit is on the bed's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, flatDot, hull, open, place, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 24, BED = 23, W = 100, D = 64, LT = 2, LA = rad(100), REST = [32, 24];
const XR = [15, 80], YR = [12, 46];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const lid = (u, v, w) => [u, v * Math.cos(LA) - w * Math.sin(LA), BZ + v * Math.sin(LA) + w * Math.cos(LA)];
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], lid(0, D, LT), lid(W, D, LT)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the lid: a thin plate turned up about the back edge, its window drawn on the face we see
  const lidRing = rrect(0, 0, W, D, 4, 4), win = rrect(9, 8, W - 9, D - 8, 3, 4);
  const lidPts = lidRing.map((q) => P(...lid(q.u, q.v, 0))).concat(lidRing.map((q) => P(...lid(q.u, q.v, LT))));
  const lidS = solid(g);
  put(lidS, { sil: poly(hull(lidPts)), crease: poly(win.map((q) => P(...lid(q.u, q.v, 0)))) });
  const body = box(0, 0, W, D, 5, 2, 0, BZ);
  // the opening, the bed's slats, and the vent on the near face
  let d = poly(rrect(6, 6, W - 6, D - 6, 3, 4).map((q) => P(q.u, q.v, BZ)));
  for (let x = 20; x <= 80; x += 10) d += seg(P(x, 9, BED), P(x, D - 9, BED));
  for (let k = 0; k < 4; k++) d += seg(P(W - 30 + k * 5, D, 8), P(W - 30 + k * 5, D, 16));
  mk("path", { class: "nf lo", d }, body.g);
  const spot = flatDot(g, C, 1.6, "dot");
  box(4, 6, 9, D - 6, 1.5, 0.6, BZ, BZ + 4);
  box(W - 9, 6, W - 4, D - 6, 1.5, 0.6, BZ, BZ + 4);
  const beamL = solid(g), head = solid(g), nozzle = solid(g), beamR = solid(g);

  const sx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), sy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "";
  function draw() {
    const hx = sx.x, hy = sy.x, k = hx.toFixed(2) + "," + hy.toFixed(2);
    if (k === key) return;
    key = k;
    box(4, hy - 3, hx - 4, hy + 3, 1.2, 0.5, BZ + 4, BZ + 8, beamL);
    box(hx - 5, hy - 5, hx + 5, hy + 6, 2, 0.8, BZ + 1.5, BZ + 14, head);
    box(hx - 2, hy + 4, hx + 2, hy + 10, 1, 0.5, BZ + 4, BZ + 9, nozzle);
    box(hx + 4, hy - 3, W - 4, hy + 3, 1.2, 0.5, BZ + 4, BZ + 8, beamR);
    place(spot, P(hx, hy + 8, BED));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function set(t) {
    [sx.t, sy.t] = t ?? REST;
    head.sil.classList.toggle("hi", t !== null);
    spot.setAttribute("class", t ? "dot m" : "dot");
    read.textContent = t ? `${Math.round((t[0] - XR[0]) * 9)},${Math.round((t[1] - YR[0]) * 9)}` : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BED);
      set(x < -8 || x > W + 8 || y < -8 || y > D + 8 ? null : [clamp(x, XR[0], XR[1]), clamp(y, YR[0], YR[1])]);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lasercutter",
  means: "A desktop laser cutter with its lid raised: the gantry and head travel over the bed to where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 175], [201, 228], [150, 215], null],
  mount,
});
