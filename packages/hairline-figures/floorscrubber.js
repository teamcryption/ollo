/**
 * Floor scrubber: a walk-behind scrubber, a rounded tank body on two rear
 * wheels, a handle bar rising behind with its control button, a squeegee
 * trailing under the back and a round scrub deck under the front with the
 * brush beneath it. The pointer's place across the machine is the drive: the
 * deck lowers to the floor and the brush spins faster the further right. At
 * rest the deck is raised and still, the control button bright. The slider is
 * the brush's top speed.
 *
 * The pattern: one continuous value (springs on the deck's height and the
 * brush's angle); the hit is the pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DX = 22, RD = 15, UP = 7, DOWN = 0.6, REST = 0.3;

function tube(P, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), n = d.map((x) => x / L);
  const h = Math.hypot(n[0], n[1]), u = h > 1e-6 ? [n[1] / h, -n[0] / h, 0] : [1, 0, 0];
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const ring = (c) => Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return [ring(a), ring(b)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-34, -18, 0], [DX + RD, 18, 0], [DX + RD, -18, 0], [-34, 18, 0], [-36, 0, 72], [DX, -RD, UP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const draw2 = (parent, a, b, r, cap) => {
    const [ra, rb] = tube(P, a, b, r);
    mk("path", { class: "sil", d: poly(hull(ra.concat(rb))) }, parent);
    if (cap) mk("path", { class: "nf lo", d: poly(rb) }, parent);
  };

  draw2(g, [-14, -18, 6], [-14, -14, 6], 6, false);
  for (const y of [-10, 10]) draw2(g, [-22, y, 30], [-35, y, 68], 1.3, false);
  draw2(g, [-35, -12, 68], [-35, 12, 68], 1.6, false);
  const btn = flatDot(g, C, 1.6, "dot");
  place(btn, P(-35, 0, 70));
  const [qr, qi] = rings(-30, -19, -26, 19, 2, 0.6);
  put(solid(g), prism(P, front, qr, qi, 1, 4));
  const brush = solid(g), ticks = mk("path", { class: "nf lo" }, brush.g), deck = solid(g);
  const [br, bi] = rings(-22, -15, 16, 15, 7, 1.5);
  put(solid(g), prism(P, front, br, bi, 12, 34));
  mk("path", { class: "nf lo", d: poly(circ(4, 24).map((q) => P(-10 + q.u, q.v, 34))) }, g);
  draw2(g, [-14, 14, 6], [-14, 18, 6], 6, true);

  const ring = (r, z) => circ(r, 48).map((q) => ({ ...q, u: q.u + DX, v: q.v }));
  const h = spring(UP), ang = spring(REST);
  let drawn = "";
  function draw() {
    const key = h.x.toFixed(3) + "," + ang.x.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const z = h.x;
    put(brush, prism(P, front, ring(RD - 1.5), null, z - 3, z));
    put(deck, prism(P, front, ring(RD), ring(RD - 1.4), z, z + 4));
    let d = "";
    for (let i = 0; i < 12; i++) {
      const a = ang.x + (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      if (front({ u: c, v: s, nu: c, nv: s })) d += seg(P(DX + (RD - 1.5) * c, (RD - 1.5) * s, z - 3), P(DX + (RD - 1.5) * c, (RD - 1.5) * s, z));
    }
    ticks.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const a = stepS(h, dt), b = stepS(ang, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function drive(t) {
    h.t = t === null ? UP : lerp(UP, DOWN, Math.min(1, t * 3));
    ang.t = t === null ? REST : REST + t * (top / 250) * Math.PI * 2;
    deck.sil.classList.toggle("hi", t !== null);
    btn.setAttribute("class", t === null ? "dot" : "dot m");
    read.textContent = t === null ? "rest" : Math.round((t * top) / 5) * 5 + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => drive(sx < 40 || sx > 360 || sy < 10 || sy > 310 ? null : clamp((sx - 80) / 240, 0, 1)),
    leave: () => drive(null),
  }));
  bag.add(() => svg.replaceChildren());
  drive(null);
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "floorscrubber",
  means: "A walk-behind floor scrubber: the scrub deck lowers to the floor and the brush spins faster the further right the pointer is.",
  rules: [1, 3, 5, 8],
  range: [150, 250, 350],
  tour: [[150, 150], [238, 234], [310, 220], null],
  mount,
});
