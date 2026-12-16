/**
 * Book plough: a binder's lying press, two long cheeks with a book clamped
 * edge-up between them, and the plough riding on the cheeks: a fixed block
 * on the far cheek, a sliding block on the near one, joined by the screw,
 * the blade hanging under the sliding block. The pointer is how far the screw
 * has drawn the blade across the book's edge, in mm. At rest the book's edge
 * is bright; when the pointer drives it, the blade is.
 * The slider is how deep the blade may go.
 *
 * The pattern: a continuous slide on one spring, hit on the cheeks' plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CZ = 34, BK = 8, PZ = CZ + 4, BH = 10, SZ = PZ + 5.5, IN = 12, REST = 4;

function rodY(P, x, z, y0, y1, r) {
  const pts = [];
  for (const y of [y0, y1]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-62, -32, 0], [62, 32, 0], [62, -32, 0], [-62, 32, 0], [0, -26, PZ + BH], [0, IN + 40, SZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-62, -32, 62, 32, 0, 8, 5, 1.6);
  box(-62, -30, 62, -BK, 8, CZ, 4, 1.6);
  const book = solid(g);
  { const [o, i] = rings(-36, -BK, 36, BK, 2, 1); put(book, prism(P, front, o, i, 8, CZ + 2)); }
  box(-62, BK, 62, 30, 8, CZ, 4, 1.6);
  box(-12, -28, 12, -14, PZ, PZ + BH, 3, 1.2);
  const rod = mk("path", {}, g), blade = mk("path", {}, g), near = solid(g), handle = mk("path", {}, g), knob = mk("path", {}, g);
  const yb = spring(REST);
  let last = "";
  function draw() {
    const key = yb.x.toFixed(2) + deep;
    if (key === last) return;
    last = key;
    const y = yb.x;
    rod.setAttribute("d", rodY(P, 0, SZ, -21, y + 6, 2.2));
    const bl = [[-7, y, CZ + 1], [7, y, CZ + 1], [7, y, PZ], [-7, y, PZ], [-7, y + 2, PZ], [7, y + 2, PZ], [7, y + 2, CZ + 1], [-7, y + 2, CZ + 1]];
    blade.setAttribute("d", poly(hull(bl.map((q) => P(...q)))));
    const [o, i] = rings(-12, y + 1, 12, y + 15, 3, 1.2);
    put(near, prism(P, front, o, i, PZ, PZ + BH));
    handle.setAttribute("d", rodY(P, 0, SZ, y + 15, y + 34, 2.2));
    knob.setAttribute("d", rodY(P, 0, SZ, y + 34, y + 38, 5));
  }
  const B = register(stage, (dt) => { const m = stepS(yb, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], PZ);
      if (Math.abs(x) < 66 && y > -40 && y < 60) { on = true; yb.t = clamp(y, IN - 2 * BK * deep - 4, IN); }
    }
    if (!on) yb.t = REST;
    book.sil.classList.toggle("hi", !on);
    blade.classList.toggle("hi", on);
    near.sil.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(IN - yb.t)} mm` : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bookplough",
  means: "A binder's lying press and plough: the pointer turns the screw, drawing the blade across the clamped book's edge.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[170, 110], [187, 127], [205, 150], null],
  mount,
});
