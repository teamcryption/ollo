/**
 * Corner rounder: a desk punch, a base plate with a pivot tower at its back,
 * a long lever with a knob reaching over a plunger, and a card lying on the
 * plate with one corner under the plunger. The pointer's height over the
 * punch says how far the lever goes down, on a spring: the plunger drops and,
 * in the last stretch, the card's corner punches round. At rest the lever is
 * up and its knob is bright. The slider is how quickly the lever follows.
 *
 * The pattern: a continuous angle on one pivot; the hit is the pointer's
 * screen height against the punch's fixed rest box.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [10, 31, 36], DIR = [1, 0], SP = 42, LEN = 70, PL = 29.3, CZ = 4, CT = 1.2;
const UP = 13, DOWN = -2, REST = 13, RMAX = 10;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [86, 50, 0], [86, 0, 0], [0, 50, 0], [10, 31, 55], [80, 31, 58], [80, 31, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, 86, 50, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, CZ));
  const [tr, ti] = rings(2, 22, 18, 40, 4, 1.4);
  put(solid(g), prism(P, front, tr, ti, CZ, PV[2] + 3));
  // the card: a thin plate, its near corner rounding as the punch comes down
  const card = mk("path", { class: "sil" }, g), cardTop = mk("path", { class: "nf lo" }, g);
  const plunger = mk("path", { class: "sil" }, g), foot = mk("path", { class: "nf lo" }, g);
  const lever = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const PX = PV[0] + DIR[0] * SP, PY = PV[1] + DIR[1] * SP;

  const rod = (s0, s1, r, a) => {
    const e = [DIR[0] * Math.cos(a), DIR[1] * Math.cos(a), Math.sin(a)], u = [-DIR[1], DIR[0], 0];
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const ring = (s) => Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2, q = (j) => PV[j] + e[j] * s + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    return poly(hull(ring(s0).concat(ring(s1))));
  };

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const deg = Math.round(s.x * 20) / 20;
    if (deg === last) return;
    last = deg;
    const a = rad(deg), press = (UP - deg) / (UP - DOWN), rc = lerp(0.6, RMAX, clamp((press - 0.7) / 0.3, 0, 1));
    const out = fillet([[22, 8], [PX + RMAX, 8], [PX + RMAX, PY + RMAX], [22, PY + RMAX]], [1, 1, rc, 1], 6);
    const top = out.map(([x, y]) => P(x, y, CZ + CT)), bot = out.map(([x, y]) => P(x, y, CZ));
    card.setAttribute("d", poly(hull(top.concat(bot))));
    cardTop.setAttribute("d", poly(top));
    const zt = PV[2] + SP * Math.sin(a), zb = zt - PL;
    put({ sil: plunger, cr: foot }, prism(P, front, disc(PX, PY, 4), disc(PX, PY, 2.8), zb, zt));
    foot.setAttribute("d", poly(disc(PX, PY, 4).map((q) => P(q.u, q.v, zb))));
    lever.setAttribute("d", rod(-3, LEN - 10, 2.4, a));
    knob.setAttribute("d", rod(LEN - 11, LEN, 4.2, a));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const lo = P(43, 50, 0)[1], hi = P(80, 31, 56)[1] - 14, xs = [P(0, 50, 0)[0], P(86, 0, 0)[0]];
  function aim(deg) {
    const on = deg !== null;
    s.t = on ? deg : REST;
    knob.classList.toggle("hi", !on);
    card.classList.toggle("hi", on);
    const pr = on ? (UP - deg) / (UP - DOWN) : 0;
    read.textContent = on ? (lerp(0.5, 6, clamp((pr - 0.7) / 0.3, 0, 1))).toFixed(1) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = sx > xs[0] - 20 && sx < xs[1] + 20 && sy > hi - 30 && sy < lo + 24;
      aim(inside ? lerp(UP, DOWN, clamp((sy - hi) / (lo - hi), 0, 1)) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cornerrounder",
  means: "A corner rounder punch: lower the pointer over it and the lever presses down until the card's corner punches round.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 122], [200, 200], [205, 232], null],
  mount,
});
