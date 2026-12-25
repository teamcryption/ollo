/**
 * Passive house: a gabled house cut open along its length, so the section
 * shows walls and roof packed with insulation, and inside a heat-recovery
 * unit whose ducts run up into the loft and out to a vent in each room, air
 * marked by dots along them. The pointer across the house thickens the
 * insulation, walls and roof growing inward, and the air starts to move. At
 * rest the walls are of middling thickness, the near wall bright.
 *
 * The roof and near wall stop halfway, so the room shows.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen x across the resting house.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 64, D = 40, ZE = 32, ZR = 50, F = 3, T0 = 6, TMIN = 3.5, TMAX = 11, YC = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-8, -6, -3], [L + 8, D + 8, -3], [L + 8, -6, -3], [-8, D + 8, -3], [L / 2, 0, ZR + 3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const box = (par, ...a) => boxIn(solid(par), ...a);

  box(g, -8, -6, L + 8, D + 8, -3, 0, 6, 1.6);
  box(g, 0, 0, L, D, 0, F, 0.8, 0.8);
  mk("path", { class: "", d: poly([[0, 1, F], [L, 1, F], [L, 1, ZE], [L / 2, 1, ZR - 2], [0, 1, ZE]].map((p) => P(...p))) }, g);
  const left = solid(g), lz = mk("path", { class: "nf lo" }, g);

  // the heat-recovery unit and its ducts, air marked by dots
  box(g, 25, 3, 39, 12, F, 16, 1.4, 0.8);
  mk("path", { class: "nf lo", d: open([P(28, 12, 6), P(36, 12, 6)]) + open([P(28, 12, 9), P(36, 12, 9)]) }, g);
  box(g, 30, 5.5, 34, 9.5, 16, 27, 0.8, 0.5);
  box(g, 12, 5.5, L - 12, 9.5, 25.5, 29, 0.8, 0.5);
  for (const x of [12, L - 16]) box(g, x, 5, x + 4, 10, 22, 25.5, 0.6, 0.5);
  const dots = [16, 21, 26, 38, 43, 48].map((x) => { const d = mk("circle", { class: "dot off", r: 1.5 }, g); place(d, P(x, 9.5, 27.2)); return d; });
  const right = solid(g), rz = mk("path", { class: "nf lo" }, g);
  const roofs = [0, 1].map(() => ({ s: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));

  const zig = (x0, x1, y) => { const pts = []; let i = 0; for (let z = F + 1; z < ZE - 1; z += 2.4) pts.push(P(i++ % 2 ? x1 : x0, y, z)); return open(pts); };
  const sp = spring(T0);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    boxIn(left, 0, 0, t, D, F, ZE, 0.6, 0.5);
    boxIn(right, L - t, 0, L, YC, F, ZE, 0.6, 0.5);
    lz.setAttribute("d", zig(0.9, t - 0.9, D));
    rz.setAttribute("d", zig(L - t + 0.9, L - 0.9, YC));
    const prof = [
      [[-4, ZE - 1], [L / 2, ZR + 2], [L / 2, ZR + 2 - t * 1.2], [t, ZE - 1 - t * 0.6]],
      [[L / 2, ZR + 2], [L + 4, ZE - 1], [L - t, ZE - 1 - t * 0.6], [L / 2, ZR + 2 - t * 1.2]],
    ];
    prof.forEach((pr, k) => {
      const near = pr.map(([x, z]) => P(x, YC, z)), far = pr.map(([x, z]) => P(x, -1.5, z));
      const all = near.concat(far), hull = HL.hull(all);
      roofs[k].s.setAttribute("d", poly(hull));
      roofs[k].cr.setAttribute("d", poly(near) + open([P(pr[k][0], -1.5, pr[k][1]), P(pr[k][0], YC, pr[k][1])].map((p) => p)));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const a = P(0, D, 0)[0], b = P(L, 0, 0)[0];
  function aim(p) {
    const on = p && p[0] > a - 10 && p[0] < b + 10 && p[1] > 40 && p[1] < 290;
    const u = on ? clamp((p[0] - a) / (b - a), 0, 1) : 0;
    sp.t = on ? clamp(TMIN + (TMAX - TMIN) * u * reach, TMIN, TMAX) : T0;
    right.sil.classList.toggle("hi", true);
    dots.forEach((d) => d.setAttribute("class", on ? "dot m" : "dot off"));
    read.textContent = on ? Math.round(lerp(160, 44, (sp.t - TMIN) / (TMAX - TMIN)) / 3) + " kWh" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "passivehouse",
  means: "A passive house cut open: moving across it thickens the insulated walls and roof, and the air in the heat-recovery ducts flows.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1, 1.2],
  tour: [[140, 170], [266, 146], [290, 187], null],
  mount,
});
