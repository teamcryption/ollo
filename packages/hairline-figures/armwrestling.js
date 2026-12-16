/**
 * Arm wrestling table: a slab top on a tapered pedestal, two round elbow pads
 * in the middle, a cushioned touch pad toward each end and a grip peg beyond
 * it on a collar. The pointer picks a side by where it is along the table:
 * that side's peg tilts down toward its touch pad, further the nearer the
 * pointer is to the end, and the other peg stands back up. At rest the left
 * peg leans a little, bright. The slider is the most a peg can tilt.
 *
 * The pattern: a continuous lean (a spring on an angle); the hit is on the
 * table top's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, open, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 34, PX = 37, LEN = 16, REST = [14, 4], V = [0.612, 0.612, 0.5];

function ring3(P, c, d, r, n = 24) {
  const h = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
}
function cyl(P, a, d, len, r) {
  const b = a.map((x, j) => x + d[j] * len), A = ring3(P, a, d, r), B = ring3(P, b, d, r);
  const near = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0 ? B : A;
  return { sil: poly(hull(A.concat(B))), crease: poly(near) };
}
const at = (ring, x, y) => ring.map((s) => ({ ...s, u: s.u + x, v: s.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-42, -20, 0], [42, 20, 0], [42, -20, 0], [-42, 20, 0], [-PX, 0, TOP + LEN + 4], [PX, 0, TOP + LEN + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the pedestal, wider at its foot, then the slab top
  const foot = rrect(-28, -16, 28, 16, 8, 6), head = rrect(-14, -8, 14, 8, 5, 6), hin = rrect(-12.8, -6.8, 12.8, 6.8, 3.8, 6);
  const ped = solid(g);
  put(ped, { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, head, 30)))), crease: open(ringAt(P, run(hin, front), 30)) });
  const [tr, ti] = rings(-42, -20, 42, 20, 7, 1.6);
  put(solid(g), prism(P, front, tr, ti, 30, TOP));

  // far to near: left touch pad, left peg, elbow pads, right touch pad, right peg
  const pegs = [];
  function pad(x0, x1) { const [r, i] = rings(x0, -8, x1, 8, 3.5, 1.2); put(solid(g), prism(P, front, r, i, TOP, TOP + 3.5)); }
  function peg(s) {
    put(solid(g), prism(P, front, at(circ(4.2, 24), s * PX, 0), at(circ(3, 24), s * PX, 0), TOP, TOP + 1.6));
    const p = { s, shaft: solid(g), grip: solid(g), a: spring(s < 0 ? REST[0] : REST[1]), last: NaN };
    pegs.push(p);
  }
  pad(-32, -22); peg(-1);
  for (const y of [-11, 11]) put(solid(g), prism(P, front, at(circ(6.5, 32), 0, y), at(circ(5.3, 32), 0, y), TOP, TOP + 2.4));
  pad(22, 32); peg(1);

  function draw(p) {
    if (Math.abs(p.a.x - p.last) < 0.01) return;
    p.last = p.a.x;
    const t = (p.a.x * Math.PI) / 180, d = [-p.s * Math.sin(t), 0, Math.cos(t)];
    const b = [p.s * PX, 0, TOP + 1.6];
    put(p.shaft, cyl(P, b, d, LEN - 5, 2.2));
    put(p.grip, cyl(P, b.map((x, j) => x + d[j] * (LEN - 5)), d, 5, 3.3));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const p of pegs) { if (stepS(p.a, dt)) moving = true; draw(p); }
    return moving;
  });
  bag.add(B.unregister);

  let side = 0, amt = 0;
  function retarget() {
    pegs.forEach((p) => {
      p.a.t = side === 0 ? (p.s < 0 ? REST[0] : REST[1]) : p.s === side ? 4 + (maxT - 4) * amt : 0;
      const hi = side === 0 ? p.s < 0 : p.s === side;
      p.shaft.sil.classList.toggle("hi", hi); p.grip.sil.classList.toggle("hi", hi);
    });
    read.textContent = side === 0 ? "rest" : Math.round(4 + (maxT - 4) * amt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], TOP);
      if (Math.abs(x) > 52 || Math.abs(y) > 30 || Math.abs(x) < 3) { side = 0; } else { side = Math.sign(x); amt = clamp((Math.abs(x) - 3) / 31, 0, 1); }
      retarget();
    },
    leave: () => { side = 0; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxT = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "armwrestling",
  means: "An arm wrestling table: the grip peg on the pointer's side tilts down toward its touch pad, more the nearer the end.",
  rules: [1, 3, 5, 8],
  range: [20, 45, 60],
  tour: [[262, 165], [118, 128], [305, 172], null],
  mount,
});
