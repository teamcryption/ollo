/**
 * Pellet drum (den-den daiko): a shallow two-headed drum on a stick, with a
 * bead hung on a cord from each side of its rim. The pointer is where the
 * drum should face: it twists round its stick on a spring, and the beads fly
 * out with the twist's speed, then fall back. At rest it is turned a little,
 * the beads hanging, the drum bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, circ, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 20, D = 13, ZC = 58, LS = 20, BR = 4, REST = 0.6;
const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const E = R + LS + BR;
  fit(C, [[0, 0, 0], [E, E, ZC], [-E, -E, ZC], [E, -E, ZC], [-E, E, ZC], [0, 0, ZC + R], [E, 0, ZC - 40], [0, E, ZC - 40]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const gB = mk("g", {}, g);
  const [sr, si] = rings(-2.6, -2.6, 2.6, 2.6, 2.6, 0.8);
  put(solid(g), prism(P, front, sr, si, 0, ZC));
  const drum = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g), pin = mk("path", { class: "nf lo" }, g);
  const gF = mk("g", {}, g);
  const beads = [1, -1].map((sd) => {
    const bg = mk("g", {}, gB);
    return { sd, bg, cord: mk("path", { class: "nf lo" }, bg), bead: mk("path", { class: "sil" }, bg), side: 0 };
  });
  const ring = circ(R, 32), fring = circ(R - 2.4, 32);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  function draw() {
    const fling = clamp(0.25 + Math.abs(a.v || 0) * 0.35, 0.25, 1.35);
    const key = a.x.toFixed(4) + fling.toFixed(3);
    if (key === last) return;
    last = key;
    const c = Math.cos(a.x), s = Math.sin(a.x), u = [-s, c];
    // a disc in the plane of u and z, at offset o along the axis
    const disc = (rg, o) => rg.map((q) => P(c * o + u[0] * q.u, s * o + u[1] * q.u, ZC + q.v));
    drum.setAttribute("d", poly(hull(disc(ring, -D / 2).concat(disc(ring, D / 2)))));
    const fo = c + s > 0 ? D / 2 : -D / 2;
    face.setAttribute("d", poly(disc(fring, fo)));
    pin.setAttribute("d", poly(disc(circ(2.2, 12), fo)));
    for (const b of beads) {
      const ax = u[0] * R * b.sd, ay = u[1] * R * b.sd, sw = LS * Math.sin(fling) * b.sd;
      const bx = ax + u[0] * sw, by = ay + u[1] * sw, bz = ZC - LS * Math.cos(fling);
      b.cord.setAttribute("d", open([P(ax, ay, ZC), P(bx, by, bz + BR)]));
      const ctr = P(bx, by, bz), rr = BR * C.S;
      b.bead.setAttribute("d", poly(circ(rr, 16).map((q) => [ctr[0] + q.u, ctr[1] + q.v])));
      const side = (bx + by > 0) ? 1 : -1;
      if (side !== b.side) { b.side = side; (side > 0 ? gF : gB).appendChild(b.bg); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(over) {
    const tgt = over ?? REST;
    a.t = a.t + wrap(tgt - a.t);
    read.textContent = over == null ? "rest" : `${(Math.round((over * 180) / Math.PI) + 360) % 360}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZC - 20), r = Math.hypot(x, y);
      aim(r > E + 40 || r < 4 ? null : Math.atan2(y, x));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pelletdrum",
  means: "A pellet drum on its stick: it twists to face the pointer, and the beads on its cords fly out with the twist.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[143, 214], [260, 180], [200, 120], null],
  mount,
});
