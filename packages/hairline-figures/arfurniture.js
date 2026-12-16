/**
 * AR furniture app: a phone standing on a floor tile, its screen a doorway,
 * and a two-seat sofa coming out of it onto the boards. The pointer is where
 * the sofa should stand: it slides out to there, its tail still inside the
 * glass when the pointer is near the phone. At rest it stands a little clear
 * of the screen, bright. The slider is how far out it may go.
 *
 * The pattern: a continuous aim (one spring along the floor); the hit is on
 * the floor's plane, which never moves. What is behind the glass is cut there.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PW = 78, PH = 116, G = 9, END = 112, REST = 47, X0 = 7, X1 = 71, D = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-8, -6, 0], [PW + 8, END, -6], [PW + 8, -6, -6], [-8, END, -6], [0, 0, PH], [PW, 0, PH]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const set = (s, x0, y0, z0, x1, y1, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, Math.min(b, (y1 - y0) * 0.3)); put(s, prism(P, front, o, i, z0, z1)); };
  const box = (...a) => { const s = solid(g); set(s, ...a); return s; };
  const face = (pts, cls) => mk("path", { class: cls, d: poly(pts.map((q) => P(q.u, G, q.v))) }, g);

  // the tile: floorboards with staggered ends
  box(-8, -6, -6, PW + 8, END, 0, 4, 1.6);
  let d = "";
  for (let k = 1; k < 6; k++) { const x = -8 + k * 15.7; d += seg(P(x, 12, 0), P(x, END - 3, 0)); }
  for (let k = 0; k < 6; k++) for (const y of k % 2 ? [40, 92] : [66]) d += seg(P(-8 + k * 15.7 + (k ? 0 : 2), y, 0), P(-8 + (k + 1) * 15.7 - (k === 5 ? 2 : 0), y, 0));
  mk("path", { class: "nf lo", d }, g);

  // the phone: slab, buttons, glass, and the room seen through it
  const slab = rrect(0, 0, PW, PH, 11, 8), at = (y) => slab.map((q) => P(q.u, y, q.v));
  mk("path", { class: "sil", d: poly(hull(at(0).concat(at(G)))) }, g);
  face(rrect(0.8, 0.8, PW - 0.8, PH - 0.8, 10, 8), "lo nf");
  face(rrect(4, 4, PW - 4, PH - 4, 7.5, 8), "");
  face(rrect(30, PH - 11, 48, PH - 7, 2, 5), "nf lo");
  mk("path", { class: "nf lo", d: seg(P(4, G, 42), P(PW - 4, G, 42)) + [[-6, 14], [20, 28], [58, 50], [84, 64]].map(([a, b]) => seg(P(clamp(a, 4, PW - 4), G, a < 4 ? 14 : a > 74 ? 14 : 4), P(b, G, 42))).join("") }, g);
  // a window on the far wall, and the finder's corners round the sofa's place
  face(rrect(24, 58, 54, 92, 1.5, 4), "nf lo");
  mk("path", { class: "nf lo", d: seg(P(39, G, 58), P(39, G, 92)) + seg(P(24, G, 75), P(54, G, 75)) }, g);
  const track = mk("path", { class: "nf dash" }, g);

  // the sofa, back to front, each part cut at the glass
  const PARTS = [
    [X0 + 3, 0, 3, X1 - 3, 10, 35, 4, 1.6], [X0, 2, 3, X0 + 10, D, 24, 4, 1.6], [X0 + 9, 8, 3, X1 - 9, D - 1, 12, 2, 1],
    [X0 + 10, 9, 12, 38.7, D, 18, 2.5, 1.2], [39.3, 9, 12, X1 - 10, D, 18, 2.5, 1.2], [X1 - 10, 2, 3, X1, D, 24, 4, 1.6],
  ];
  const feet = mk("path", { class: "sil nf" }, g);
  const sofa = PARTS.map((p) => ({ p, s: solid(g) }));
  sofa.forEach((q) => q.s.sil.classList.add("hi"));
  const sp = spring(REST);
  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    const y = G + o - D;
    for (const { p, s } of sofa) {
      const a = Math.max(G, y + p[1]), b = y + p[4];
      if (b - a < 1.2) { put(s, { sil: "", crease: "" }); continue; }
      set(s, p[0], a, p[2], p[3], b, p[5], Math.min(p[6], (b - a) * 0.45), p[7]);
    }
    feet.setAttribute("d", [[X0 + 4, D - 3], [X1 - 3, D - 3], [X1 - 3, 5]].map(([x, v]) => (y + v > G ? seg(P(x, y + v, 4), P(x, y + v, 0)) : "")).join(""));
    track.setAttribute("d", seg(P(X0, G, 0), P(X0, G + REST + 48, 0)) + seg(P(X1, G, 0), P(X1, G + REST + 48, 0)) + seg(P(X0, G + REST + 48, 0), P(X1, G + REST + 48, 0)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [, y] = unproj(C, px, py, 8);
    sp.t = clamp(y - G + D / 2, 9, reach);
    read.textContent = Math.round(((sp.t - 9) / (97 - 9)) * 100) + "%";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "arfurniture",
  means: "A furniture app in augmented reality: the sofa slides out of the phone's screen and onto the floor, as far as the pointer.",
  rules: [1, 3, 6, 8],
  range: [66, 92, 97],
  tour: [[110, 230], [220, 150], [150, 210], null],
  mount,
});
