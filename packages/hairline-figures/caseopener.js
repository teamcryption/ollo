/**
 * Case wrench: a holder block clamps a watch case, and a wrench bar lies
 * across the case back, its two jaw pins set in the back's notches, a knob
 * at its middle. The pointer is where the wrench turns: the bar twists on a
 * spring to point at it, taking the case back round. At rest it sits a little
 * askew, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit
 * is on the case back's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 15, REST = 0.35, PIN = 18;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrapH = (a) => a - Math.PI * Math.round(a / Math.PI);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-40, -40, 0], [40, 40, 0], [40, -40, 0], [-40, 40, 0], [0, 0, 32], [-34, -34, 26], [34, 34, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-40, -40, 40, 40, 10, 2); put(solid(g), prism(P, front, r, i, 0, 10)); }
  put(solid(g), prism(P, front, disc(0, 0, 26, 64), disc(0, 0, 24.6, 64), 10, ZB));
  mk("path", { class: "nf lo", d: poly(disc(0, 0, 15, 48).map((q) => P(q.u, q.v, ZB))) }, g);
  const pins = [solid(g), solid(g)], bar = solid(g), knob = solid(g);
  bar.sil.classList.add("hi");
  const BAR = rings(-34, -4.5, 34, 4.5, 3, 1.4);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const ends = [PIN, -PIN].map((d) => [d * Math.cos(a), d * Math.sin(a)]).sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    ends.forEach(([x, y], k) => put(pins[k], prism(P, front, disc(x, y, 2.4, 16), null, ZB, 22)));
    put(bar, prism(P, front, turn(BAR[0], a), turn(BAR[1], a), 22, 26));
    put(knob, prism(P, front, disc(0, 0, 6, 32), disc(0, 0, 4.8, 32), 26, 32));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const to = p ? Math.atan2(p[1], p[0]) : REST;
    sp.t = sp.t + wrapH(to - sp.t);
    const deg = ((Math.round((sp.t * 180) / Math.PI) % 180) + 180) % 180;
    read.textContent = p ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], ZB), r = Math.hypot(x, y);
      aim(r > 6 && r < 64 ? [x, y] : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "caseopener",
  means: "A case wrench on a watch case: the bar twists round to point at the pointer, turning the case back with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[281, 165], [200, 210], [140, 160], null],
  mount,
});
