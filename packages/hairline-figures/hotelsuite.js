/**
 * Hotel suite: an open-top cutaway of a suite on one slab, two back walls, a
 * big bed with headboard and pillows against the left wall, a coffee table
 * and a sofa on the right, and glass balcony doors in the back wall with a
 * railing beyond. Where the pointer stands across the room sets how far the
 * sliding door is drawn back behind its fixed partner, on a spring. At rest
 * the door is a little open, bright. The slider is the door's travel.
 *
 * The pattern: one continuous value read from the ground plane (terrain).
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX0 = 66, DW = 26, DZ = 38, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, -4], [144, 0, -4], [0, 104, -4], [144, 104, -4], [0, 0, 48], [144, 0, 48], [0, 104, 48]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const rect = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  box(0, 0, 144, 104, -4, 0, 6, 2);
  box(0, 0, 144, 5, 0, 48, 1.5, 0.7);
  box(0, 0, 5, 104, 0, 48, 1.5, 0.7);
  // the doorway on the back wall, a railing seen through it
  mk("path", { d: rect(5, DX0 - 1, DX0 + 2 * DW + 1, 0, DZ + 1), class: "nf lo" }, g);
  let rl = seg(P(DX0, 5, 16), P(DX0 + 2 * DW, 5, 16)) + seg(P(DX0, 5, 18), P(DX0 + 2 * DW, 5, 18));
  for (let x = DX0 + 4; x < DX0 + 2 * DW; x += 5) rl += seg(P(x, 5, 0), P(x, 5, 16));
  mk("path", { d: rl, class: "nf lo" }, g);
  const slide = solid(g), slideGlass = mk("path", { class: "nf lo" }, slide.g);
  box(DX0, 7.5, DX0 + DW, 9, 0, DZ, 0.6, 0.3);
  mk("path", { d: rect(9, DX0 + 3, DX0 + DW - 3, 3, DZ - 3), class: "nf lo" }, g);
  // a picture frame on the left wall over the bed
  mk("path", { d: poly([P(5, 30, 32), P(5, 54, 32), P(5, 54, 42), P(5, 30, 42)]), class: "nf lo" }, g);

  // the bed
  box(5, 20, 10, 66, 0, 30, 1.2, 0.6);
  box(10, 21, 60, 65, 0, 9, 2, 1);
  box(10, 21, 60, 65, 9, 17, 4, 1.5);
  box(13, 25, 23, 41, 17, 21, 3, 1);
  box(13, 45, 23, 61, 17, 21, 3, 1);
  mk("path", { d: seg(P(32, 21, 17), P(32, 65, 17)) + seg(P(60, 25, 13), P(60, 61, 13)), class: "nf lo" }, g);
  // the coffee table and the sofa
  box(84, 44, 104, 64, 9, 11, 3, 1);
  box(86, 46, 102, 62, 0, 9, 2, 1);
  box(120, 32, 140, 84, 0, 10, 2, 1);
  box(133, 34, 140, 82, 10, 24, 2, 1);
  box(121, 37, 133, 58, 10, 13, 2, 1);
  box(121, 58, 133, 79, 10, 13, 2, 1);
  box(118, 28, 140, 34, 0, 17, 2, 1);
  box(118, 82, 140, 88, 0, 17, 2, 1);

  const door = spring(REST);
  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    const x0 = DX0 + DW - o, [a, i] = rings(x0, 6, x0 + DW, 7.5, 0.6, 0.3);
    put(slide, prism(P, front, a, i, 0, DZ));
    slideGlass.setAttribute("d", rect(7.5, x0 + 3, x0 + DW - 3, 3, DZ - 3));
  }
  slide.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(door, dt); draw(clamp(door.x, 0, DW)); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0);
    if (wx < 0 || wx > 144 || wy < 0 || wy > 104) return leave();
    const o = clamp((wx - 10) / 120, 0, 1) * DW * (0.4 + 0.6 * reach);
    door.t = o;
    read.textContent = Math.round(o * 4.6) + " cm";
    B.wake();
  }
  function leave() { door.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelsuite",
  means: "A hotel suite cutaway with bed, sofa and balcony: the pointer's place across the room slides the glass door open.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[120, 200], [255, 216], [330, 215], null],
  mount,
});
