/**
 * Sailing winch: a deck winch, a flanged base, the drum with the sheet wrapped
 * round it, a top flange and the socket, with a crank handle in the socket.
 * The pointer is where the hand goes: the handle cranks round to follow it on
 * a spring, the drum turns with it and the sheet winds on or off. At rest the
 * handle stands a little askew with three wraps on, the socket bright.
 * The slider is how quickly the handle follows.
 *
 * The pattern: a continuous aim (an angle on a spring, unwrapped so turns add
 * up and clamped to two either way); the hit is on the deck, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, ringAt, rings, run, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 13, TOP = 23, ARM = 24, REST = 0.6, MAXT = Math.PI * 4;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.7);
  fit(C, [[-ARM, -ARM, 0], [ARM, ARM, 0], [ARM, -ARM, TOP + 16], [-ARM, ARM, TOP + 16], [10, 52, 1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the sheet, leaving the drum toward the viewer, behind nothing
  const tail = mk("path", { class: "nf sil" }, g);
  tail.setAttribute("d", open([P(R, 2, 7), P(8, 30, 3), P(10, 52, 1)]));
  place(flatDot(g, C, 1.6, "dot off"), P(10, 52, 0));
  put(solid(g), prism(P, front, circ(17, 48), circ(15.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(R, 48), null, 3, 20));
  const wraps = [0, 1, 2, 3, 4].map(() => mk("path", { class: "nf lo" }, g));
  put(solid(g), prism(P, front, circ(15.5, 48), circ(14.2, 48), 20, TOP));
  const cap = solid(g);
  put(cap, prism(P, front, circ(7, 32), circ(5.8, 32), TOP, TOP + 4));
  const mark = flatDot(g, C, 1.3, "dot off");
  const arm = solid(g), grip = solid(g);
  const ARMR = rings(-3, -2, ARM, 2, 1.8, 0.6), GRIP = circ(2.8, 20);
  const front2 = run(circ(R + 0.3, 48), front);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(arm, prism(P, front, turn(ARMR[0], a), turn(ARMR[1], a), TOP + 4, TOP + 7));
    const ex = (ARM - 2) * Math.cos(a), ey = (ARM - 2) * Math.sin(a);
    put(grip, prism(P, front, GRIP.map((q) => ({ ...q, u: q.u + ex, v: q.v + ey })), null, TOP + 7, TOP + 16));
    // the drum turns with the handle: a mark on the top flange, and the wraps wind on as it turns
    place(mark, P(14.8 * Math.cos(-a * 0.5), 14.8 * Math.sin(-a * 0.5), TOP));
    const t = (a - REST) / (Math.PI * 2), n = clamp(Math.round(3 + t), 1, 5);
    wraps.forEach((w, i) => w.setAttribute("d", i < n ? open(ringAt(P, front2, 6 + i * 3)) : ""));
    if (over) read.textContent = (t > 0.05 ? "+" : t < -0.05 ? "-" : "") + Math.abs(t).toFixed(1) + " t";
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const aim = Math.atan2(over[1], over[0]);
      sp.t = clamp(sp.t + wrap(aim - sp.t), REST - MAXT, REST + MAXT);
    } else sp.t = REST;
    cap.sil.classList.toggle("hi", !over);
    arm.sil.classList.toggle("hi", !!over);
    grip.sil.classList.toggle("hi", !!over);
    mark.setAttribute("class", over ? "dot m" : "dot off");
    if (!over) read.textContent = "rest";
    drawn = NaN;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), r = Math.hypot(x, y);
      over = r > ARM + 30 || r < 3 ? (r < 3 ? over : null) : [x, y];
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
  name: "sailwinch",
  means: "A sailing winch: the handle cranks round after the pointer, the drum turns and the sheet winds on.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[127, 78], [280, 130], [150, 230], null],
  mount,
});
