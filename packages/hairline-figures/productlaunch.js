/**
 * Product launch: an open product box on a round stage between two
 * spotlights that follow a rocket rising out of it. The pointer's height is the
 * rocket's: it climbs out of the box on its plume, fins last, and settles back
 * in. At rest its nose and window stand over the flaps, bright. The slider is
 * how high it may climb.
 *
 * The pattern: a continuous value (a spring on one height); the hit is the
 * pointer's screen height along the rocket's fixed vertical line.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 16, Z0 = 11, ZT = 35, LEN = 44, R = 9, REST = 6, FINS = [225, 345, 105].map((d) => d * Math.PI / 180);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-40, 40, 0], [40, -40, 0], [42, 42, 0], [0, 0, Z0 + 38 + LEN]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const drum = (x, y, q, z0, z1) => { const at = (e) => ({ ...e, u: e.u + x, v: e.v + y }); put(solid(g), prism(P, front, circ(q, 56).map(at), q > 2 ? circ(q - 1.4, 56).map(at) : null, z0, z1)); };
  const quad = (pts, cls = "", r = 1.5) => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r))) }, g);

  // the stage: a wide foot, a round top with bulbs along its near edge
  put(solid(g), prism(P, front, rrect(-40, -40, 40, 40, 12, 14), rrect(-38.8, -38.8, 38.8, 38.8, 10.8, 14), 0, 6));
  drum(0, 0, 35, 6, Z0);
  for (let i = -4; i <= 4; i++) { const a = Math.PI / 4 + i * 0.3, [x, y] = P(35 * Math.cos(a), 35 * Math.sin(a), 8.5); mk("circle", { class: "dot m", r: 1.5, cx: x, cy: y }, g); }

  // two spotlights on stands, their beams crossing on the rocket
  const lamps = [[-27, 27], [27, -27]].map(([x, y]) => {
    const beam = mk("path", { class: "nf dash" }, g);
    drum(x, y, 5, Z0 - 0.5, Z0 + 2); drum(x, y, 1.2, Z0 + 2, 46);
    return { x, y, beam, can: mk("path", { class: "sil" }, g), lens: mk("path", { class: "nf lo" }, g) };
  });
  function swing({ x, y, beam, can, lens }, z) {
    const aim = [0, 0, z], src = [x, y, 48];
    const d = aim.map((v, i) => v - src[i]), n = Math.hypot(...d), u = d.map((v) => v / n), side = [Math.SQRT1_2, Math.SQRT1_2, 0];
    const up = [u[1] * side[2] - u[2] * side[1], u[2] * side[0] - u[0] * side[2], u[0] * side[1] - u[1] * side[0]];
    const disc = (t, q) => Array.from({ length: 28 }, (_, i) => { const a = i * Math.PI / 14; return P(...src.map((v, j) => v + u[j] * t + q * (side[j] * Math.cos(a) + up[j] * Math.sin(a)))); });
    beam.setAttribute("d", [-5, 5].map((q) => open([0, 25].map((t) => P(...src.map((v, j) => v + u[j] * (8 + t) + up[j] * (q * (1 + t * 0.03))))))).join(""));
    can.setAttribute("d", poly(hull([...disc(-7, 3.4), ...disc(7, 6.2)])));
    lens.setAttribute("d", poly(disc(7, 4.9)));
  }

  // the box: its far flaps and dark inside, the rocket, then its near walls and flaps
  const w = BW, q = BW - 1.5;
  quad([[-w, -q, ZT], [-w, q, ZT], [-w - 8, q - 1, ZT + 6], [-w - 8, -q + 1, ZT + 6]]);
  quad([[-q, -w, ZT], [q, -w, ZT], [q - 1, -w - 8, ZT + 6], [-q + 1, -w - 8, ZT + 6]]);
  quad([[-w, -w, ZT], [w, -w, ZT], [w, w, ZT], [-w, w, ZT]], "sil", 1);
  mk("path", { class: "nf lo", d: open([P(-w, -w, ZT), P(-w, -w, ZT - 14)]) }, g);
  const plume = mk("path", { class: "" }, g), core = mk("path", { class: "nf lo" }, g);
  const ship = mk("g", {}, g), fin = fillet([[R - 1, 1], [R + 6, -6], [R + 6, 2], [R - 1, 15]], [0.3, 1.5, 2.5, 0.3], 5);
  const fins = [mk("path", { class: "sil" }, ship)], body = solid(ship), marks = mk("path", { class: "nf lo" }, ship), port = mk("path", { class: "sil" }, ship), glass = mk("path", { class: "nf lo" }, ship);
  fins.push(mk("path", { class: "sil" }, ship), mk("path", { class: "sil" }, ship));
  const near = [[w, -w], [w, w], [-w, w]].map(([x, y]) => [x, y]);
  const low = near.map(([x, y]) => P(x, y, Z0)), high = near.map(([x, y]) => P(x, y, ZT));
  mk("path", { class: "sil", d: poly(fillet([...high, ...low.reverse()], [0.5, 0.5, 0.5, 2, 2, 2])) }, g);
  mk("path", { class: "nf lo", d: poly(rrect(-10, Z0 + 4, 10, Z0 + 16, 2, 5).map((e) => P(e.u, w, e.v))) + poly(rrect(-10, Z0 + 4, 10, Z0 + 16, 2, 5).map((e) => P(w, e.u, e.v))) }, g);
  quad([[w, -q, ZT], [w, q, ZT], [w + 9, q - 1, ZT - 2], [w + 9, -q + 1, ZT - 2]]);
  quad([[-q, w, ZT], [q, w, ZT], [q - 1, w + 9, ZT - 2], [-q + 1, w + 9, ZT - 2]]);

  // the rocket's outline: a turned profile, swept as a hull of rings
  const prof = [[0, 6.5], [4, 8.2], [10, R], [22, R], [29, 8], [35, 5.8], [40, 3], [LEN, 0.4]];
  const ringPts = (z, r) => circ(r, 28).map((e) => P(e.u, e.v, z));
  const FA = Math.PI / 4, sp = spring(REST);
  let drawn = NaN, over = null;
  for (const e of [body.sil, port]) e.classList.add("hi");
  function draw() {
    const h = sp.x;
    if (Math.abs(h - drawn) < 1e-3) return;
    drawn = h;
    const z = Z0 + 2 + h;
    for (const l of lamps) swing(l, z + 24);
    body.sil.setAttribute("d", poly(hull(prof.flatMap(([u, r]) => ringPts(z + u, r)))));
    const arc = (u, r) => open(Array.from({ length: 17 }, (_, i) => { const a = FA - Math.PI / 2 + (i / 16) * Math.PI; return P(r * Math.cos(a), r * Math.sin(a), z + u); }));
    marks.setAttribute("d", arc(31, 7.3) + arc(9, 8.9));
    const eye = (r) => poly(circ(r, 28).map((e) => { const c = Math.SQRT1_2; return P(c * (R - e.u), c * (R + e.u), z + 23 + e.v); }));
    port.setAttribute("d", eye(4.2)); glass.setAttribute("d", eye(2.8));
    FINS.forEach((a, i) => fins[i].setAttribute("d", poly(fin.map(([r, u]) => P(r * Math.cos(a), r * Math.sin(a), z + u)))));
    // the plume widens down into the box
    const [cx, cy] = P(0, 0, z), [, by] = P(0, 0, Z0 + 3), L = Math.max(0, by - cy);
    const flame = (k, l) => poly([...Array.from({ length: 9 }, (_, i) => [cx - k * lerp(12, 20, (i / 8) ** 0.7), cy + l * (i / 8)]), ...Array.from({ length: 9 }, (_, i) => [cx + k * lerp(20, 12, (i / 8) ** 1.4), cy + l * (1 - i / 8)])]);
    plume.setAttribute("d", flame(1, L)); core.setAttribute("d", flame(0.45, L));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(0, 0, Z0 + 2 + 26)[1], perZ = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  function retarget() {
    sp.t = over === null ? REST : clamp((base - over) / perZ, 2, value);
    read.textContent = over === null ? "rest" : Math.round(sp.t * 3) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p[1]; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "productlaunch",
  means: "A product launch: a rocket climbs out of its open box on a lit stage, up to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [22, 36, 38],
  tour: [[200, 64], [200, 130], [200, 92], null],
  mount,
});
