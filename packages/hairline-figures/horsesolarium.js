/**
 * Horse solarium: a gantry on two splayed feet, a beam across the top and
 * four reflector lamp bars hanging under it on rods. The pointer is where the
 * horse stands: every lamp tilts on its hangers to aim at it, and the lamp
 * nearest it lights. At rest the lamps fan toward a spot left of centre, one
 * lit. The slider is how quickly the lamps follow (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights), the hit on the ground plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-39, -13, 13, 39], LEG = 62, BZ = 88, PZ = 74, HY = 20, MAXA = 0.7, REST = -24;
const SEC = fillet([[-4.5, 0], [4.5, 0], [9, -8], [-9, -8]], [2, 2, 2.5, 2.5], 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-LEG - 7, -26, 0], [LEG + 7, 26, 0], [LEG + 7, -26, 0], [-LEG - 7, 26, 0], [-LEG, 0, BZ + 6], [LEG, 0, BZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the feet, the legs, then the beam over them
  for (const x of [-LEG, LEG]) { const [r, i] = rings(x - 6, -26, x + 6, 26, 5, 1.2); put(solid(g), prism(P, front, r, i, 0, 4)); }
  for (const x of [-LEG, LEG]) { const [r, i] = rings(x - 3.5, -3.5, x + 3.5, 3.5, 2, 0.8); put(solid(g), prism(P, front, r, i, 4, BZ)); }
  const [br, bi] = rings(-LEG - 6, -5, LEG + 6, 5, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, BZ, BZ + 6));

  const lamps = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    mk("path", { class: "nf lo", d: seg(P(x, -HY + 6, BZ), P(x, -HY + 6, PZ)) + seg(P(x, HY - 6, BZ), P(x, HY - 6, PZ)) }, grp);
    return { k, x, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), a: spring(aim(x, REST), { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN };
  });
  function aim(x, px) { return clamp(Math.atan2(px - x, PZ), -MAXA, MAXA); }

  function draw(l) {
    const a = l.a.x;
    if (Math.abs(a - l.last) < 1e-4) return;
    l.last = a;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (y) => SEC.map(([u, w]) => P(l.x + u * c - w * s, y, PZ + u * s + w * c));
    const far = at(-HY), near = at(HY);
    l.sil.setAttribute("d", poly(hull(far.concat(near))));
    l.cr.setAttribute("d", poly(near));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const l of lamps) { if (stepS(l.a, dt)) moving = true; draw(l); }
    return moving;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const px = over ? over[0] : REST;
    let near = 1, bd = Infinity;
    lamps.forEach((l, k) => { l.a.t = aim(l.x, px); const d = Math.abs(l.x - px); if (d < bd) { bd = d; near = k; } });
    lamps.forEach((l, k) => l.sil.classList.toggle("hi", k === near));
    read.textContent = over ? `${Math.round(30 + 12 * Math.exp(-((bd / 26) ** 2)))}°C` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < LEG + 20 && Math.abs(y) < 60 ? [clamp(x, -LEG, LEG), y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const l of lamps) { l.a.k = 100 * v; l.a.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "horsesolarium",
  means: "A horse solarium gantry: its lamp bars tilt on their hangers to aim at the pointer, and the nearest one lights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 200], [204, 241], [265, 255], null],
  mount,
});
