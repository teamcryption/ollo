/**
 * Turret clock movement: a flat-bed iron frame on two legs, two upright
 * wheels of the train on the bed, a leading-off rod rising from it with a
 * crank arm on top, and a long pendulum hung from the bed's front edge. The
 * pointer's place along the frame swings the pendulum towards it and turns
 * the leading-off rod, both on springs. At rest the pendulum leans a little
 * and the rod's crank arm is bright. The slider is how far the pendulum swings.
 *
 * The pattern: one continuous value (a spring on each moving part); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 32, ZR = 96, RX = 24, PY = 22, PL = 30, RB = 7, A0 = 0.9, F0 = -0.1;
const yring = (P, x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x + r * Math.cos(a), y, z + r * Math.sin(a)); });
const ycyl = (P, x, z, y0, y1, r) => poly(hull(yring(P, x, y0, z, r).concat(yring(P, x, y1, z, r))));
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-40, -18, 0], [40, 18, 0], [40, -18, 0], [-40, 18, 0], [RX, 0, ZR + 3], [-22, PY, ZB - PL - RB], [22, PY, ZB - PL - RB]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the legs and the bed
  for (const x of [-32, 32]) { const [r, i] = rings(x - 4, -16, x + 4, 16, 2, 0.8); put(solid(g), prism(P, front, r, i, 0, ZB)); }
  const [br, bi] = rings(-40, -18, 40, 18, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, ZB, ZB + 6));
  // the train: two upright wheels with their arbors
  for (const [x, r] of [[-12, 13], [8, 8]]) {
    const z = ZB + 6 + r + 1;
    mk("path", { class: "sil", d: ycyl(P, x, z, -1.5, 1.5, r) }, g);
    mk("path", { class: "nf lo", d: poly(yring(P, x, 1.5, z, r - 2)) + poly(yring(P, x, 1.5, z, 1.4, 12)) }, g);
  }
  // the leading-off rod, its bearing, and the crank arm on top
  put(solid(g), prism(P, front, disc(RX, 0, 4, 24), disc(RX, 0, 3.2, 24), ZB + 6, ZB + 12));
  put(solid(g), prism(P, front, disc(RX, 0, 1.6), null, ZB + 12, ZR));
  const crank = solid(g);
  const [kr, ki] = rings(-2.5, -2, 15, 2, 1.8, 0.7);
  // the pendulum: its rod and bob, in front of the bed
  const prod = mk("path", { class: "nf sil" }, g);
  const bob = mk("path", { class: "sil" }, g), bobIn = mk("path", { class: "nf lo" }, g);

  const sa = spring(A0), sf = spring(F0);
  let last = "", over = null;

  function draw() {
    const key = sa.x.toFixed(3) + "," + sf.x.toFixed(3);
    if (key === last) return;
    last = key;
    put(crank, prism(P, front, turn(kr, sa.x, RX, 0), turn(ki, sa.x, RX, 0), ZR, ZR + 3));
    const bx = PL * Math.sin(sf.x), bz = ZB + 2 - PL * Math.cos(sf.x);
    prod.setAttribute("d", seg(P(-0.8, PY, ZB + 2), P(bx - 0.8, PY, bz)) + seg(P(0.8, PY, ZB + 2), P(bx + 0.8, PY, bz)));
    bob.setAttribute("d", ycyl(P, bx, bz, PY - 1.5, PY + 1.5, RB));
    bobIn.setAttribute("d", poly(yring(P, bx, PY + 1.5, bz, RB - 1.8)));
  }

  const B = register(stage, (dt) => { const a = stepS(sa, dt), b = stepS(sf, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function setOver(x) {
    over = x;
    sa.t = x === null ? A0 : A0 + x / 10;
    sf.t = x === null ? F0 : clamp(x / 40, -1, 1) * 0.45 * amp;
    crank.sil.classList.toggle("hi", x === null);
    bob.classList.toggle("hi", x !== null);
    const m = Math.round((((sa.t / (Math.PI * 2)) * 60) % 60 + 60) % 60);
    read.textContent = x === null ? "rest" : String(m).padStart(2, "0") + " min";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      setOver(Math.abs(x) > 60 || Math.abs(y) > 44 ? null : clamp(x, -44, 44));
    },
    leave: () => setOver(null),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(null);
  draw();
  return { set: (v) => { amp = v; if (over !== null) setOver(over); }, destroy: bag.dispose };
}

hairline({
  name: "towerclock",
  means: "A turret clock movement: the pendulum swings towards the pointer and the leading-off rod turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[218, 263], [122, 198], [278, 276], null],
  mount,
});
