/**
 * Clay extruder: a wall-mounted lever extruder. A tall plate on the wall
 * holds a vertical barrel by two bands, with a die holder at its foot and a
 * bracket at the top where a long lever pivots. The lever presses a rod
 * into the barrel, and a tube of clay comes out of the die below. The
 * pointer pulls the lever's handle down to it, on a spring; the tube grows
 * with the stroke. At rest the lever is up and a short tube shows, bright.
 * The slider is how far down the lever may go.
 *
 * The pattern: one part follows the pointer (slide); the hit is the
 * handle's fixed arc, never the lever on screen.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -16, PZ = 104, L = 70, LY0 = 2.5, LY1 = 5, TMAX = 22, REST = 14, DZ = 42;
const rodTop = (th) => PZ + 16 * Math.tan(rad(th));
const tubeLen = (th) => 4 + (rodTop(TMAX) - rodTop(th)) * 2.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pull = value;
  const C = Cam(45, 0.5, 2.8);
  const tip = (th, s = L) => [PX + s * Math.cos(rad(th)), LY1, PZ + s * Math.sin(rad(th))];
  fit(C, [[-14, -16, 30], [14, -16, 112], [-14, -16, 112], [0, 4, 0], tip(TMAX), tip(-34), [-22, 4, 104]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const slab = (prof, y0, y1) => ({ sil: poly(hull(prof.map(([x, z]) => P(x, y0, z)).concat(prof.map(([x, z]) => P(x, y1, z))))), crease: poly(prof.map(([x, z]) => P(x, y1, z))) });
  const disc = (x, y, z, r) => { const o = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; o.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); } return poly(o); };
  const col = (r, z0, z1, b = 1) => { put(solid(g), prism(P, front, rrect(-r, -r, r, r, r, 6), rrect(-r + b, -r + b, r - b, r - b, r - b, 6), z0, z1)); };

  // the wall plate, the pivot bracket and the bands' arms, all behind the barrel
  put(solid(g), slab(rrect(-14, 30, 14, 112, 5, 4).map((s) => [s.u, s.v]), -16, -14));
  let [r, i] = rings(-20, -14, -12, 2, 2, 1);
  put(solid(g), prism(P, front, r, i, 98, 108));
  for (const z of [52, 78]) { [r, i] = rings(-3, -14, 3, -7, 1.2, 0.6); put(solid(g), prism(P, front, r, i, z, z + 3)); }
  const tube = solid(g);
  tube.sil.classList.add("hi");
  col(10, DZ, DZ + 6, 1.2);
  col(8, DZ + 6, 86, 1.2);
  col(9, 52, 55, 0.8);
  col(9, 78, 81, 0.8);
  const rod = solid(g), lever = solid(g), grip = solid(g), pins = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw(th) {
    if (th === last) return;
    last = th;
    const len = tubeLen(th), c = Math.cos(rad(th)), s = Math.sin(rad(th));
    put(tube, prism(P, front, rrect(-3.5, -3.5, 3.5, 3.5, 3.5, 6), rrect(-2.7, -2.7, 2.7, 2.7, 2.7, 6), DZ - len, DZ));
    const rt = rodTop(th);
    put(rod, prism(P, front, rrect(-1.6, -1.6, 1.6, 1.6, 1.6, 4), rrect(-1, -1, 1, 1, 1, 4), 86, rt + 1.5));
    const at = (pts) => pts.map(([u, v]) => [PX + u * c - v * s, PZ + u * s + v * c]);
    put(lever, slab(at(fillet([[-7, -1.8], [L, -1.8], [L, 1.8], [-7, 1.8]], [1.6, 1.6, 1.6, 1.6], 4)), LY0, LY1));
    put(grip, slab(at(fillet([[L - 16, -3], [L + 1, -3], [L + 1, 3], [L - 16, 3]], [2.5, 2.9, 2.9, 2.5], 4)), LY0 - 1, LY1 + 1));
    pins.setAttribute("d", disc(PX, LY1, PZ, 1.3) + disc(0, LY1, rt, 1.1));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t, on) {
    sp.t = t;
    read.textContent = on ? Math.round(tubeLen(t) * 0.4) + "cm" : "rest";
    B.wake();
  }
  // the hit: the nearest point on the handle's fixed arc, from the rest geometry
  function move([sx, sy]) {
    let best = REST, bd = Infinity;
    for (let k = 0; k <= 60; k++) {
      const th = lerpTh(k / 60), [hx, hy] = P(...tip(th, L - 8)), d = Math.hypot(hx - sx, hy - sy);
      if (d < bd) { bd = d; best = th; }
    }
    if (bd > 46) return aim(REST, false);
    aim(clamp(best, -pull, TMAX), true);
  }
  const lerpTh = (t) => -40 + t * (TMAX + 40);
  aim(REST, false);
  bag.add(pointer(stage, { move, leave: () => aim(REST, false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pull = v; }, destroy: bag.dispose };
}

hairline({
  name: "clayextruder",
  means: "A wall-mounted clay extruder: pull the long lever down to the pointer and a tube of clay pushes out of the die below.",
  rules: [1, 3, 5, 8],
  range: [10, 28, 34],
  tour: [[256, 160], [234, 200], [254, 100], null],
  mount,
});
