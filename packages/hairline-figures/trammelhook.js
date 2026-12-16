/**
 * Trammel hook: a toothed iron bar hung from the chimney crane, a sliding
 * arm whose pawl rides the teeth, and a cauldron on the arm's hook over the
 * hearth stone. The pointer lowers the pot toward it, the lower the pointer
 * the lower the pot; leaving ratchets it back up. At rest the pot hangs a
 * notch down, bright. The slider is the longest drop.
 *
 * The pattern: one part sliding on a fixed track, its value read out.
 */
const { Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const ZT = 150, RB = 80, HZ = 90, REST = 6;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxD = value;
  const C = Cam(45, 0.5, 1.45);
  fit(C, [[-40, -40, 0], [40, 40, 0], [40, -40, 0], [-40, 40, 0], [0, -60, ZT + 12], [0, 60, ZT + 12]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const hullP = (pts) => poly(hull(pts.map((p) => P(...p))));
  const box = (x0, y0, z0, x1, y1, z1, r = 1) => { const pts = []; for (const z of [z0, z1]) for (const q of rrect(x0, y0, x1, y1, r, 3)) pts.push([q.u, q.v, z]); return pts; };

  // the hearth stone
  const [hr, hi] = rings(-40, -40, 40, 40, 6, 2);
  put(solid(g), prism(P, front, hr, hi, 0, 6));
  // the crane bar
  const [br, bi] = rings(-6, -60, 6, 60, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, ZT, ZT + 10));
  // the toothed bar, its teeth along the face we see
  mk("path", { class: "sil", d: hullP(box(-1, -5, RB, 1, 5, ZT, 0.8)) }, g);
  const teeth = [];
  for (let z = RB + 4; z < ZT - 2; z += 6) teeth.push(P(1, 5, z), P(1, 2.5, z + 3));
  mk("path", { class: "nf lo", d: open(teeth) }, g);

  const arm = mk("path", { class: "sil" }, g), pawl = mk("path", { class: "sil" }, g);
  const pot = mk("path", { class: "sil hi" }, g), rim = mk("path", { class: "nf lo" }, g), bail = mk("path", { class: "nf lo" }, g), hook = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw(d) {
    if (d === last) return;
    last = d;
    const zh = HZ - d, zb = zh - 40;
    arm.setAttribute("d", hullP(box(1.4, -4, zh, 3.4, 4, zh + 60, 0.8)));
    pawl.setAttribute("d", hullP(box(1, -3, zh + 55, 6, 3, zh + 60, 0.8)));
    const prof = [[0, 13], [4, 19], [14, 22], [24, 19.5], [28, 20.5]], pts = [];
    for (const [z, r] of prof) for (const q of disc(2, 0, r)) pts.push([q.u, q.v, zb + z]);
    for (const [lx, ly] of [[-6, -9], [12, -3], [-3, 10]]) pts.push([2 + lx, ly, zb - 4]);
    pot.setAttribute("d", hullP(pts));
    rim.setAttribute("d", poly(disc(2, 0, 18.5).map((q) => P(q.u, q.v, zb + 28))));
    const arc = [];
    for (let i = 0; i <= 16; i++) { const t = Math.PI * (i / 16); arc.push(P(2, -20.5 * Math.cos(t), zb + 28 + 22 * Math.sin(t))); }
    bail.setAttribute("d", open(arc));
    hook.setAttribute("d", open([P(2.4, 0, zh + 2), P(2.4, 0, zh - 6), P(2.4, 3, zh - 9), P(2.4, 6, zh - 6)]) + seg(P(1.4, 0, zh), P(3.4, 0, zh)));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, ZT)[1], yBot = P(0, 0, 6)[1];
  let lastP = null;
  function aim(p) {
    lastP = p;
    const d = p ? Math.round(maxD * clamp((p[1] - yTop) / (yBot - yTop), 0.15, 1)) : REST;
    sp.t = d;
    read.textContent = p ? d + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxD = v; aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "trammelhook",
  means: "A hearth trammel hook: the pointer lowers the cauldron on its ratchet arm toward it; leaving ratchets the pot back up.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 40],
  tour: [[202, 150], [202, 184], [202, 240], null],
  mount,
});
