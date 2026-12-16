/**
 * Hospital building: a tall centre block between two lower wings, a canopy
 * on posts over the entrance, a plain plus sign on the front, and a helipad
 * on the roof with a helicopter standing on it. The pad is a lift: it rises
 * with the pointer's height, the mast under it showing and the rotor turning
 * as it goes. At rest it stands a little way up, bright. The slider is how
 * high it can go.
 *
 * The pattern: one continuous value followed by a spring.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 60, TY = 26, TOP = 62, WING = 32, PAD = 18, REST = 0.2, MAX = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.76);
  fit(C, [[-4, -4, 0], [124, 76, 0], [124, -4, 0], [-4, 76, 0], [TX, TY, TOP + MAX + 16]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1.4) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const quad = (f, u0, z0, u1, z1) => poly(fillet([[u0, z0], [u1, z0], [u1, z1], [u0, z1]], [0.8, 0.8, 0.8, 0.8], 3).map(([u, z]) => f(u, z)));
  const onY = (y) => (u, z) => P(u, y, z), onX = (x) => (u, z) => P(x, u, z);
  const lines = (par, d) => mk("path", { class: "nf lo", d }, par);

  box(g, -4, -4, 124, 76, 0, 3, 4, 2);
  // the far wing, the tall block, the near wing
  const left = box(g, 3, 12, 40, 42, 3, WING), tower = box(g, 38, 4, 82, 48, 3, TOP), right = box(g, 82, 12, 117, 42, 3, WING);
  const rows = [9, 20];
  lines(left.g, rows.map((z) => quad(onY(42), 7, z, 20, z + 6) + quad(onY(42), 24, z, 37, z + 6)).join(""));
  lines(right.g, rows.map((z) => quad(onY(42), 86, z, 98, z + 6) + quad(onY(42), 102, z, 114, z + 6) + quad(onX(117), 15, z, 25, z + 6) + quad(onX(117), 29, z, 39, z + 6)).join(""));
  lines(tower.g, [29, 38].map((z) => quad(onY(48), 42, z, 54, z + 5.5) + quad(onY(48), 66, z, 78, z + 5.5)).join("") + [38, 49].map((z) => quad(onX(82), 9, z, 23, z + 6) + quad(onX(82), 28, z, 43, z + 6)).join("")
    + quad(onY(48), 49, 3, 71, 18) + seg(P(60, 48, 3), P(60, 48, 18)));
  // the plus sign, a relief on the front
  const a = 2.1, b = 6.4, plus = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
  mk("path", { d: poly(fillet(plus, plus.map(() => 0.5), 3).map(([u, z]) => P(60 + u, 48, 50 + z))) }, tower.g);
  // the canopy on its two posts
  for (const x of [45, 75]) box(g, x - 1.2, 57, x + 1.2, 59.4, 3, 19, 1.1, 0.5);
  box(g, 41, 48, 79, 61, 19, 22.5, 2, 1.2);

  // the lift: a mast out of the roof, then everything that rides on it
  lines(g, poly(ringAt(P, disc(TX, TY, 9), TOP)));
  const mast = mk("path", {}, g), ride = mk("g", {}, g), pad = solid(ride), Z = TOP + 3;
  put(pad, prism(P, front, disc(TX, TY, PAD), disc(TX, TY, PAD - 2), TOP, Z));
  lines(ride, poly(ringAt(P, disc(TX, TY, PAD - 6), Z)));
  const skid = (y) => open([P(TX - 6, y, Z + 0.6), P(TX + 8, y, Z + 0.6)]) + seg(P(TX - 2, y, Z + 0.6), P(TX - 1, TY, Z + 4)) + seg(P(TX + 4, y, Z + 0.6), P(TX + 3, TY, Z + 4));
  mk("path", { class: "nf", d: skid(TY - 4) + skid(TY + 4) }, ride);
  const blob = (x, z, r, w) => circ(r, 24).map((q) => P(x + q.u, TY + q.v * w, z));
  mk("path", { d: poly(hull(blob(TX - 20, Z + 8, 0.9, 1).concat(blob(TX - 3, Z + 8, 2.2, 1), blob(TX - 3, Z + 6, 2, 1)))) }, ride);
  mk("path", { d: poly(fillet([[-22, 7], [-19, 7], [-20.5, 13], [-23.5, 13]], [0.8, 0.8, 0.8, 0.8], 3).map(([u, z]) => P(TX + u, TY, Z + z))) }, ride);
  mk("path", { d: poly(hull(blob(TX + 1, Z + 2.4, 6, 0.6).concat(blob(TX + 1, Z + 5.5, 9, 0.6), blob(TX, Z + 9, 6, 0.6), blob(TX - 1, Z + 10.4, 3, 0.6)))) }, ride);
  lines(ride, open([P(TX + 2, TY + 5, Z + 5), P(TX + 9.4, TY + 1.5, Z + 5), P(TX + 9.4, TY - 1.5, Z + 5)]) + seg(P(TX + 2, TY + 5, Z + 5), P(TX + 1.5, TY + 3, Z + 9)) + seg(P(TX - 1, TY, Z + 10.4), P(TX - 1, TY, Z + 13)));
  const rotor = mk("path", {}, ride);

  const h = spring(REST * reach);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    mast.setAttribute("d", poly(hull(ringAt(P, disc(TX, TY, 5), TOP).concat(ringAt(P, disc(TX, TY, 5), TOP + v)))));
    ride.setAttribute("transform", "translate(0 " + (P(0, 0, v)[1] - P(0, 0, 0)[1]).toFixed(2) + ")");
    const blade = (t) => {
      const c = Math.cos(t), s = Math.sin(t), L = 15, W = 0.8;
      return poly(fillet([[L, W], [-L, W], [-L, -W], [L, -W]], [0.7, 0.7, 0.7, 0.7], 3).map(([p, q]) => P(TX - 1 + p * c - q * s, TY + p * s + q * c, Z + 13)));
    };
    rotor.setAttribute("d", blade(0.35 + v * 0.07) + blade(0.35 + v * 0.07 + Math.PI / 2));
  }
  draw(h.x);
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height in the frame, which never moves
  let at = -1;
  function aim(f) {
    at = f;
    h.t = (f < 0 ? REST : f) * reach;
    pad.sil.classList.toggle("hi", true);
    read.textContent = f < 0 ? "rest" : Math.round(f * reach) + " m";
    B.wake();
  }
  aim(-1);
  bag.add(pointer(stage, { move: ([, sy]) => aim(clamp((225 - sy) / 130, 0, 1)), leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "hospitalbuilding",
  means: "A hospital with two wings, an entrance canopy and a roof helipad: the pad and its helicopter rise with the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 30, 38],
  tour: [[200, 95], [150, 150], [230, 210], null],
  mount,
});
