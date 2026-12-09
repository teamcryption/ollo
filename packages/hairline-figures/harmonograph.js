/**
 * Harmonograph: a square drawing table on four legs, a pendulum weight hung
 * under its middle, a sheet of paper on top with the curve it has traced, and
 * a pen arm pivoting from a post at the far corner. The pointer is where the
 * pen should go: the arm swings on a spring toward it and the pen follows
 * across the paper. At rest the arm stands a little past the diagonal, the
 * pen's dot bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (one spring, on an angle); the hit is on the
 * table's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, prism, proj, rings, ringAt, poly, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const T = 40, TZ = 40, TOP = 43, PX = -32, PY = -32, PZ = 72, L = 50;
const D = Math.PI / 180, MID = 45 * D, REST = 53 * D, SPAN = 30 * D;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-T, -T, 0], [T, T, 0], [T, -T, 0], [-T, T, 0], [PX, PY, PZ + 3], [-T, T, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const leg = (x, y) => box(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 0, TZ, 1, 0.6);
  leg(-35, -35); leg(35, -35); leg(-35, 35);
  // the pendulum under the table: a rod and a heavy weight
  mk("path", { class: "nf sil", d: seg(P(0, 0, TZ), P(0, 0, 17)) }, g);
  put(solid(g), prism(P, front, disc(0, 0, 9, 40), disc(0, 0, 8, 40), 6, 17));
  leg(35, 35);
  box(-T, -T, T, T, TZ, TOP, 4, 1.6);
  put(solid(g), prism(P, front, disc(PX, PY, 2.6), null, TOP, PZ + 1));
  box(-22, -22, 22, 22, TOP, TOP + 0.8, 1, 0.8);
  const trace = [];
  for (let i = 0; i <= 420; i++) { const t = i / 10, e = Math.exp(-0.045 * t); trace.push(P(16 * e * Math.sin(3 * t + 0.6), 16 * e * Math.sin(2 * t), TOP + 0.9)); }
  mk("path", { class: "lo nf", d: open(trace) }, g);
  const penDot = flatDot(g, C, 1.7, "dot");
  const pen = mk("path", { class: "nf sil" }, g);
  const arm = mk("path", { class: "sil" }, g);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(PX, PY, 4.2, 20), PZ - 1).concat(ringAt(P, disc(PX, PY, 4.2, 20), PZ + 2.5)))) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const tx = PX + L * Math.cos(sp.x), ty = PY + L * Math.sin(sp.x), small = circ(1.8, 12);
    const at = (x, y, z) => ringAt(P, small.map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
    arm.setAttribute("d", poly(hull(at(PX, PY, PZ).concat(at(PX, PY, PZ + 2.4), at(tx, ty, PZ - 7), at(tx, ty, PZ - 4.6)))));
    pen.setAttribute("d", seg(P(tx, ty, PZ - 7), P(tx, ty, TOP + 1)));
    place(penDot, P(tx, ty, TOP + 1));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    arm.classList.toggle("hi", over !== null);
    penDot.setAttribute("class", over !== null ? "dot m" : "dot");
    read.textContent = over !== null ? `${Math.round((over - MID) / D)}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      if (Math.abs(x) > T + 14 || Math.abs(y) > T + 14) over = null;
      else over = clamp(Math.atan2(y - PY, x - PX), MID - SPAN, MID + SPAN);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "harmonograph",
  means: "A harmonograph table with its pendulum weight: the pen arm swings toward the pointer and the pen crosses the traced curve.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[145, 154], [200, 205], [250, 175], null],
  mount,
});
