/**
 * Chip scanner: a handheld paddle reader lying on the bench, a grip with a
 * small display on top, a short neck and an oval paddle head with its coil.
 * The pointer is the animal: the head sweeps round on its pivot to face it,
 * and the read bar on the display fills the closer it is to the head. At rest
 * the head is turned a little aside and the bar holds a short fill, bright.
 * The slider is how quickly the head follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the bench's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, rrect, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, seg,
} = HL;

const PX = -36, PY = -36, A0 = Math.PI / 4, SW = 1.1, REST = A0 - 0.4, HEAD = 32, F0 = 0.3;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const at = (a, x, y) => [PX + x * Math.cos(a) - y * Math.sin(a), PY + x * Math.sin(a) + y * Math.cos(a)];
const turn = (ring, a) => ring && ring.map((q) => {
  const c = Math.cos(a), s = Math.sin(a), [u, v] = at(a, q.u, q.v);
  return { u, v, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c };
});
const PARTS = [
  [rings(-48, -7.5, -4, 7.5, 5, 1.4), 0, 9],
  [rings(-40, -4.8, -12, 4.8, 1.6, 0.6), 9, 10.4],
  [rings(-6, -3.2, 16, 3.2, 1.5, 0.6), 1.5, 5.5],
  [[rrect(12, -18, 54, 18, 17, 14), rrect(13.8, -16.2, 52.2, 16.2, 15.2, 14)], 0, 4.2],
];
const COIL = rrect(22, -9.5, 44, 9.5, 9.5, 10);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const ext = [];
  for (let k = 0; k <= 12; k++) {
    const a = A0 - SW + (k / 12) * 2 * SW;
    for (const [x, y] of [[54, 18], [54, -18], [-48, 8], [-48, -8]]) { const [u, v] = at(a, x, y); ext.push([u, v, 0], [u, v, 11]); }
  }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sols = PARTS.map(() => solid(g));
  const bar = mk("path", { class: "nf hi" }, g), btn = mk("path", { class: "nf lo" }, g);
  const coil = mk("path", { class: "nf lo" }, g);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), fill = spring(F0);
  let over = null, last = "";

  function draw() {
    const a = yaw.x, f = fill.x, key = a.toFixed(4) + f.toFixed(3);
    if (key === last) return;
    last = key;
    PARTS.forEach(([r, z0, z1], i) => put(sols[i], prism(P, front, turn(r[0], a), turn(r[1], a), z0, z1)));
    const p = (x, y, z) => { const [u, v] = at(a, x, y); return P(u, v, z); };
    bar.setAttribute("d", seg(p(-36, 0, 10.6), p(-36 + 20 * f, 0, 10.6)));
    btn.setAttribute("d", poly(ringAt(P, turn(rrect(-46, -3, -42, 3, 1.5), a), 9.1)));
    coil.setAttribute("d", poly(ringAt(P, turn(COIL, a), 4.3)));
  }

  const B = register(stage, (dt) => { const m1 = stepS(yaw, dt), m2 = stepS(fill, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [dx, dy] = over, r = Math.hypot(dx, dy);
      const aim = A0 + clamp(wrap(Math.atan2(dy, dx) - A0), -SW, SW);
      yaw.t = yaw.t + wrap(aim - yaw.t);
      fill.t = clamp(1 - Math.abs(r - HEAD) / 60, 0.08, 1);
      read.textContent = Math.round(fill.t * 100) + "%";
    } else { yaw.t = REST; fill.t = F0; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - PX, dy = y - PY;
      over = Math.hypot(dx, dy) > 130 ? null : [dx, dy];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chipscanner",
  means: "A handheld chip scanner: its paddle head sweeps round to face the pointer, and the read bar fills as it comes close.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[244, 214], [300, 240], [150, 230], null],
  mount,
});
