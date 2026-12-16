/**
 * Sand mill: a toy on a base, an upright back board holding a funnel hopper
 * at the top and a six-paddle wheel below it, with a small heap of sand at
 * its foot. The pointer's nearness opens the hopper: sand pours from the
 * spout onto the paddles and the wheel turns, faster the closer the pointer
 * comes, falling off to a slow floor. At rest the wheel stands still, the
 * stream is off and the hopper is bright. The slider is the wheel's top speed.
 *
 * The pattern: a continuous value (a spring on the speed) from a falloff;
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = -4, CZ = 30, RW = 12, R0 = 3, Y0 = 1, Y1 = 7, NP = 6, REACH = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-22, -8, 0], [22, 18, 0], [22, -8, 0], [-22, 18, 0], [-18, -3, 70], [18, -3, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-22, -8, 22, 18, 5, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [kr, ki] = rings(-18, -4, 18, -1, 1.2, 0.5);
  put(solid(g), prism(P, front, kr, ki, 4, 70));
  // the heap of sand under the wheel
  put(solid(g), { sil: poly(hull(ringAt(P, circ(9, 24).map((q) => ({ ...q, u: q.u + 1, v: q.v + 7 })), 4).concat(ringAt(P, circ(1.6, 12).map((q) => ({ ...q, u: q.u + 1, v: q.v + 7 })), 13)))), crease: "" });
  // the axle from the board, then the paddles, ordered by depth each frame
  mk("path", { class: "nf lo", d: open([P(CX, -1, CZ), P(CX, Y1, CZ)]) }, g);
  // the wheel's back disc, the paddles stand on its face
  mk("path", { d: poly(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return P(CX + (RW + 1) * Math.cos(a), Y0, CZ + (RW + 1) * Math.sin(a)); })) }, g);
  const wheel = mk("g", {}, g);
  const paddles = Array.from({ length: NP }, () => mk("path", { class: "sil" }, wheel));
  const hub = mk("path", { class: "sil" }, g);
  hub.setAttribute("d", poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(CX + 3.4 * Math.cos(a), Y1 + 0.2, CZ + 3.4 * Math.sin(a)); })));
  const stream = mk("path", { class: "nf dash" }, g);
  // the hopper: a funnel, wide top on a small spout, sand level inside
  const foot = rrect(-2.4, 2, 2.4, 6.4, 2, 8), rim = rrect(-11, -1, 11, 15, 4, 8), inner = rrect(-9.8, 0.2, 9.8, 13.8, 2.8, 8);
  const hopper = solid(g);
  put(hopper, { sil: poly(hull(ringAt(P, foot, 52).concat(ringAt(P, rim, 64)))), crease: open(ringAt(P, run(inner, front), 64)) });
  put(solid(g), prism(P, front, circ(1.5, 12).map((q) => ({ ...q, v: q.v + 4.2 })), circ(0.9, 12).map((q) => ({ ...q, v: q.v + 4.2 })), 47, 52));

  const sp = spring(0);
  let ang = 0.26, last = NaN, on = false;
  function draw() {
    if (ang === last) return;
    last = ang;
    const ps = [];
    for (let k = 0; k < NP; k++) {
      const a = ang + (k * Math.PI * 2) / NP, c = Math.cos(a), s = Math.sin(a);
      const q = (r, y) => P(CX + r * c, y, CZ + r * s);
      ps.push({ el: paddles[k], d: poly([q(R0, Y0), q(RW, Y0), q(RW, Y1), q(R0, Y1)]), key: 0.61 * (CX + 7 * c + 4) + 0.5 * (CZ + 7 * s) });
    }
    ps.sort((a, b) => a.key - b.key).forEach((p, i) => { p.el.setAttribute("d", p.d); wheel.appendChild(paddles[i] === p.el ? p.el : p.el); });
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (Math.abs(sp.x) > 0.05) ang -= (sp.x / 60) * Math.PI * 2 * dt;
    draw();
    stream.setAttribute("d", sp.x > 3 ? open([P(0, 4.2, 47), P(0, 4.2, CZ + 9)]) : "");
    return m || Math.abs(sp.x) > 0.05;
  });
  bag.add(B.unregister);

  function aim(p) {
    let rpm = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y - 5);
      if (d < REACH + 20) rpm = top * Math.max(0.15, 1 - d / REACH);
    }
    on = rpm > 0;
    sp.t = rpm;
    hopper.sil.classList.toggle("hi", !on);
    paddles.forEach((e) => e.classList.toggle("hi", on));
    hub.classList.toggle("hi", on);
    read.textContent = on ? Math.round(rpm) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "sandmill",
  means: "A sand mill toy: sand pours from the hopper onto the paddle wheel, which turns faster the nearer the pointer comes.",
  rules: [1, 3, 5, 7],
  range: [20, 40, 60],
  tour: [[189, 261], [123, 245], [277, 265], null],
  mount,
});
