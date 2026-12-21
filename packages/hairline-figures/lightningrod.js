/**
 * Lightning rod: a gabled house with a chimney, a door and windows, a rod
 * standing on the end of its ridge and a cable running down the gable wall
 * to an earth pit. As the pointer nears the rod a bolt reaches down from the
 * sky; close enough, it strikes and the rod and cable light. At rest the
 * rod's tip is the bright dot. The slider is how far the rod's pull reaches.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, rings, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XW = 60, YW = 36, ZW = 30, ZR = 52, YC = 18, RX = 61.5, TIP = 68;
const BOLT = [[RX, YC, 128], [52, 28, 116], [68, 10, 104], [56, 24, 92], [66, 14, 82], [RX, YC, TIP]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reachPx = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-12, -12, -4], [92, 52, -4], [92, -12, -4], [-12, 52, -4], [RX, YC, 128]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-12, -12, 92, 52, -4, 0, 4, 1.4);
  box(68, 14, 77, 23, 0, 1.6, 1.2, 0.6);
  box(0, 0, XW, YW, 0, ZW, 1.5, 1);
  const face = (pts) => poly(pts.map((p) => P(...p)));
  mk("path", { class: "nf lo", d:
    face([[38, YW, 0], [48, YW, 0], [48, YW, 19], [38, YW, 19]]) + face([[10, YW, 12], [22, YW, 12], [22, YW, 22], [10, YW, 22]]) +
    face([[XW, 23, 11], [XW, 31, 11], [XW, 31, 21], [XW, 23, 21]]) + face([[XW, 5, 11], [XW, 12, 11], [XW, 12, 21], [XW, 5, 21]]) }, g);
  // the roof: eaves ring at the wall top, a thin ridge ring above, hulled
  const foot = rrect(-3, -4, XW + 3, YW + 4, 1.2, 4), top = rrect(-3, YC - 0.6, XW + 3, YC + 0.6, 0.5, 4);
  const roof = solid(g);
  put(roof, { sil: poly(hull(ringAt(P, foot, ZW).concat(ringAt(P, top, ZR)))), crease: open([P(-3, YC, ZR), P(XW + 3, YC, ZR)]) + open([P(XW + 3, YC, ZR), P(XW + 3, YW + 4, ZW)]) });
  const rz = (y) => ZW + (ZR - ZW) * (1 - Math.abs(y - YC) / (YC + 4));
  box(14, 23, 21, 29, rz(29), ZR + 7, 1, 0.6);
  // the conductor: rod on the ridge end, cable down the gable wall to the pit
  const cond = mk("path", { class: "nf", d: open([P(RX, YC, TIP), P(RX, YC, ZR), P(RX, YC, 1), P(RX + 2, YC, 0), P(72.5, YC, 0.8)]) }, g);
  const clips = [ZW - 2, 18, 6].map((z) => { const d = mk("circle", { class: "dot off", r: 1.6 }, g); const p = P(RX, YC, z); d.setAttribute("cx", p[0]); d.setAttribute("cy", p[1]); return d; });
  const tipP = P(RX, YC, TIP), tip = mk("circle", { class: "dot", r: 2.4, cx: tipP[0], cy: tipP[1] }, g);
  const bolt = mk("path", { class: "nf hi", d: "" }, g);
  const pts = BOLT.map((p) => P(...p)), segL = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segL.reduce((a, b) => a + b, 0);
  const reach = spring(0);
  let lastR = NaN;

  function draw(r) {
    if (Math.abs(r - lastR) < 0.002) return;
    lastR = r;
    if (r < 0.02) { bolt.setAttribute("d", ""); return; }
    let left = r * total; const out = [pts[0]];
    for (let i = 0; i < segL.length && left > 0; i++) {
      const f = Math.min(1, left / segL[i]); left -= segL[i];
      out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]);
    }
    bolt.setAttribute("d", open(out));
  }

  const B = register(stage, (dt) => { const m = stepS(reach, dt); draw(reach.x); return m; });
  bag.add(B.unregister);

  // the hit: distance on screen from the rod's fixed tip, never from the bolt
  let shown = "";
  function aim(p) {
    let t = 0;
    if (p) {
      const d = Math.hypot(p[0] - tipP[0], p[1] - tipP[1]);
      t = clamp(1 - d / reachPx, 0, 1);
      if (t > 0.7) t = 1;
    }
    reach.t = t;
    const struck = t >= 1, key = p ? (struck ? "s" : "a") + Math.round(t * 30) : "rest";
    if (key !== shown) {
      shown = key;
      cond.classList.toggle("hi", struck);
      tip.setAttribute("class", p ? (struck ? "dot" : "dot m") : "dot");
      read.textContent = p ? Math.round(5 + t * 25) + " kA" : "rest";
    }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reachPx = v; }, destroy: bag.dispose };
}

hairline({
  name: "lightningrod",
  means: "A house with a lightning rod: as the pointer nears the rod a bolt reaches down, and close enough it strikes and the cable lights.",
  rules: [1, 3, 4, 8],
  range: [60, 120, 180],
  tour: [[300, 60], [262, 108], [232, 137], null],
  mount,
});
