/**
 * Ro-ro ship stern ramp: the stern of a ro-ro ship with its deckhouse and a
 * hoisting gantry, moored stern-to a quay, and the ramp hinged at the stern
 * on two wires. The pointer is the traffic waiting on the quay: the nearer
 * it comes to the landing, the lower the ramp comes down, until it lies on
 * the quay. At rest the ramp hangs part raised, bright. The slider is how
 * quickly it follows.
 *
 * The pattern: one continuous value on a spring (spotlights); the hit is on
 * the quay's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, fillet, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 15, QZ = 12, L = 46, WY = 18, UP = 72, DOWN = -Math.asin((HZ - QZ) / L) * 180 / Math.PI, REST = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.45);
  fit(C, [[-96, -40, 0], [96, 60, 0], [96, -60, 0], [-96, 40, 0], [-80, -30, 70], [0, 30, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the ship: hull, deckhouse, gantry posts and beam
  put(solid(g), prism(P, front, ...rings(-96, -34, 0, 34, 12, 2), 0, 44));
  mk("path", { class: "nf lo", d: seg(P(0, -26, 8), P(0, 26, 8)) + seg(P(-84, 34, 8), P(-12, 34, 8)) }, g);
  put(solid(g), prism(P, front, ...rings(-86, -24, -54, 24, 5, 1.5), 44, 66));
  for (const y of [-WY - 4, WY + 4]) put(solid(g), prism(P, front, ...rings(-6, y - 2, -2, y + 2, 1.2, 0.6), 44, 64));
  put(solid(g), prism(P, front, ...rings(-6, -WY - 6, -2, WY + 6, 1.2, 0.6), 64, 67));
  // the quay, in front of the stern across a strip of water
  put(solid(g), prism(P, front, ...rings(10, -60, 96, 60, 5, 2), 0, QZ));
  mk("path", { class: "nf lo", d: [30, 60].map((x) => seg(P(x, -54, QZ), P(x, 54, QZ))).join("") }, g);
  const ramp = mk("path", { class: "sil hi" }, g), ribs = mk("path", { class: "nf lo" }, g), wires = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const f = rad(a), c = Math.cos(f), s = Math.sin(f), nx = -s * 2, nz = c * 2;
    const at = (t, y, o = 0) => P(2 + L * t * c - nx * o, y, HZ + L * t * s - nz * o);
    const pts = [at(0, -WY), at(1, -WY), at(1, WY), at(0, WY), at(0, -WY, 1), at(1, -WY, 1), at(1, WY, 1), at(0, WY, 1)];
    const h = hull(pts);
    ramp.setAttribute("d", poly(fillet(h, h.map(() => 1.2), 3)));
    ribs.setAttribute("d", [0.3, 0.55, 0.8].map((t) => seg(at(t, -WY + 2), at(t, WY - 2))).join("") + seg(at(0.96, -WY + 1), at(0.96, WY - 1)));
    wires.setAttribute("d", seg(P(-4, -WY - 4, 62), at(1, -WY)) + seg(P(-4, WY + 4, 62), at(1, WY)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let w = null;
    if (p) { const [x, y] = unproj(C, p[0], p[1], QZ); if (x > -10 && x < 110 && Math.abs(y) < 70) w = [x, y]; }
    if (!w) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const near = clamp(1 - (Math.hypot(w[0] - (L + 2), w[1]) - 12) / 70, 0, 1);
    sp.t = lerp(UP, DOWN, near);
    read.textContent = Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rorramp",
  means: "A ro-ro ship moored stern-to a quay: its stern ramp lowers on its wires onto the quay as the pointer nears the landing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[241, 209], [333, 204], [210, 240], null],
  mount,
});
