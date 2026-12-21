/**
 * Eco neighbourhood: three houses with planted flat roofs, each carrying a
 * rack of solar panels, wired along the ground to a shared battery shed in
 * the middle. The house nearest the pointer tilts its panels up to the sun,
 * the others less with distance, and the battery's cells fill with what they
 * make. At rest the racks sit at mixed angles and the shed is bright. The
 * slider is how far the pull reaches.
 *
 * The pattern: one spring a rack, its tilt read from the pointer's distance
 * to where that house stands, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rad, rings, spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 2;
const HOUSES = [
  { x0: 6, y0: 6, x1: 38, y1: 32, h: 32, rest: 6, rows: 2 },
  { x0: 84, y0: 6, x1: 116, y1: 28, h: 18, rest: 28, rows: 1 },
  { x0: 18, y0: 50, x1: 50, y1: 76, h: 24, rest: 22, rows: 1 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, at = null;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, -4, 0], [124, -4, 0], [124, 84, 0], [-4, 84, 0], [6, 6, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.6) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => 0.5), 2)) }, g);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, g);

  box(-4, -4, 124, 84, 0, Z, 4, 1.4);
  // the cables, dashed in the ground, from each house to the shed
  for (const [x, y] of [[38, 26], [84, 22], [50, 62]]) line([[x, y, Z], [63, 46, Z]], "nf dash");
  const shedParts = [];
  const shed = () => {
    shedParts.push(box(54, 40, 72, 52, Z, 14, 0.8, 0.6).sil);
    shedParts.push(face([[53, 39, 13.6], [73, 39, 13.6], [73, 46, 21], [53, 46, 21]], "sil"));
    shedParts.push(face([[53, 46, 21], [73, 46, 21], [73, 53, 13.6], [53, 53, 13.6]], "sil"));
    face([[73, 39, 13.6], [73, 46, 21], [73, 53, 13.6]], "sil");
    for (let k = 0; k < 4; k++) face([[56 + k * 4, 52, 3], [59 + k * 4, 52, 3], [59 + k * 4, 52, 11], [56 + k * 4, 52, 11]], "nf lo");
  };
  const cells = [];
  const house = (H) => {
    const { x0, y0, x1, y1, h, rows } = H, top = Z + h;
    box(x0, y0, x1, y1, Z, top, 1, 0.8);
    for (let r = 0; r < rows; r++) {
      const z = Z + 4 + r * 14;
      for (let x = x0 + 4; x < x1 - 8; x += 9) if (!(r === 0 && x === x0 + 13)) { face([[x, y1, z], [x + 6, y1, z], [x + 6, y1, z + 7], [x, y1, z + 7]]); line([[x + 3, y1, z], [x + 3, y1, z + 7]]); }
      for (let y = y0 + 5; y < y1 - 6; y += 10) face([[x1, y, z], [x1, y + 6, z], [x1, y + 6, z + 7], [x1, y, z + 7]]);
    }
    face([[x0 + 13, y1, Z], [x0 + 20, y1, Z], [x0 + 20, y1, Z + 11], [x0 + 13, y1, Z + 11]], "nf");
    box(x0 + 11.5, y1, x0 + 21.5, y1 + 3, Z, Z + 1, 0.4, 0.3);
    // the planted roof: parapet, soil and a scallop of growth along its near edges
    box(x0 - 1, y0 - 1, x1 + 1, y1 + 1, top, top + 1.6, 1.2, 1);
    const sc = [];
    for (let x = x0 + 1; x <= x1 - 1; x += 2) sc.push([x, y1 - 1, top + 1.6 + (x % 4 < 2 ? 0.9 : 0)]);
    for (let y = y1 - 3; y >= y0 + 1; y -= 2) sc.push([x1 - 1, y, top + 1.6 + (y % 4 < 2 ? 0.9 : 0)]);
    line(sc);
    // the rack: two panels hinged on their low edge, facing the sun on +y
    const zr = top + 2.4, cx = (x0 + x1) / 2, yb = y1 - 5, w = 12;
    H.panels = [-1, 1].map((s) => ({ el: mk("path", { class: "sil" }, g), xa: s < 0 ? x0 + 3 : cx + 1, xb: s < 0 ? cx - 1 : x1 - 3 }));
    H.legs = mk("path", { class: "nf lo" }, g);
    H.draw = (t) => {
      const c = Math.cos(rad(t)), s = Math.sin(rad(t)), yt = yb - w * c, zt = zr + w * s;
      for (const p of H.panels) p.el.setAttribute("d", poly([P(p.xa, yb, zr), P(p.xb, yb, zr), P(p.xb, yt, zt), P(p.xa, yt, zt)]) + open([P((p.xa + p.xb) / 2, yb, zr), P((p.xa + p.xb) / 2, yt, zt)]) + open([P(p.xa, (yb + yt) / 2, (zr + zt) / 2), P(p.xb, (yb + yt) / 2, (zr + zt) / 2)]));
      H.legs.setAttribute("d", open([P(x0 + 3, yt, zt), P(x0 + 3, yt, zr - 0.8)]) + open([P(x1 - 3, yt, zt), P(x1 - 3, yt, zr - 0.8)]));
    };
    H.sp = spring(H.rest); H.last = NaN; H.c = [cx, (y0 + y1) / 2];
  };
  house(HOUSES[0]); house(HOUSES[1]); house(HOUSES[2]); shed();
  for (let k = 0; k < 4; k++) cells.push(mk("path", { class: "nf" }, g));

  let lastK = NaN;
  function draw() {
    let sum = 0;
    for (const H of HOUSES) { if (H.sp.x !== H.last) { H.last = H.sp.x; H.draw(H.last); } sum += Math.sin(rad(H.sp.x)); }
    const kw = sum * 2.4;
    if (kw !== lastK) {
      lastK = kw;
      const lv = clamp(kw / 6.2, 0, 1);
      cells.forEach((el, k) => { const zt = lerp(4, 10, clamp(lv * 4 - k, 0, 1)); el.setAttribute("d", zt < 4.2 ? "" : poly([P(57 + k * 4, 52, 4), P(58 + k * 4, 52, 4), P(58 + k * 4, 52, zt), P(57 + k * 4, 52, zt)])); });
    }
    return kw;
  }
  draw();
  const B = register(stage, (dt) => { let m = false; for (const H of HOUSES) m = stepS(H.sp, dt) || m; draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    at = p;
    let near = -1;
    if (p) {
      const d = HOUSES.map((H) => { const [x, y] = unproj(C, p[0], p[1], Z + H.h); return Math.hypot(x - H.c[0], y - H.c[1]); });
      near = d.indexOf(Math.min(...d));
      HOUSES.forEach((H, i) => { H.sp.t = lerp(H.rest, 58, clamp(1.2 - d[i] / reach, 0.08, 1)); });
    } else for (const H of HOUSES) H.sp.t = H.rest;
    HOUSES.forEach((H, i) => H.panels.forEach((q) => q.el.classList.toggle("hi", i === near)));
    for (const s of shedParts) s.classList.toggle("hi", near < 0);
    const kw = HOUSES.reduce((a, H) => a + Math.sin(rad(H.sp.t)), 0) * 2.4;
    read.textContent = p ? kw.toFixed(1) + " kW" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "solarneighbourhood",
  means: "Three green-roofed houses with solar racks and a shared battery shed: the nearest racks tilt to the sun and the cells fill.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 100],
  tour: [[134, 149], [173, 80], [250, 140], null],
  mount,
});
