/**
 * Canal boat lift: a tall steel frame of four columns and a top ring of
 * beams, and inside it a caisson, a water-filled tank holding a narrowboat,
 * standing on a hydraulic ram. The pointer's height over the frame is where
 * the tank goes: it rises or sinks on a spring, boat and all. At rest it
 * waits partway up, bright. The slider is how high it may climb.
 *
 * The pattern: one part following the pointer along a line; the hit reads
 * the pointer against the fixed frame, never the moving tank.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TL = 64, TW = 22, TK = 14, FH = 92, BZ = 5, ZMIN = 6, ZMAX = FH - TK - 22, REST = 26;
const CX = TL / 2, CY = TW / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-12, -12, 0], [TL + 12, TW + 12, 0], [-12, TW + 12, 0], [TL + 12, -12, 0], [-7, -7, FH + 5], [TL + 7, TW + 7, FH + 5]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s) => { const [ring, inner] = rings(x0, y0, x1, y1, r, b); s = s || solid(g); put(s, prism(P, front, ring, inner, z0, z1)); return s; };
  const col = (x, y) => box(x, y, x + 5, y + 5, 1.5, 0.8, BZ, FH);

  // back to front: base, far and side columns, ram, caisson with its water and boat, near column, beams
  box(-12, -12, TL + 12, TW + 12, 4, 1.6, 0, BZ);
  col(-7, -7); col(TL + 2, -7); col(-7, TW + 2);
  const ram = solid(g), tank = solid(g);
  tank.sil.classList.add("hi");
  const water = mk("path", { class: "nf lo" }, tank.g);
  const hull = solid(g), cabin = solid(g);
  col(TL + 2, TW + 2);
  box(-7, -7, TL + 7, -2, 1.5, 0.8, FH, FH + 5);
  box(-7, -2, -2, TW + 2, 1.5, 0.8, FH, FH + 5);
  box(TL + 2, -2, TL + 7, TW + 2, 1.5, 0.8, FH, FH + 5);
  box(-7, TW + 2, TL + 7, TW + 7, 1.5, 0.8, FH, FH + 5);

  const pos = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const top = z + TK;
    box(CX - 3, CY - 3, CX + 3, CY + 3, 2, 0.8, BZ, z, ram);
    box(0, 0, TL, TW, 3, 1.4, z, top, tank);
    water.setAttribute("d", poly(ringAt(P, rrect(2.4, 2.4, TL - 2.4, TW - 2.4, 1.6, 4), top - 2)));
    box(9, CY - 4, TL - 9, CY + 4, 4, 1, top - 2, top + 3, hull);
    box(17, CY - 3, TL - 19, CY + 3, 1.5, 0.8, top + 3, top + 8, cabin);
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);

  const [, gy] = P(CX, CY, 0), zs = gy - P(CX, CY, 1)[1];
  const xs0 = P(-12, TW + 12, 0)[0], xs1 = P(TL + 12, -12, 0)[0], ys0 = P(CX, CY, FH + 14)[1], ys1 = gy + 40;
  function rest() { pos.t = REST; read.textContent = "rest"; B.wake(); }
  // the hit: the pointer's height over the fixed frame, read from the screen y alone
  function move([sx, sy]) {
    if (sx < xs0 || sx > xs1 || sy < ys0 || sy > ys1) return rest();
    pos.t = clamp((gy - sy) / zs - TK / 2, ZMIN, ZMIN + (ZMAX - ZMIN) * reach);
    read.textContent = Math.round((pos.t - ZMIN) * 0.25) + " m";
    B.wake();
  }
  rest();
  bag.add(pointer(stage, { move, leave: rest }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "boatlift",
  means: "A canal boat lift: the water-filled tank holding a narrowboat rises inside its steel frame to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[200, 174], [200, 126], [205, 205], null],
  mount,
});
