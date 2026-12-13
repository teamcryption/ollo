/**
 * Cloth measurer: a strip of cloth running flat through a measuring head, a
 * cheek standing beside the strip with a counter box on top (three windows
 * on its face) and a spoked measuring wheel on a short axle, rolling on the
 * cloth. The pointer along the strip sets how much cloth has run through:
 * the cloth's weave bands slide on a spring and the wheel turns with them,
 * its spokes rotating. At rest the wheel stands a little turned, bright. The
 * slider is how many metres one pass of the strip counts.
 *
 * The pattern: a continuous position on a fixed plane (the cloth's top).
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 140, CY0 = 12, CY1 = 40, WX = 70, WY0 = 20, WY1 = 25, R = 15, WZ = R + 1, REST = 22, BAND = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let per = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, CY0, 0], [X1, CY1, 0], [X1, CY0, 0], [0, CY1, 0], [WX - 14, -2, 46], [WX + 14, -2, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the cloth: a thin strip with a hemmed edge, weave bands drawn across it
  const [cr, ci] = rings(0, CY0, X1, CY1, 1.5, 2.2);
  put(solid(g), prism(P, front, cr, ci, 0, 1));
  const bands = mk("path", { class: "nf lo" }, g);

  // the cheek beside the strip, the counter on top with three windows
  const [hr, hi] = rings(WX - 13, -4, WX + 13, 7, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, 0, 34));
  const box = solid(g);
  { const [r, i] = rings(WX - 12, -2, WX + 12, 6, 2.5, 1); put(box, prism(P, front, r, i, 34, 44)); }
  let wins = "";
  for (let k = -1; k <= 1; k++) {
    const x = WX + k * 6.5;
    wins += poly([P(x - 2.4, 6, 37), P(x + 2.4, 6, 37), P(x + 2.4, 6, 41.5), P(x - 2.4, 6, 41.5)]);
  }
  mk("path", { class: "nf lo", d: wins }, box.g);
  mk("path", { class: "nf", d: seg(P(WX, 7, WZ), P(WX, WY0, WZ)) }, g);

  // the wheel: a disc standing in the x–z plane, hull of its two faces
  const circle = (y, r, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(WX + r * Math.cos(a), y, WZ + r * Math.sin(a)); });
  const wheel = solid(g);
  wheel.sil.setAttribute("d", poly(hullOf(circle(WY0, R, 48).concat(circle(WY1, R, 48)))));
  wheel.cr.setAttribute("d", poly(circle(WY1, R - 2.2, 48)));
  const spokes = mk("path", { class: "nf" }, wheel.g);
  wheel.sil.classList.add("hi");

  function hullOf(pts) { return HL.hull(pts); }

  const s = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    let d = "";
    const off = ((v % BAND) + BAND) % BAND;
    for (let x = off; x < X1 - 1; x += BAND) if (x > 1) d += seg(P(x, CY0 + 1.5, 1), P(x, CY1 - 1.5, 1)) + seg(P(x + 1.6, CY0 + 1.5, 1), P(x + 1.6, CY1 - 1.5, 1));
    bands.setAttribute("d", d);
    const a0 = -v / R;
    let sp = "";
    for (let k = 0; k < 6; k++) {
      const a = a0 + (k * Math.PI) / 3;
      sp += seg(P(WX + 2.4 * Math.cos(a), WY1, WZ + 2.4 * Math.sin(a)), P(WX + (R - 2.2) * Math.cos(a), WY1, WZ + (R - 2.2) * Math.sin(a)));
    }
    const hub = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return P(WX + 2.4 * Math.cos(a), WY1, WZ + 2.4 * Math.sin(a)); });
    spokes.setAttribute("d", sp + poly(hub));
  }

  const B = register(stage, (dt) => {
    const m = stepS(s, dt);
    draw(Math.round(s.x * 100) / 100);
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the cloth's plane, which never moves
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, 1);
    if (x < -4 || x > X1 + 4 || y < -6 || y > CY1 + 6) return null;
    return clamp(x, 0, X1);
  }
  function set(x) {
    s.t = x === null ? REST : x * 1.6;
    read.textContent = x === null ? "rest" : ((x / X1) * per).toFixed(1) + " m";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { per = v; }, destroy: bag.dispose };
}

hairline({
  name: "clothmeasurer",
  means: "A cloth measuring machine: cloth runs under the spoked wheel as the pointer moves along it, and the wheel turns to count it.",
  rules: [1, 3, 5, 8],
  range: [1, 5, 10],
  tour: [[140, 145], [200, 180], [253, 218], null],
  mount,
});
