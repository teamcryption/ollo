/**
 * Proctor rammer: a compaction mould clamped to its base plate, filled to the
 * rim, and the rammer standing on the soil, a foot, a guide sleeve, and the
 * rod and handle that lift inside it. The pointer picks one of eight blow
 * spots round the mould: the rammer moves to it, the rod lifts in its sleeve
 * and drops, and the blow count goes up. At rest the rod is held up, its
 * handle bright. The slider is the drop height.
 *
 * The pattern: one of many round a ring (a discrete choice on the 700ms
 * tween); the hit is on the soil's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, lerp, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RM = 16, SOIL = 26, SPOT = 9, N = 8, SLV = 44, HOLD = 12, REST = 5;
const cyl = (cx, cy, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
const spot = (k) => [SPOT * Math.cos((k * 2 * Math.PI) / N), SPOT * Math.sin((k * 2 * Math.PI) / N)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-27, -27, 0], [27, 27, 0], [27, -27, 0], [-27, 27, 0], [-SPOT, -SPOT, SOIL + SLV + 50], [SPOT, SPOT, SOIL + SLV + 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, z0, z1) => { const [a, b] = rings(x0, y0, x1, y1, r, 1); put(solid(g), prism(P, front, a, b, z0, z1)); };

  box(-27, -27, 27, 27, 6, 0, 4);
  box(-24, -3, -18, 3, 1.5, 4, 11);
  box(-3, -24, 3, -18, 1.5, 4, 11);
  put(solid(g), prism(P, front, cyl(0, 0, RM, 64), cyl(0, 0, RM - 1.4, 64), 4, SOIL));
  const dots = [];
  for (let k = 0; k < N; k++) { const d = flatDot(g, C, 1.3, "dot off"); place(d, P(...spot(k), SOIL)); dots.push(d); }
  box(18, -3, 24, 3, 1.5, 4, 11);
  box(-3, 18, 3, 24, 1.5, 4, 11);

  // the rammer: foot, sleeve, rod, handle
  const foot = solid(g), sleeve = solid(g), rod = solid(g), handle = solid(g);
  let pr = tween(1);
  let from = spot(REST), to = spot(REST), base0 = HOLD, base1 = HOLD, last = "";
  function draw(now) {
    const t = tval(pr, now), x = lerp(from[0], to[0], t), y = lerp(from[1], to[1], t);
    const lift = lerp(base0, base1, t) + 22 * drop * Math.sin(Math.PI * t), key = x.toFixed(2) + y.toFixed(2) + lift.toFixed(2);
    if (key === last) return;
    last = key;
    const zs = SOIL + 3 + SLV, zr = zs + lift;
    put(foot, prism(P, front, cyl(x, y, 7.5, 28), cyl(x, y, 6.3, 28), SOIL, SOIL + 3));
    put(sleeve, prism(P, front, cyl(x, y, 5.6, 24), cyl(x, y, 4.4, 24), SOIL + 3, zs));
    put(rod, prism(P, front, cyl(x, y, 2.2, 16), null, zs, zr + 2));
    put(handle, prism(P, front, cyl(x, y, 6, 24), cyl(x, y, 4.8, 24), zr + 2, zr + 9));
  }
  draw(performance.now());
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(pr, now); });
  bag.add(B.unregister);

  let act = -2, blows = 0;
  function pick(k) {
    if (k === act) return;
    const now = performance.now(), t = tval(pr, now);
    from = [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
    base0 = lerp(base0, base1, t);
    to = spot(k < 0 ? REST : k);
    base1 = k < 0 ? HOLD : 0;
    act = k;
    if (k >= 0) blows++;

    pr = tween(0);
    tset(pr, 1, now, 0);
    handle.sil.classList.toggle("hi", k < 0);
    foot.sil.classList.toggle("hi", k >= 0);
    read.textContent = k < 0 ? "rest" : blows + (blows === 1 ? " blow" : " blows");
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, SOIL), r = Math.hypot(x, y);
    if (r > RM + 12) return -1;
    return ((Math.round(Math.atan2(y, x) / ((2 * Math.PI) / N)) % N) + N) % N;
  }
  pick(-1);
  blows = 0;
  bag.add(pointer(stage, { move: (p) => pick(hit(p)), leave: () => pick(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; }, destroy: bag.dispose };
}

hairline({
  name: "proctorrammer",
  means: "A Proctor rammer in its mould: it moves to the blow spot nearest the pointer, lifts in its sleeve and drops.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[215, 229], [186, 229], [200, 244], null],
  mount,
});
