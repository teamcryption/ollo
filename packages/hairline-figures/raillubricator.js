/**
 * Rail lubricator: a grease tank standing beside a rail on its sleepers, a
 * plunger on the tank's lid and a feed pipe to an applicator bar along the
 * rail head. The nearer the pointer comes to the tank, the deeper the plunger
 * pushes and the longer the bead of grease spreads along the rail. At rest a
 * short bead sits on the rail, bright. The slider is the plunger's reach.
 *
 * The pattern: a continuous value on a spring, falling off with distance; the
 * hit is on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 72, TY = -26, TR = 10, TH = 28, REST = 0.2, SL = [-58, -30, 30, 58];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-L, -38, 0], [L, 18, 0], [L, -38, 0], [-L, 18, 0], [0, TY, TH + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sh = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  // the tank, the plunger above it, then the pipe, sleepers, rail and bar
  put(solid(g), prism(P, front, sh(circ(TR, 40), 0, TY), sh(circ(TR - 1.6, 40), 0, TY), 0, TH));
  const rod = solid(g), cap = solid(g);
  box(solid(g), -1.4, TY + TR - 1, 1.4, -4, 1, 0.5, 10, 12.8);
  for (const sx of SL) box(solid(g), sx - 5, -15, sx + 5, 15, 2, 1, 0, 5);
  box(solid(g), -L, -5, L, 5, 1.5, 0.8, 5, 7);
  box(solid(g), -16, -5.5, 16, -2.6, 1.2, 0.5, 9, 13);
  box(solid(g), -L, -2.4, L, 2.4, 1.2, 0.7, 7, 14);
  const bead = solid(g);
  bead.sil.classList.add("hi");
  const f = spring(REST);
  let last = NaN, over = false;

  function draw(v) {
    if (v === last) return;
    last = v;
    const pz = lerp(TH + 16, TH + 2, v), len = lerp(3, 26, v);
    put(rod, prism(P, front, sh(circ(1.6, 16), 0, TY), sh(circ(1, 16), 0, TY), TH, pz));
    put(cap, prism(P, front, sh(circ(6, 28), 0, TY), sh(circ(4.8, 28), 0, TY), pz, pz + 3));
    box(bead, -len, -2, len, 2, 2, 0.6, 14, 15.6);
    read.textContent = over ? Math.round(v * 50) + " ml" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(f.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    over = Math.abs(x) < L + 6 && y > TY - TR - 10 && y < 26;
    f.t = over ? clamp(1 - Math.hypot(x, y - TY) / (70 * reach), 0, 1) : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => { over = false; f.t = REST; last = NaN; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "raillubricator",
  means: "A rail lubricator: nearer the tank, the plunger pushes down and the bead of grease spreads along the rail.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[80, 152], [200, 171], [320, 205], null],
  mount,
});
