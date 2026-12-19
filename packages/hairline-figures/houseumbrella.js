/**
 * Roof umbrella: a small house whose roof is an umbrella: eight curved panels
 * on ribs, a scalloped rim and a ferrule on top. The rim reaches for the
 * pointer: near the house the canopy folds down to a steep hood, farther out
 * it opens wide and flat over the garden. At rest it is a third open. The
 * slider is how wide it can open.
 *
 * The pattern: a continuous reach (terrain's spring, on one number); the hit is
 * on the plane of the rim, which never moves.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 8, RIM = 43, R0 = 29, R1 = 58, D0 = 44, D1 = 18, HB = 17, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2);
  fit(C, [[-41, 41, RIM], [41, -41, RIM], [26, 26, -4], [0, 0, RIM + D0 + 12]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-33, -33, 33, 33, 9, 1.8), -4, 0));
  put(solid(g), prism(P, front, ...rings(-HB, -HB, HB, HB, 1.5, 1), 0, RIM + 3));
  const pane = (pts, cls) => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), [1.5, 1.5, 1.5, 1.5])) }, g);
  const fx = (y0, y1, z0, z1) => pane([[HB, y0, z0], [HB, y1, z0], [HB, y1, z1], [HB, y0, z1]], "");
  const fy = (x0, x1, z0, z1) => pane([[x0, HB, z0], [x1, HB, z0], [x1, HB, z1], [x0, HB, z1]], "");
  // the door with its step in one wall, a cross-barred window in the other
  put(solid(g), prism(P, front, ...rings(HB, -8, HB + 6, 8, 1, 0.8), 0, 1.6));
  fx(5.5, -5.5, 1.6, 23);
  place(mk("circle", { class: "dot m", r: 1.3 }, g), P(HB, -3.4, 12));
  fy(-8, 8, 9, 23);
  mk("path", { class: "nf lo", d: open([P(0, HB, 9), P(0, HB, 23)]) + open([P(-8, HB, 16), P(8, HB, 16)]) }, g);

  // the canopy: panels from the far one to the near one, each a fill, its ribs and its rim
  const can = mk("g", {}, g), panels = [];
  for (let i = 0; i < N; i++) panels.push({ i, a0: (i / N) * Math.PI * 2 + Math.PI / 8, a1: ((i + 1) / N) * Math.PI * 2 + Math.PI / 8 });
  const depth = (q) => Math.cos((q.a0 + q.a1) / 2 - Math.PI / 4);
  panels.sort((p, q) => depth(p) - depth(q));
  for (const q of panels) { q.face = mk("path", { class: "" }, can); q.rim = mk("path", { class: "nf sil hi" }, can); }
  const tip = solid(can), sp = spring(REST);
  let drawn = NaN, over = false;

  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const R = lerp(R0, R1, t), D = lerp(D0, D1, t), top = RIM + D, bend = lerp(1.2, 1.8, t);
    const rib = (a) => Array.from({ length: 13 }, (_, j) => { const s = j / 12; return P(R * s * Math.cos(a), R * s * Math.sin(a), top - D * s ** bend); });
    for (const q of panels) {
      const rim = Array.from({ length: 13 }, (_, j) => {
        const s = j / 12, b = Math.sin(s * Math.PI), a = lerp(q.a0, q.a1, s), r = R * (1 - 0.07 * b);
        return P(r * Math.cos(a), r * Math.sin(a), RIM + 4 * b);
      });
      q.face.setAttribute("d", poly([...rib(q.a0), ...rim.slice(1), ...rib(q.a1).reverse().slice(1)]));
      q.rim.setAttribute("d", open(rim));
    }
    put(tip, prism(P, front, circ(1.9, 20), circ(1.1, 20), top - 0.5, top + 8));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let last = 0;
  function retarget() {
    sp.t = over ? clamp((last - 14) / 40, 0, 1) * clamp(value, 0, 1.12) : REST;
    read.textContent = over ? Math.round(lerp(34, 73, clamp(sp.t, 0, 1.12))) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { last = Math.hypot(...unproj(C, p[0], p[1], RIM)); over = true; retarget(); },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "houseumbrella",
  means: "A house with an umbrella for a roof: the rim reaches out to the pointer, opening from a steep hood to a wide canopy.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.12],
  tour: [[90, 150], [200, 150], [310, 170], null],
  mount,
});
