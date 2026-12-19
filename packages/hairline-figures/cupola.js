/**
 * Cupola furnace: a tall iron foundry shaft on four legs, banded, with a
 * charging door high on its wall, a stack on top and a tapping spout at its
 * foot over a ladle. The pointer moving down the furnace taps it: molten iron
 * runs from the spout into the ladle and the melt rises. At rest the ladle
 * holds a little, the spout bright. The slider is the ladle's charge in kg.
 *
 * The pattern: a continuous pour (a spring on one number) read from the
 * pointer's screen height over a figure whose solids never move.
 */
const {
  Cam, circ, clamp, lerp, facing, fit, open, poly, prism, proj, rings, run, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RS = 19, Z0 = 24, Z1 = 118, ST = 140, LX = 52, LR = 13, LH = 20, REST = 0.06;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-RS, -RS, 0], [RS, RS, 0], [LX + LR, 0, 0], [LX, 42, 0], [0, 0, ST], [-RS, RS, Z1], [RS, -RS, Z1]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // legs, far to near, then the shaft over them
  for (const a of [225, 135, 315, 45]) {
    const x = 14 * Math.cos((a * Math.PI) / 180), y = 14 * Math.sin((a * Math.PI) / 180);
    put(solid(g), prism(P, front, rings(x - 2.2, y - 2.2, x + 2.2, y + 2.2, 1, 0.5)[0], null, 0, Z0));
  }
  put(solid(g), prism(P, front, circ(RS + 3, 56), circ(RS + 1.8, 56), Z0, Z0 + 4));
  put(solid(g), prism(P, front, circ(RS, 56), circ(RS - 1.4, 56), Z0 + 4, Z1));
  put(solid(g), prism(P, front, circ(RS - 6, 40), circ(RS - 7.2, 40), Z1, ST));
  const band = (z) => open(ringAt(P, run(circ(RS + 0.1, 56), front), z));
  // the charging door: a framed opening on the wall, a little left of front
  const door = [];
  for (let i = 0; i <= 8; i++) { const t = ((80 + (i / 8) * 34) * Math.PI) / 180; door.push([RS * Math.cos(t), RS * Math.sin(t)]); }
  const dpts = door.map(([x, y]) => P(x, y, 90)).concat(door.slice().reverse().map(([x, y]) => P(x, y, 108)));
  mk("path", { class: "nf lo", d: band(48) + band(76) + band(Z1 - 6) + poly(dpts) }, g);
  // the ladle on the ground, its shank toward the viewer
  const ladle = solid(g);
  put(ladle, prism(P, front, circ(LR, 48).map((q) => ({ ...q, u: q.u + LX })), circ(LR - 1.4, 48).map((q) => ({ ...q, u: q.u + LX })), 0, LH));
  put(solid(g), prism(P, front, rings(LX - 2, LR - 1, LX + 2, 42, 1.2, 0.6)[0], null, LH - 6, LH - 3));
  const spout = solid(g);
  put(spout, prism(P, front, rings(RS - 4, -4, LX - 6, 4, 2, 1)[0], rings(RS - 4, -4, LX - 6, 4, 2, 1)[1], 30, 34));
  const melt = mk("path", { class: "nf" }, g), stream = mk("path", { class: "nf" }, g);
  const mring = circ(LR - 1.6, 48).map((q) => ({ ...q, u: q.u + LX })).filter((q) => q.nu + q.nv < -0.5);

  const f = spring(REST);
  let last = NaN, cur = -1;
  function draw() {
    if (Math.abs(f.x - last) < 1e-4) return;
    last = f.x;
    const zm = 6 + 12 * clamp(f.x, 0, 1);
    melt.setAttribute("d", open(ringAt(P, mring, zm)));
    // a falling ribbon from the lip, cut where the ladle's front wall hides it
    const ze = Math.max(zm, 12), side = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; side.push([LX - 7 + 4 * Math.sqrt(t), lerp(30, ze, t)]); }
    const rib = side.map(([x, z]) => P(x - 1.4, 0, z)).concat(side.slice().reverse().map(([x, z]) => P(x + 1.4, 0, z)));
    stream.setAttribute("d", f.t > REST + 0.01 ? poly(rib) : "");
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, ST)[1], yBot = P(LX, 0, 0)[1], xL = P(-RS, RS, 0)[0] - 10, xR = P(LX + LR, 0, 0)[0] + 10;
  function set(v) {
    cur = v;
    f.t = v < 0 ? REST : REST + (1 - REST) * v;
    last = NaN;
    const on = v >= 0;
    spout.sil.classList.toggle("hi", !on);
    melt.classList.toggle("hi", on);
    stream.classList.toggle("hi", on);
    read.textContent = on ? Math.round(f.t * 1200 * cap) + " kg" : "rest";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xL || sx > xR || sy < yTop - 10 || sy > yBot + 10 ? -1 : clamp((sy - yTop) / (yBot - yTop), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { cap = v; if (cur >= 0) set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "cupola",
  means: "A cupola furnace on legs: the pointer moving down taps it, and molten iron runs from the spout into the ladle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[182, 70], [182, 147], [230, 250], null],
  mount,
});
