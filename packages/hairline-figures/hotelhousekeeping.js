/**
 * Hotel housekeeping: an open-top cutaway of a hotel room on one slab, two
 * back walls with a window and a framed picture, a double bed against the
 * left wall with a nightstand and lamp, and a housekeeping cart of folded
 * towels by the door. Where the pointer stands across the room sets how far
 * the makeover has gone: the top sheet spreads from the foot up the bed and
 * the pillows plump up, on a spring. At rest the sheet is half drawn, bright.
 * The slider is the reach.
 *
 * The pattern: one continuous value read from the ground plane (terrain).
 */
const {
  Cam, clamp, fit, facing, lerp, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 140, RY = 104, WZ = 46, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, -4], [RX, 0, -4], [0, RY, -4], [RX, RY, -4], [0, 0, WZ], [RX, 0, WZ], [0, RY, WZ]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const onY = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const onX = (x, y0, y1, z0, z1) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);

  box(0, 0, RX, RY, -4, 0, 6, 2);
  box(0, 0, RX, 5, 0, WZ, 1.5, 0.7);
  box(0, 0, 5, RY, 0, WZ, 1.5, 0.7);
  // the window on the back wall, with a sill and a mullion; a picture over the bed
  mk("path", { class: "nf lo", d: onY(5, 70, 110, 16, 40) + seg(P(90, 5, 16), P(90, 5, 40)) + onY(5, 66, 114, 14, 16) }, g);
  mk("path", { class: "nf lo", d: onX(5, 30, 58, 30, 41) + onX(5, 33, 55, 32.5, 38.5) }, g);
  // the nightstand and its lamp
  box(6, 70, 20, 84, 0, 14, 2, 1);
  box(11, 75, 15, 79, 14, 22, 2, 0.8);
  box(8, 72, 18, 82, 22, 29, 4, 1.2);
  // the bed: headboard, base, mattress
  box(5, 18, 10, 66, 0, 28, 1.2, 0.6);
  box(10, 19, 66, 65, 0, 8, 2, 1);
  box(10, 20, 66, 64, 8, 15, 4, 1.5);
  const pil = [solid(g), solid(g)], sheet = solid(g), cuff = mk("path", { class: "nf lo" }, sheet.g);
  // the housekeeping cart: a trolley with two shelves of folded towels and a handle
  box(100, 70, 136, 92, 0, 3, 1.5, 0.7);
  box(100, 70, 136, 92, 16, 19, 1.5, 0.7);
  box(100, 70, 136, 92, 32, 35, 1.5, 0.7);
  for (const z of [3, 19]) for (const x of [103, 112, 121]) { box(x, 74, x + 8, 88, z, z + 4, 1.5, 0.6); box(x, 74, x + 8, 88, z + 4, z + 8, 1.5, 0.6); }
  box(124, 76, 132, 86, 35, 40, 1.5, 0.6);
  mk("path", { class: "nf lo", d: seg(P(136, 72, 0), P(136, 72, 32)) + seg(P(136, 90, 0), P(136, 90, 32)) + seg(P(140, 74, 30), P(140, 88, 30)) + seg(P(136, 74, 30), P(140, 74, 30)) + seg(P(136, 88, 30), P(140, 88, 30)) }, g);

  const t = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const h = lerp(2.5, 7, v);
    [[23, 40], [44, 61]].forEach(([y0, y1], k) => { const [a, i] = rings(12, y0, 25, y1, 4, 1.2); put(pil[k], prism(P, front, a, i, 15, 15 + h)); });
    const x0 = lerp(58, 27, v), [a, i] = rings(x0, 19, 67, 65, 2.5, 1);
    put(sheet, prism(P, front, a, i, 12, 16.5));
    cuff.setAttribute("d", seg(P(x0 + 6, 19, 16.5), P(x0 + 6, 65, 16.5)) + seg(P(x0 + 6, 65, 16.5), P(x0 + 6, 65, 12)));
  }
  sheet.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(clamp(t.x, 0, 1)); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0);
    if (wx < 0 || wx > RX || wy < 0 || wy > RY) return leave();
    const v = clamp((RX - wx) / (RX - 20), 0, 1) * (0.3 + 0.7 * reach);
    t.t = v;
    read.textContent = Math.round(v * 100) + "%";
    B.wake();
  }
  function leave() { t.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelhousekeeping",
  means: "A hotel room cutaway with bed and towel cart: the nearer the pointer is to the bed, the more the sheet spreads and pillows plump.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[274, 239], [203, 203], [132, 168], null],
  mount,
});
