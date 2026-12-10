/**
 * Landing tee: an airfield's wind tee, a flat T on a pivot post over a round
 * pad. The pointer is where the wind comes from: the tee swings on a spring
 * to point its crossbar into it, and the read-out gives the bearing. At rest
 * it points north-west and a dot on the pad marks that heading.
 * The slider is how quickly the tee follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights), hit on the pad's plane.
 */
const {
  Cam, circ, fit, facing, proj, prism, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, place, register, solid,
} = HL;

const RP = 54, H = 34, REST = -2.2;
const rot = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// the tee in its own frame, heading +u: body, crossbar at the nose, a short tail bar
const BARS = [
  [rrect(-34, -4, 28, 4, 3), rrect(-33, -3, 27, 3, 2), H, H + 3],
  [rrect(-35, -9, -29, 9, 2.5), rrect(-34, -8, -30, 8, 1.5), H + 3, H + 5],
  [rrect(22, -26, 30, 26, 3), rrect(23, -25, 29, 25, 2), H + 3, H + 5.5],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const ext = circ(RP, 8).map((q) => [q.u, q.v, 0]).concat(circ(36, 8).map((q) => [q.u, q.v, H + 6]));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RP, 72), circ(RP - 2.2, 72), 0, 4));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    place(mk("circle", { r: 1.6, class: "dot off" }, g), P(Math.cos(a) * (RP - 8), Math.sin(a) * (RP - 8), 4));
  }
  const mark = mk("circle", { r: 2.4, class: "dot" }, g);
  place(mark, P(Math.cos(REST) * (RP - 8), Math.sin(REST) * (RP - 8), 4));
  put(solid(g), prism(P, front, circ(3.4, 24), null, 4, H));
  const bars = BARS.map(() => solid(g));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const a = Math.round(sp.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    BARS.forEach(([ring, inner, z0, z1], i) => put(bars[i], prism(P, front, rot(ring, a), rot(inner, a), z0, z1)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(target) {
    over = target !== null;
    const t = over ? target : REST;
    sp.t = sp.t + ((((t - sp.t + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    bars.forEach((b) => b.sil.classList.toggle("hi", over));
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round((((t * 180) / Math.PI) % 360 + 450) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      aim(r > RP + 50 || r < 4 ? null : Math.atan2(y, x));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "landingtee",
  means: "An airfield wind tee on a pivot post: it swings to point its crossbar into the wind, where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 227], [124, 153], [276, 153], null],
  mount,
});
