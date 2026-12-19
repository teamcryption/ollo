/**
 * Mast climbing platform: a lattice mast on a base frame, tied to a plain
 * building wall behind it, and a long railed work deck hung on a drive
 * carriage that climbs the mast. The deck climbs to the pointer's height on a
 * spring; at rest it waits a little way up, bright. The slider is the top of
 * the mast the deck may reach.
 *
 * The pattern: one continuous value (a spring) on the pointer's height,
 * read off the screen, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 104, REST = 30, X0 = -52, X1 = 52, YD0 = 6, YD1 = 22;

function mount({ stage, svg, read }, value) {
  let cap = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-44, -18, 0], [44, -18, TOP + 4], [X1, YD1, 0], [X0, YD1, 0], [X1, YD1, 6], [-44, -18, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the wall behind: one thin plate, with the mast's ties drawn in front of it
  const [wr, wi] = rings(-44, -18, 44, -14, 1.5, 0.6);
  put(solid(g), prism(P, front, wr, wi, 0, TOP + 4));
  let ties = "";
  for (let z = 24; z < TOP; z += 30) ties += seg(P(-3, -14, z), P(-3, -4, z)) + seg(P(3, -14, z), P(3, -4, z));
  mk("path", { class: "nf lo", d: ties }, g);

  // base frame and the lattice mast: a square tube with zigzag bracing on the faces we see
  const [br, bi] = rings(-14, -12, 14, 14, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const [mr, mi] = rings(-4, -4, 4, 4, 1, 0.5);
  const mast = solid(g);
  put(mast, prism(P, front, mr, mi, 6, TOP));
  let zig = "";
  for (let z = 6; z < TOP - 6; z += 8) {
    zig += seg(P(-4, 4, z), P(4, 4, z + 4)) + seg(P(4, 4, z + 4), P(-4, 4, z + 8));
    zig += seg(P(4, 4, z), P(4, -4, z + 4)) + seg(P(4, -4, z + 4), P(4, 4, z + 8));
  }
  mk("path", { class: "nf lo", d: zig }, mast.g);

  // the carriage round the mast, the deck in front of it, and the deck's rail
  const carriage = solid(g), deck = solid(g), rail = mk("path", { class: "nf" }, g);
  deck.sil.classList.add("hi");
  const [cr, ci] = rings(-8, -7, 8, 8, 2, 0.8);
  const [dr, di] = rings(X0, YD0, X1, YD1, 2.5, 1.2);
  const lift = spring(REST);
  let last = NaN, over = false;

  function draw(z) {
    const k = Math.round(z * 20) / 20;
    if (k === last) return;
    last = k;
    put(carriage, prism(P, front, cr, ci, k - 8, k + 8));
    put(deck, prism(P, front, dr, di, k, k + 4));
    const zr = k + 16, c = [[X0 + 2, YD0 + 2], [X1 - 2, YD0 + 2], [X1 - 2, YD1 - 2], [X0 + 2, YD1 - 2]];
    let d = "M" + c.map(([x, y]) => P(x, y, zr).join(",")).join("L") + "Z";
    for (const [x, y] of c) d += seg(P(x, y, k + 4), P(x, y, zr));
    d += seg(P(X0 + 2, YD1 - 2, k + 10), P(X1 - 2, YD1 - 2, k + 10));
    rail.setAttribute("d", d);
    read.textContent = over ? (k * 0.25).toFixed(1) + " m" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);

  // the pointer's screen height, read as a world height along the deck's front edge
  const y0 = P(0, YD1, 0)[1], dz = y0 - P(0, YD1, 1)[1];
  function move([sx, sy]) {
    if (Math.abs(sx - 200) > 160 || sy < 6 || sy > 314) return leave();
    over = true;
    lift.t = clamp((y0 - sy) / dz, 8, TOP * cap - 20);
    last = NaN;
    B.wake();
  }
  function leave() { over = false; lift.t = REST; last = NaN; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { cap = clamp(v, 0.6, 1); }, destroy: bag.dispose };
}

hairline({
  name: "mastclimber",
  means: "A mast climbing platform: the long work deck climbs its lattice mast beside the wall to the pointer's height.",
  rules: [3, 5, 8],
  range: [0.6, 0.8, 1],
  tour: [[200, 240], [200, 150], [200, 70], null],
  mount,
});
