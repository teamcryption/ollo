/**
 * Cruise cabin: an open-top cutaway of a ship's cabin on one slab, two back
 * walls, bunk beds with posts, two mattresses and a ladder against the left
 * wall, a small desk and stool, and a big round porthole in a thick ring
 * frame on the back wall. Where the pointer stands across the cabin sets how
 * far the porthole's glass swings open on its side hinge, on a spring. At
 * rest it stands a little ajar, bright. The slider is the swing.
 *
 * The pattern: one continuous value read from the ground plane (terrain).
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 120, RY = 96, WZ = 54, HX = 64, PR = 13, PZ = 32, REST = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, 0, -4], [RX, 0, -4], [0, RY, -4], [RX, RY, -4], [0, 0, WZ], [RX, 0, WZ], [0, RY, WZ]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const disc = (cx, R, y) => { const p = []; for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; p.push(P(cx + R * Math.cos(t), y, PZ + R * Math.sin(t))); } return p; };

  box(0, 0, RX, RY, -4, 0, 6, 2);
  box(0, 0, RX, 5, 0, WZ, 1.5, 0.7);
  box(0, 0, 5, RY, 0, WZ, 1.5, 0.7);
  // the porthole frame: a thick ring on the wall face, with bolts as dots
  const cx = HX + PR + 3;
  mk("path", { d: poly(disc(cx, PR + 5, 5)) }, g);
  mk("path", { class: "nf lo", d: poly(disc(cx, PR, 5)) + poly(disc(cx, PR + 3.6, 5.6)) }, g);
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + 0.4; const [x, y] = P(cx + (PR + 2.5) * Math.cos(t), 5.4, PZ + (PR + 2.5) * Math.sin(t)); mk("circle", { class: "dot off", cx: x, cy: y, r: 0.9 }, g); }
  const glass = solid(g), glassIn = glass.cr;
  // a framed mirror on the left wall above the desk side, and a wall lamp
  mk("path", { class: "nf lo", d: poly([P(5, 62, 26), P(5, 80, 26), P(5, 80, 44), P(5, 62, 44)]) }, g);

  // the bunk beds: four posts, two frames with mattresses, a ladder at the foot end
  for (const [x, y] of [[6, 8], [36, 8]]) box(x, y, x + 3, y + 3, 0, 46, 0.8, 0.3);
  box(6, 8, 39, 40, 4, 8, 1.5, 0.6);
  box(7, 9, 38, 39, 8, 13, 3, 1.2);
  box(6, 8, 39, 40, 26, 30, 1.5, 0.6);
  box(7, 9, 38, 39, 30, 35, 3, 1.2);
  box(9, 12, 18, 36, 35, 38, 3, 1);
  box(9, 12, 18, 36, 13, 16, 3, 1);
  box(36, 37, 39, 40, 0, 46, 0.8, 0.3);
  box(6, 37, 9, 40, 0, 46, 0.8, 0.3);
  let lad = seg(P(42, 40, 0), P(42, 40, 34)) + seg(P(42, 30, 0), P(42, 30, 34));
  for (let z = 6; z < 34; z += 7) lad += seg(P(42, 30, z), P(42, 40, z));
  mk("path", { class: "nf lo", d: lad }, g);
  // the desk and stool by the right wall
  box(92, 8, 116, 30, 18, 21, 1.5, 0.7);
  box(93, 9, 97, 29, 0, 18, 1, 0.4);
  box(111, 9, 115, 29, 0, 18, 1, 0.4);
  box(98, 40, 108, 50, 0, 2, 3, 1);
  box(102, 44, 104, 46, 2, 11, 0.8, 0.3);
  box(97, 39, 109, 51, 11, 14, 5, 1.5);

  const sw = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), out = [], inn = [];
    // the glass swings into the cabin about a vertical hinge at the frame's left edge
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2, u = PR + 1 + (PR + 1) * Math.cos(t), w = PR - 1.5 + (PR - 1.5) * Math.cos(t);
      out.push(P(HX + 2 + u * Math.cos(a), 6 + u * Math.sin(a), PZ + (PR + 1) * Math.sin(t)));
      inn.push(P(HX + 4.5 + w * Math.cos(a), 6 + (w + 2.5) * Math.sin(a), PZ + (PR - 1.5) * Math.sin(t)));
    }
    glass.sil.setAttribute("d", poly(out));
    glassIn.setAttribute("d", poly(inn) + seg(P(HX + 2, 6, PZ - 4), P(HX + 2, 6, PZ + 4)));
  }
  glass.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(sw, dt); draw(clamp(sw.x, 0, 100)); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0);
    if (wx < 0 || wx > RX || wy < 0 || wy > RY) return leave();
    const d = clamp((wx - 10) / (RX - 20), 0, 1) * (30 + 60 * reach);
    sw.t = d;
    read.textContent = Math.round(d) + "°";
    B.wake();
  }
  function leave() { sw.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cruisecabin2",
  means: "A ship cabin cutaway with bunk beds and a desk: the pointer's place across the cabin swings the round porthole open.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[136, 201], [197, 232], [258, 262], null],
  mount,
});
