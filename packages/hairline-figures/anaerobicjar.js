/**
 * Anaerobic jar: a tall round jar with a flange collar, its lid held by a
 * clamp bar with a screw knob and a valve. The lid is hinged at the back:
 * the pointer coming toward the front lifts it off on a spring, clamp and all,
 * showing the jar's mouth. At rest it stands ajar a little, bright. The slider
 * is the widest opening.
 *
 * The pattern: a continuous reach on one axis (spotlights' spring, on an
 * angle); the hit is on the plane of the jar's rim, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, H = 50, RL = 29, REST = 10;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-RL, -RL, 0], [RL, RL, 0], [RL, -RL, 0], [-RL, RL, 0], [0, -RL - 4, H + 2 * RL + 4], [0, RL, 0], [0, 0, H + 14]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // foot, body, flange collar, neck: each painted over the one below it
  put(solid(g), prism(P, front, circ(R + 2, 56), circ(R + 1, 56), 0, 5));
  put(solid(g), prism(P, front, circ(R, 56), circ(R - 1, 56), 5, H - 9));
  put(solid(g), prism(P, front, circ(R + 3, 56), circ(R + 1.5, 56), H - 9, H - 4));
  put(solid(g), prism(P, front, circ(R, 56), circ(R - 2, 56), H - 4, H));
  mk("path", { d: poly(circ(R - 3, 56).map((q) => P(q.u, q.v, H))), class: "nf lo" }, g);

  // the lid's parts, each a stack of rings in lid space, turned about the hinge
  const parts = [
    { ring: circ(RL, 56), z0: 0, z1: 4, hi: true },
    { ring: rrect(-5, -RL + 3, 5, RL - 3, 3, 4), z0: 4, z1: 8 },
    { ring: disc(13, 8, 3, 20), z0: 8, z1: 12 },
    { ring: circ(5, 24), z0: 8, z1: 16 },
    { ring: rrect(-9, -2, 9, 2, 2, 4), z0: 16, z1: 19 },
  ];
  const lid = mk("g", {}, g);
  for (const p of parts) { p.sil = mk("path", { class: p.hi ? "sil hi" : "sil" }, lid); p.cr = mk("path", { class: "nf lo" }, lid); }

  const sp = spring(REST);
  let last = NaN, flipped = null;
  function draw() {
    const a = Math.round(sp.x * 10) / 10;
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const at = (ring, z) => ring.map((q) => { const dy = q.v + RL, dz = z; return P(q.u, -RL + dy * c - dz * s, H + dy * s + dz * c); });
    for (const p of parts) {
      p.sil.setAttribute("d", poly(hull(at(p.ring, p.z0).concat(at(p.ring, p.z1)))));
      p.cr.setAttribute("d", p.hi ? poly(at(circ(RL - 1.5, 56), a < 39 ? p.z1 : p.z0)) : "");
    }
    // past 39° the lid's top turns away: paint the clamp behind the plate
    const back = a >= 39;
    if (back !== flipped) {
      flipped = back;
      const order = back ? parts.slice().reverse() : parts;
      for (const p of order) { lid.appendChild(p.sil); lid.appendChild(p.cr); }
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0, MAX);
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      over = Math.hypot(x, y) > 80 ? null : clamp((y + 20) / 60, 0, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { MAX = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "anaerobicjar",
  means: "A clamped culture jar: its lid, hinged at the back, lifts off as the pointer comes toward the front.",
  rules: [1, 3, 5, 6],
  range: [30, 70, 85],
  tour: [[205, 150], [129, 207], [168, 182], null],
  mount,
});
