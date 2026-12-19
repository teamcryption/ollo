/**
 * Panoramic dental x-ray: a floor plate, a tall column, an arm over the
 * patient's place, and under it the rotating unit: a bar with the tube head
 * at one end and the sensor at the other, swinging round the bite block. The
 * pointer is where the tube head goes: the unit turns on a spring to aim it.
 * At rest the unit stands a little turned, the head bright. The slider is the
 * reach.
 *
 * The pattern: a continuous aim (officechairs), hit on the floor's plane.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.55, R = 22;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-50, -30, 0], [32, 30, 0], [32, -30, 0], [-50, 30, 0], [-46, -6, 88], [-30, 30, 70], [30, -30, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-50, -26, 30, 26, 7, 2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [cr, ci] = rings(-46, -7, -36, 7, 3.5, 1.2);
  put(solid(g), prism(P, front, cr, ci, 3, 82));

  const chin = { g: mk("g", {}, g) };
  put(solid(chin.g), prism(P, front, disc(0, 0, 1.6), null, 3, 40));
  put(solid(chin.g), prism(P, front, disc(0, 0, 4.5, 32), disc(0, 0, 3.4, 32), 40, 43));
  put(solid(chin.g), prism(P, front, disc(0, 0, 1.4), null, 43, 50));
  const head = solid(g), sensor = solid(g), bar = solid(g);
  const pivot = solid(g), arm = solid(g);
  put(pivot, prism(P, front, disc(0, 0, 3, 24), null, 76, 82));
  const [ar, ai] = rings(-46, -5, 5, 5, 4, 1.4);
  put(arm, prism(P, front, ar, ai, 82, 88));
  const HEAD = rings(R - 6, -6.5, R + 6, 6.5, 3.5, 1.2), SENS = rings(-R - 1.8, -8, -R + 1.8, 8, 1.2, 0.5), BAR = rings(-R - 3, -3, R + 3, 3, 3, 1);
  head.sil.classList.add("hi");

  const sp = spring(REST);
  let drawn = NaN, order = "";
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(head, prism(P, front, turn(HEAD[0], a), turn(HEAD[1], a), 46, 70));
    put(sensor, prism(P, front, turn(SENS[0], a), turn(SENS[1], a), 40, 70));
    put(bar, prism(P, front, turn(BAR[0], a), turn(BAR[1], a), 70, 76));
    const d = R * (Math.cos(a) + Math.sin(a));
    const parts = [[chin, 0], [head, d], [sensor, -d]].sort((p, q) => p[1] - q[1]);
    const key = parts.map((p) => p[1]).join();
    if (key !== order) { order = key; for (const [s] of parts) g.appendChild(s.g); g.appendChild(bar.g); g.appendChild(pivot.g); g.appendChild(arm.g); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { sp.t = sp.t + wrap(REST - sp.t); read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
    if (d > 60 * reach || d < 3) { if (d > 60 * reach) aim(null); return; }
    const t = Math.atan2(y, x);
    sp.t = sp.t + wrap(t - sp.t);
    const deg = Math.round(((t * 180) / Math.PI + 360) % 360);
    read.textContent = deg + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "panoramicxray",
  means: "A panoramic dental x-ray: the tube arm swings round the bite block to aim its head at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[254, 249], [108, 220], [290, 235], null],
  mount,
});
