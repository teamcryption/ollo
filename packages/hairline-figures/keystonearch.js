/**
 * Keystone arch: nine wedge stones on two piers, the tall keystone in the
 * middle. The nearer the pointer comes to the crown, the higher the keystone
 * rises out of its seat and the wider the stones beside it spread, less and
 * less down to the piers. At rest the keystone stands just proud of the arch,
 * bright. The slider is how high it lifts.
 *
 * The pattern: a continuous pull (terrain's spring); the hit is the distance to
 * the keystone's rest place on the screen, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, MID = 4, RI = 27, RO = 45, D = 15, ZS = 40, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-60, D + 10, 0], [60, -10, 0], [60, D + 10, 0], [0, 0, ZS + RO + 6 + 34], [-50, 0, ZS]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 1.1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-60, -10, 60, D + 10, 0, 4, 4, 1.6);

  // each pier: a plinth, two courses of stone, an impost
  for (const s of [-1, 1]) {
    const a = s < 0 ? -RO : RI, b = s < 0 ? -RI : RO;
    box(a - 3, -3, b + 3, D + 3, 4, 10);
    box(a, 0, b, D, 10, 22.5);
    box(a, 0, b, D, 22.5, 35);
    box(a - 3, -3, b + 3, D + 3, 35, ZS);
  }

  // the wedges, from the left springing over the crown to the right one
  const stones = [];
  for (let k = 0; k < N; k++) {
    const a0 = Math.PI * (1 - k / N), a1 = Math.PI * (1 - (k + 1) / N), am = (a0 + a1) / 2, key = k === MID;
    const ri = key ? RI - 3 : RI, ro = key ? RO + 7 : RO, at = (a, r) => [r * Math.cos(a), ZS + r * Math.sin(a)];
    const am2 = [at(a0, ro), at(am, ro), at(a1, ro), at(a1, ri), at(am, ri), at(a0, ri)];
    const c = at(am, (ri + ro) / 2);
    const inset = am2.map(([x, z]) => { const dx = c[0] - x, dz = c[1] - z, n = Math.hypot(dx, dz); return [x + (dx / n) * 1.9, z + (dz / n) * 1.9]; });
    stones.push({ k, d: Math.abs(k - MID), am, ring: fillet(am2, [1.2, 2, 1.2, 1, 1, 1], 3), inset: fillet(inset, [1, 2, 1, 0.8, 1, 0.8], 3) });
  }
  // the guides the keystone rides on, behind every stone
  const guide = mk("path", { class: "dash nf" }, g);
  // order: the right haunch is hidden by the stone above it, the rest by the stone to its right
  const order = [8, 7, 0, 1, 2, 3, 4, 5, 6];
  for (const k of order) stones[k].el = solid(g);

  const sp = spring(REST);
  let last = NaN;
  const FALL = [0, 1, 0.6, 0.28, 0.08];
  function draw(v) {
    if (Math.abs(v - last) < 1e-4) return;
    last = v;
    const up = v * lift;
    for (const s of stones) {
      // each stone slides out along its own radius, so no wedge ever runs into the next
      const out = s.d ? up * 0.62 * FALL[s.d] : up;
      const dx = Math.cos(s.am) * out, dz = Math.sin(s.am) * out;
      const at = (y) => ([x, z]) => P(x + dx, y, z + dz);
      s.el.sil.setAttribute("d", poly(hull(s.ring.map(at(0)).concat(s.ring.map(at(D))))));
      s.el.cr.setAttribute("d", poly(s.inset.map(at(D))));
    }
    const zb = ZS + RI - 2;
    guide.setAttribute("d", [-4.5, 4.5].map((x) => seg(P(x, D, zb), P(x, D, zb + up))).join(""));
  }
  stones[MID].el.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: distance on the screen from the keystone's seat
  const seat = P(0, D / 2, ZS + (RI + RO) / 2);
  let over = null;
  function retarget() {
    const d = over ? Math.hypot(over[0] - seat[0], over[1] - seat[1]) : 0;
    const on = over && d < 165;
    sp.t = on ? clamp(1.15 - d / 165, 0.25, 1) : REST;
    read.textContent = on ? Math.round(sp.t * lift * 2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { lift = v; last = NaN; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "keystonearch",
  means: "A stone arch on two piers: the keystone lifts as the pointer nears the crown, and the wedges beside it spread.",
  rules: [1, 3, 5, 8],
  range: [16, 27, 32],
  tour: [[200, 110], [150, 160], [250, 190], null],
  mount,
});
