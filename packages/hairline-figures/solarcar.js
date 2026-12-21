/**
 * Solar car: a long, low racing car with a flat deck of solar cells on a
 * short mast and a bubble canopy at the nose. The pointer is the sun: the
 * deck tilts its face toward it, the farther the sun the steeper, up to the
 * slider's limit. At rest the deck leans a little, bright.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 80, W = 32, CX = 30, CY = 16, ZC = 17, DU = 24, DV = 19, REST = [-8, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [CX - DU, CY - DV, ZC + 16], [CX + DU, CY + DV, ZC + 16]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; pts.push(P(cx + 5 * Math.cos(t), y, 5 + 5 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [14, 62]) mk("path", { d: wheel(cx, 3), class: "lo" }, g);
  const [bR, bI] = rings(0, 0, L, W, 14, 1.6);
  put(solid(g), prism(P, front, bR, bI, 4, 11));
  // the mast under the deck
  mk("path", { d: seg(P(CX, CY, 11), P(CX, CY, ZC)) + seg(P(CX - 6, CY, 11), P(CX, CY, ZC)), class: "nf sil" }, g);
  for (const cx of [14, 62]) mk("path", { d: wheel(cx, W - 3), class: "sil" }, g);

  // the deck: a thin rounded plate of cells, tilted about its centre
  const deck = solid(g);
  const ring = rrect(-DU, -DV, DU, DV, 4, 4), inner = rrect(-DU + 1.5, -DV + 1.5, DU - 1.5, DV - 1.5, 2.5, 4);
  // the canopy at the nose, nearer than the deck
  const foot = rrect(56, 9, 74, 23, 7, 6), top = rrect(60, 11.5, 70, 20.5, 4, 6), cin = rrect(61.2, 12.7, 68.8, 19.3, 3, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 11).concat(ringAt(P, top, 19)))), crease: open(ringAt(P, run(cin, front), 19)) });

  const tx = spring(REST[0]), ty = spring(REST[1]);
  let last = "";
  function draw(ax, ay) {
    const key = ax.toFixed(2) + "," + ay.toFixed(2);
    if (key === last) return;
    last = key;
    const sx = Math.sin(rad(ax)), sy = Math.sin(rad(ay));
    const at = (u, v, h) => P(CX + u, CY + v, ZC - u * sx - v * sy + h);
    const topPts = ring.map((s) => at(s.u, s.v, 1.6)), bot = ring.map((s) => at(s.u, s.v, 0));
    deck.sil.setAttribute("d", poly(hull(topPts.concat(bot))));
    let d = poly(inner.map((s) => at(s.u, s.v, 1.6)));
    for (const u of [-12, 0, 12]) d += seg(at(u, -DV + 1.5, 1.6), at(u, DV - 1.5, 1.6));
    d += seg(at(-DU + 1.5, 0, 1.6), at(DU - 1.5, 0, 1.6));
    deck.cr.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(tx, dt) | stepS(ty, dt); draw(tx.x, ty.x); return !!m; });
  bag.add(B.unregister);
  draw(REST[0], REST[1]);
  deck.sil.classList.add("hi");

  function aim(p) {
    if (!p) { tx.t = REST[0]; ty.t = REST[1]; read.textContent = "rest"; return B.wake(); }
    const [x, y] = unproj(C, p[0], p[1], 0);
    const dx = x - CX, dy = y - CY;
    if (Math.abs(dx) > 110 || Math.abs(dy) > 90) return aim(null);
    tx.t = clamp(dx / 60, -1, 1) * maxT;
    ty.t = clamp(dy / 50, -1, 1) * maxT;
    read.textContent = Math.round(Math.hypot(tx.t, ty.t)) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "solarcar",
  means: "A low solar racing car whose deck of cells tilts on its mast to face the pointer, the sun, steeper the farther it stands.",
  rules: [1, 3, 5, 8],
  range: [10, 20, 28],
  tour: [[300, 200], [120, 140], [250, 90], null],
  mount,
});
