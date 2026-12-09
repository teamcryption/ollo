/**
 * Bow sight: a mount block on the riser, an extension bar, and a tall
 * graduated track with a carriage holding a round housing; inside the
 * housing a single pin points up to its tip. The pointer's height along the
 * track is where the sight should sit: the housing slides up or down the
 * scale on a spring and lights, and the read-out gives the distance it is
 * set for (higher pin, closer mark). At rest the housing sits two thirds up
 * and the pin's tip is the bright mark. The slider is the spring's stiffness.
 *
 * The pattern: a continuous slide along one fixed axis (spotlights' spring);
 * the hit is a fixed band around the track, read off the rest geometry.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TH = 66, ZMIN = 12, ZMAX = 54, REST = 40, HR = 10, HY = 16, HX0 = -0.5, HX1 = 6.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.45);
  fit(C, [[-42, -7, 26], [-42, 7, 48], [7, -5, 0], [7, HY + HR, ZMIN - HR], [7, -5, TH], [HX0, HY + HR, ZMAX + HR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // back to front: mount block, extension bar, the track with its scale
  put(solid(g), prism(P, front, ...rings(-42, -7, -33, 7, 3, 1), 26, 48));
  put(solid(g), prism(P, front, ...rings(-33, -2.5, 1, 2.5, 1.5, 0.6), 36, 41));
  const track = solid(g);
  put(track, prism(P, front, ...rings(0, -5, 7, 5, 2, 0.8), 0, TH));
  let ticks = "";
  for (let z = ZMIN; z <= ZMAX; z += 3.5) ticks += seg(P(7, -4, z), P(7, (z - ZMIN) % 7 < 1 ? 1.5 : -1, z));
  mk("path", { class: "nf lo", d: ticks }, track.g);

  // the carriage and the housing: redrawn when the spring moves
  const carriage = solid(g);
  const hg = mk("g", {}, g);
  const hsil = mk("path", { class: "sil" }, hg), hin = mk("path", { class: "nf lo" }, hg), pin = mk("path", { class: "nf" }, hg);
  const tip = mk("circle", { class: "dot", r: 2.4 }, hg);

  const disc = (x, cz, R) => Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return P(x, HY + R * Math.cos(a), cz + R * Math.sin(a));
  });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw(z) {
    if (z === last) return;
    last = z;
    put(carriage, prism(P, front, ...rings(-1.5, -6.5, 8.5, 7, 2, 0.8), z - 6, z + 6));
    hsil.setAttribute("d", poly(hull(disc(HX0, z, HR).concat(disc(HX1, z, HR)))));
    hin.setAttribute("d", poly(disc(HX1, z, HR - 2.5)) + poly(disc(HX0, z, HR - 2.5)));
    pin.setAttribute("d", seg(P(3, HY, z - HR + 2.5), P(3, HY, z - 1)));
    const [tx, ty] = P(3, HY, z);
    tip.setAttribute("cx", tx); tip.setAttribute("cy", ty);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed band round the track; height read along the housing's axis
  const o = P(3, HY, 0), u = o[1] - P(3, HY, 1)[1];
  function hit([sx, sy]) {
    const z = (o[1] - sy) / u;
    if (Math.abs(sx - o[0]) > 70 || z < -8 || z > TH + 10) return null;
    return clamp(z, ZMIN, ZMAX);
  }
  function set(z) {
    over = z !== null;
    sp.t = over ? z : REST;
    hsil.classList.toggle("hi", over);
    tip.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(70 - ((z - ZMIN) / (ZMAX - ZMIN)) * 55) + " m" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bowsight",
  means: "A bow sight: the pin housing slides up or down the graduated track to the pointer's height, set for a distance.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 127], [205, 230], [215, 90], null],
  mount,
});
