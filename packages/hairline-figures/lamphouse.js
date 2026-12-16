/**
 * Xenon lamphouse: the boxed lamp of a cinema projector on its plinth, an
 * exhaust chimney on top, cooling louvres on one end and a hinged service
 * door on its side. The pointer swings the door: it turns on its hinge to
 * point at the pointer, on a spring, and the bulb shows through the opening.
 * At rest the door stands ajar, bright. The slider is how far it may open.
 *
 * The pattern: one rotating part read from a fixed plane at the door's mid
 * height; the two faces of the door swap paint order as it turns.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 62, BY = 42, Z0 = 6, Z1 = 58, DX0 = 8, DX1 = 52, DZ0 = 15, DZ1 = 50, REST = 40;
const WD = DX1 - DX0, ZM = (DZ0 + DZ1) / 2;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value, over = null;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-4, -4, 0], [BX + 4, BY + 4, 0], [BX + 4, -4, 0], [-4, BY + 4, 0], [31, 21, Z1 + 18], [DX0, BY + WD, DZ0], [DX0, BY + WD, DZ1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  block(-4, -4, BX + 4, BY + 4, 3, 1.4, 0, Z0);
  const box = block(0, 0, BX, BY, 4, 1.6, Z0, Z1);
  let louv = "";
  for (let z = 34; z <= 50; z += 4) louv += seg(P(BX, 9, z), P(BX, BY - 9, z));
  mk("path", { class: "nf lo", d: louv }, box.g);
  // the chimney, with its lip
  put(solid(g), prism(P, front, disc(31, 21, 7), disc(31, 21, 5.6), Z1, Z1 + 14));
  put(solid(g), prism(P, front, disc(31, 21, 8.6), disc(31, 21, 7.4), Z1 + 14, Z1 + 17));

  // the opening, and the bulb seen through it
  mk("path", { class: "lo", d: poly(rrect(DX0 + 1.5, DZ0 + 1.5, DX1 - 1.5, DZ1 - 1.5, 3, 4).map((q) => P(q.u, BY, q.v))) }, g);
  const bx = 17, by = BY - 13, bulb = [];
  for (const [r, z] of [[1.3, 15], [1.3, 21], [4, 25], [5.4, 28], [4, 31], [1.3, 35], [1.3, 40]]) bulb.push(...ringAt(P, disc(bx, by, r, 16), z));
  mk("path", { class: "nf lo", d: poly(hull(bulb)) }, g);
  mk("path", { class: "nf lo", d: seg(P(bx, by, 26.5), P(bx, by, 29.5)) }, g);

  // the door: its far face first, then its near face
  const far = mk("path", { class: "lo" }, g), near = mk("path", { class: "sil" }, g);
  const face = (a, off) => {
    const nx = -Math.sin(a) * off, ny = Math.cos(a) * off, ex = DX0 + WD * Math.cos(a), ey = BY + WD * Math.sin(a);
    return poly(fillet([P(DX0 + nx, BY + ny, DZ0), P(ex + nx, ey + ny, DZ0), P(ex + nx, ey + ny, DZ1), P(DX0 + nx, BY + ny, DZ1)], [3, 3, 3, 3]));
  };
  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const deg = clamp(sp.x, 0, 125);
    if (deg === drawn) return;
    drawn = deg;
    const a = (deg * Math.PI) / 180, outer = face(a, 1.4), inner = face(a, 0.2);
    const outerNear = Math.cos(a) - Math.sin(a) > 0;
    near.setAttribute("d", outerNear ? outer : inner);
    far.setAttribute("d", outerNear ? inner : outer);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0, amax);
    near.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZM), dx = x - DX0, dy = y - BY;
      over = Math.hypot(dx, dy) < WD * 1.8 && dx > -WD * 1.2 ? (Math.max(0, Math.atan2(dy, dx)) * 180) / Math.PI : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amax = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "lamphouse",
  means: "A projector's xenon lamphouse: its side door swings on the hinge to point at the pointer, showing the bulb.",
  rules: [1, 3, 5, 6],
  range: [60, 100, 120],
  tour: [[128, 186], [95, 200], [220, 160], null],
  mount,
});
