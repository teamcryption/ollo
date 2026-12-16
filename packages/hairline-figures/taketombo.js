/**
 * Bamboo copter (taketombo): a twisted two-bladed rotor on a thin stick. The
 * pointer is how high it should fly: the higher the pointer above the copter,
 * the higher it lifts on a spring, and the rotor turns as it climbs, so it
 * spins on the way up and back down. A dashed drop marks where it stands. At
 * rest it hovers just off the ground, the rotor bright.
 * The slider is the spring's stiffness.
 *
 * The pattern: a continuous lift (terrain's spring, on one height); the hit
 * reads the pointer's height against the rest pose, which never moves.
 */
const {
  Cam, clamp, fit, facing, circ, open, poly, prism, proj, rrect, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BL = 34, BW = 8, ST = 40, HMAX = 34, REST = 6, TW = 0.42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-BL, -BL, 0], [BL, BL, 0], [BL, -BL, ST + HMAX + 4], [-BL, BL, ST + HMAX + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  place(flatDot(g, C, 2.4, "dot off"), P(0, 0, 0));
  const drop = mk("path", { class: "dash" }, g);
  const stick = solid(g), under = mk("path", { class: "lo" }, g), blade = mk("path", { class: "sil hi" }, g);
  const crease = mk("path", { class: "nf lo" }, g), hub = solid(g);
  const ring = rrect(-BL, -BW / 2, BL, BW / 2, BW / 2, 5);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (h.x === last) return;
    last = h.x;
    const z = h.x + ST, f = 0.5 + h.x * 0.09, c = Math.cos(f), s = Math.sin(f);
    // each blade is pitched the opposite way: the twist that makes it fly
    const at = (u, v, o = 0) => P(u * c - v * s, u * s + v * c, z + Math.sign(u) * v * TW - o);
    drop.setAttribute("d", h.x > 1 ? seg(P(0, 0, 0), P(0, 0, h.x)) : "");
    put(stick, prism(P, front, circ(1.8, 12), circ(1.1, 12), h.x, z - 1));
    under.setAttribute("d", poly(ring.map((q) => at(q.u, q.v, 1.6))));
    blade.setAttribute("d", poly(ring.map((q) => at(q.u, q.v))));
    crease.setAttribute("d", open([at(-BL + 5, 0), at(BL - 5, 0)]));
    put(hub, prism(P, front, circ(3, 16), circ(2, 16), z - 0.5, z + 2.2));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(0, 0, ST), unit = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  function lift(t) {
    h.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(t / 2)}cm`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = Math.abs(sx - base[0]);
      lift(dx > BL * C.S * 1.6 ? null : clamp((base[1] - sy) / unit, 0, HMAX));
    },
    leave: () => lift(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  lift(null);
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "taketombo",
  means: "A bamboo copter: it spins and lifts toward the pointer, higher the higher the pointer sits above it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 130], [200, 58], [200, 100], null],
  mount,
});
