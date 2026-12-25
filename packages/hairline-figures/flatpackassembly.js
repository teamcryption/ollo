/**
 * Flat-pack assembly: a small cabinet on an assembly mat, built from a base,
 * a back, two sides, a top and a drop-front door. Each wall is hinged on its
 * bottom edge and lies flat on the mat until its step. The pointer picks a
 * step by how far across the figure it is: walls up to that step rise and
 * join, the rest fold flat, staggered from it. At rest the cabinet stands
 * built with its door dropped a little open, the top bright.
 *
 * The pattern: a sequence picked by screen x; the hit reads fixed bounds.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 36, D = 24, H = 30, T = 2, N = 5, DOOR_REST = 34;
const NAMES = ["back", "left", "right", "top", "door"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  const ext = [[-H - 4, -H - 4, 0], [W + H + 4, D + H + 4, 0], [W + H + 4, -H - 4, 0], [-H - 4, D + H + 4, 0], [0, 0, H + T], [W, 0, H + T]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [mo, mi] = rings(-H - 4, -H - 4, W + H + 4, D + H + 4, 10, 2.2);
  put(solid(g), prism(P, front, mo, mi, -2, 0));
  const layer = mk("g", {}, g);

  // each wall: local (u along its hinge, s through its thickness, h up), mapped by its angle
  const maps = [
    (u, s, h, c, n) => [u, -h * n + s * c, h * c + s * n],          // back
    (u, s, h, c, n) => [-h * n + s * c, u, h * c + s * n],          // left
    (u, s, h, c, n) => [W + h * n - s * c, u, h * c + s * n],       // right
    null,                                                            // top
    (u, s, h, c, n) => [u, D + h * n - s * c, h * c + s * n],       // door
  ];
  const spans = [[0, W], [T, D], [T, D], null, [0, W]];
  const parts = NAMES.map((name, i) => ({ i, name, s: solid(layer), extra: mk("path", { class: "nf lo" }, layer), tw: tween(i === 4 ? DOOR_REST : i === 3 ? 1 : 0), last: NaN }));
  parts.forEach((p) => p.s.g.appendChild(p.extra));
  const base = solid(layer);
  const [bo, bi] = rings(T, T, W - T, D, 1, 0.5);
  put(base, prism(P, front, bo, bi, 0, T));

  function drawPart(p, v) {
    if (v === p.last) return;
    p.last = v;
    if (p.i === 3) {
      const z = T + v * (H - T);
      const [o, ii] = rings(0, 0, W, D, 1.5, 0.8);
      put(p.s, prism(P, front, o, ii, z, z + T));
      p.extra.setAttribute("d", "");
      return;
    }
    const a = (v * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), m = maps[p.i], [u0, u1] = spans[p.i];
    const pts = [];
    for (const u of [u0, u1]) for (const s of [0, T]) for (const h of [0, H]) pts.push(P(...m(u, s, h, c, n)));
    p.s.sil.setAttribute("d", poly(hull(pts)));
    const face = [[u0 + 1, 1], [u1 - 1, 1], [u1 - 1, H - 1], [u0 + 1, H - 1]].map(([u, h]) => P(...m(u, p.i === 4 ? 0 : T, h, c, n)));
    p.s.cr.setAttribute("d", poly(face));
    p.extra.setAttribute("d", p.i === 4 ? seg(P(...m(W / 2 - 4, -0.2, H - 4, c, n)), P(...m(W / 2 + 4, -0.2, H - 4, c, n))) : "");
  }

  // paint order: back, left, base, (top while low), right, door, (top once raised)
  let topHigh = null;
  function order(high) {
    if (high === topHigh) return;
    topHigh = high;
    const seq = high ? [0, 1, "b", 2, 4, 3] : [0, 1, "b", 3, 2, 4];
    seq.forEach((k) => layer.appendChild(k === "b" ? base.g : parts[k].s.g));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    parts.forEach((p) => { drawPart(p, tval(p.tw, now)); if (!tdone(p.tw, now)) moving = true; });
    order(tval(parts[3].tw, now) > 0.5);
    return moving;
  });
  bag.add(B.unregister);

  const xs = ext.map((p) => P(...p)[0]), X0 = Math.min(...xs), X1 = Math.max(...xs);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -H - 6 || x > W + H + 6 || y < -H - 6 || y > D + H + 6) return -1;
    return clamp(Math.round(((sx - X0) / (X1 - X0)) * N), 0, N);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const k = a < 0 ? N : a;
    parts.forEach((p) => {
      const up = p.i < k;
      const to = p.i === 3 ? (up ? 1 : 0) : up ? (p.i === 4 && a < 0 ? DOOR_REST : 0) : 90;
      tset(p.tw, to, now, Math.abs(p.i - (k - 1)) * stag);
      p.s.sil.classList.toggle("hi", a < 0 ? p.i === 3 : p.i === k - 1);
    });
    base.sil.classList.toggle("hi", a === 0);
    read.textContent = a < 0 ? "rest" : "step " + k;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "flatpackassembly",
  means: "Flat-pack cabinet on a mat: walls hinged at their foot rise and join up to the step under the pointer; later ones fold flat.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 185], [230, 180], [275, 200], null],
  mount,
});
