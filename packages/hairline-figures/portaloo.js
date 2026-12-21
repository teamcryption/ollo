/**
 * Portable toilet: a moulded cabin on a skid and a paved pad, a domed roof
 * with a vent pipe, louvres on its side, and a door hung on one edge with a
 * pull handle and an engaged/vacant tab. The pointer, moving left across the
 * figure, swings the door open on its hinge, showing the seat inside; the tab
 * goes dim once the door is open. At rest the door stands ajar, bright. The
 * slider sets how far the door can swing.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 6, DW = 19, FY = 30, Z0 = 6, Z1 = 58, REST = 24, T = 1.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-8, -8, 0], [40, 54, 0], [40, -8, 0], [-8, 54, 0], [6, 6, 80], [30, 30, 72]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(par); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, -8, -8, 40, 54, 0, 2, 5, 1.8);
  box(g, -2, -2, 32, 32, 2, 4, 2, 0.8);
  box(g, 0, 0, 30, FY, 4, 64, 3, 1.2);
  let lv = "";
  for (const z of [50, 53.5, 57]) lv += seg(P(30, 8, z), P(30, 22, z));
  mk("path", { class: "nf lo", d: lv }, g);
  box(g, -2, -2, 32, 32, 64, 66, 3, 1);
  box(g, 3, 3, 8, 8, 66, 79, 2.5, 0.8);
  const dome = solid(g);
  put(dome, { sil: poly(hull(ringAt(P, rrect(-1, -1, 31, 31, 6, 6), 66).concat(ringAt(P, rrect(6, 6, 24, 24, 8, 6), 71.5)))), crease: open(ringAt(P, run(rrect(7, 7, 23, 23, 7, 6), front), 71.5)) });
  // the doorway and the seat inside, painted over the cabin's face, under the door
  mk("path", { d: poly([P(HX, FY, Z0), P(HX + DW, FY, Z0), P(HX + DW, FY, Z1), P(HX, FY, Z1)]), class: "lo" }, g);
  mk("path", { class: "nf lo", d: poly([P(9, 29, Z0), P(19, 29, Z0), P(19, 29, 20), P(9, 29, 20)]) + poly(ringAt(P, rrect(9, 23, 19, 29, 3, 4), 20)) + seg(P(8, 22, 34), P(20, 22, 34)) }, g);

  const door = solid(g);
  door.sil.classList.add("hi");
  const panel = mk("path", { class: "nf lo" }, door.g), tab = mk("circle", { r: 1.6, class: "dot m" }, door.g);
  const outline = fillet([[0, 0], [DW, 0], [DW, Z1 - Z0], [0, Z1 - Z0]], [1.5, 1.5, 1.5, 1.5], 3);
  const inset = fillet([[2.5, 4], [DW - 3, 4], [DW - 3, Z1 - Z0 - 12], [2.5, Z1 - Z0 - 12]], [1, 1, 1, 1], 3);
  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const at = (u, w, t) => P(HX + u * c - t * s, FY + u * s + t * c, Z0 + w);
    const pts = outline.map(([u, w]) => at(u, w, 0)).concat(outline.map(([u, w]) => at(u, w, T)));
    put(door, { sil: poly(hull(pts)), crease: "" });
    panel.setAttribute("d", poly(inset.map(([u, w]) => at(u, w, T))) + seg(at(DW - 2, 24, T), at(DW - 2, 31, T)));
    const p = at(DW - 2, 36, T);
    tab.setAttribute("cx", p[0]); tab.setAttribute("cy", p[1]);
    tab.setAttribute("class", a < 10 ? "dot m" : "dot off");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the rest pose; further left opens the door wider
  const xR = P(32, -2, 0)[0], xL = P(HX - 6, FY + 18, 0)[0], yT = P(6, 6, 80)[1], yB = P(40, 54, 0)[1];
  function aim([sx, sy]) {
    if (sx < xL - 20 || sx > xR + 10 || sy < yT - 10 || sy > yB + 10) return -1;
    return clamp((xR - sx) / (xR - xL), 0, 1) * max;
  }
  function setAim(a) {
    sp.t = a < 0 ? REST : a;
    read.textContent = a < 0 ? "rest" : Math.round(a) + "°";
    B.wake();
  }
  draw(REST);
  setAim(-1);
  bag.add(pointer(stage, { move: (p) => setAim(aim(p)), leave: () => setAim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "portaloo",
  means: "A portable toilet cabin: moving the pointer left swings its door open on the hinge to show the seat, and the engaged tab goes dim.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 120],
  tour: [[230, 160], [190, 170], [150, 180], null],
  mount,
});
