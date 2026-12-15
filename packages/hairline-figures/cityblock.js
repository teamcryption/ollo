/**
 * City block: eleven buildings of mixed heights round the four sides of one
 * square pavement, with a planted court in the middle. Each shows its floors
 * as window rows, and its roof carries a parapet, a tank, a stair hut or a
 * pitched roof. Buildings near the pointer grow, floors appearing as they
 * rise, and the growth falls off with distance. At rest the back corner
 * tower is bright. The slider is how far they grow.
 *
 * The pattern: a field of heights under the pointer (terrain).
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const F = 6, FAV = 0;
// x0, y0, x1, y1, floors, roof: in painting order, the court after the fifth
const BS = [
  [0, 0, 30, 26, 8, "tank"], [31, 0, 63, 26, 5, "gable"], [64, 0, 100, 26, 6.5, "hut"],
  [0, 27, 26, 52, 4, "hut"], [0, 53, 26, 76, 6, "flat"],
  [74, 27, 100, 50, 4, "flat"], [74, 51, 100, 73, 2, "gable"],
  [0, 77, 32, 100, 3, "flat"], [33, 77, 56, 100, 1.5, "gable"], [57, 77, 73, 100, 2.5, "flat"], [74, 74, 100, 100, 2, "hut"],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let grow = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-9, 109, -4], [109, -9, -4], [109, 109, -4], [10, 10, 8 * F + 46]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  { const [a, i] = rings(-9, -9, 109, 109, 8, 2); put(solid(g), prism(P, front, a, i, -4, 0)); }

  function court() {
    const [lawn] = rings(31, 31, 69, 72, 5, 1);
    mk("path", { d: poly(ringAt(P, lawn, 0)), class: "nf lo" }, g);
    for (const [x, y, r] of [[38, 38, 6], [60, 42, 5], [40, 62, 5], [60, 64, 6.5]]) {
      const disc = (q, z) => ringAt(P, circ(q, 20).map((c) => ({ u: c.u + x, v: c.v + y })), z), pts = [];
      mk("path", { d: seg(P(x, y, 0), P(x, y, 6)), class: "nf" }, g);
      for (const [a, z] of [[0.55, 4], [0.95, 8], [1, 11], [0.7, 15], [0.25, 17.5]]) pts.push(...disc(r * a, z));
      mk("path", { d: poly(hull(pts)) }, g);
    }
  }

  const items = BS.map(([x0, y0, x1, y1, n, kind], k) => {
    if (k === 5) court();
    const [ring, inner] = rings(x0, y0, x1, y1, 1.2, 2), el = solid(g);
    const win = mk("path", { class: "nf lo" }, el.g), top = mk("path", {}, el.g), top2 = mk("path", { class: "nf lo" }, el.g);
    return { k, x0, y0, x1, y1, kind, ring, inner, el, win, top, top2, rest: n * F + 3, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: spring(n * F + 3), last: "" };
  });

  function draw(b, h) {
    const key = h.toFixed(2);
    if (key === b.last) return;
    b.last = key;
    const { x0, y0, x1, y1, cx, cy } = b;
    put(b.el, prism(P, front, b.ring, b.inner, 0, h));
    // one row of windows to a floor, hung from the roof, on the two faces that show
    let d = "";
    const nx = Math.max(2, Math.round((x1 - x0) / 7)), ny = Math.max(2, Math.round((y1 - y0) / 7)), ux = (x1 - x0 - 3) / nx, uy = (y1 - y0 - 3) / ny;
    for (let z = h - 4.5; z > 2.5; z -= F) {
      for (let i = 0; i < nx; i++) d += seg(P(x0 + 1.5 + (i + 0.2) * ux, y1, z), P(x0 + 1.5 + (i + 0.8) * ux, y1, z));
      for (let i = 0; i < ny; i++) d += seg(P(x1, y0 + 1.5 + (i + 0.2) * uy, z), P(x1, y0 + 1.5 + (i + 0.8) * uy, z));
    }
    b.win.setAttribute("d", d);
    if (b.kind === "gable") {
      const r = 9, A = P(x0, cy, h + r), Z = P(x1, cy, h + r);
      b.top.setAttribute("d", poly(hull([P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h), A, Z])));
      let t = seg(Z, P(x1, y1, h));
      for (let i = 1; i < 5; i++) { const x = x0 + i * (x1 - x0) / 5; t += seg(P(x, cy, h + r), P(x, y1, h)); }
      b.top2.setAttribute("d", t);
    } else if (b.kind === "hut") {
      const r = rings(x0 + 6, y0 + 5, x0 + 17, y0 + 14, 0.8, 0.8), q = prism(P, front, r[0], r[1], h, h + 6);
      b.top.setAttribute("d", q.sil); b.top2.setAttribute("d", q.crease);
    } else if (b.kind === "tank") {
      const c = (r, z) => ringAt(P, circ(r, 24).map((s) => ({ u: s.u + cx, v: s.v + cy })), h + z), leg = (u, v) => seg(P(cx + u, cy + v, h + 2), P(cx + u, cy + v, h - 1));
      b.top.setAttribute("d", poly(hull(c(6, 3).concat(c(6, 12), c(0.5, 16)))));
      b.top2.setAttribute("d", poly(c(6, 12)) + leg(5.5, -2) + leg(-2, 5.5) + leg(4.5, 4.5));
    }
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of items) { if (stepS(b.h, dt)) moving = true; draw(b, b.h.x); }
    return moving;
  });
  bag.add(B.unregister);

  /** The building whose resting roof puts the pointer nearest its middle. */
  function hit([sx, sy]) {
    let best = null, bd = 24;
    for (const b of items) { const [x, y] = unproj(C, sx, sy, b.rest), d = Math.hypot(x - b.cx, y - b.cy); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  function aim(p) {
    const on = p && hit(p);
    for (const b of items) {
      const d = on ? Math.hypot(b.cx - on.cx, b.cy - on.cy) : 0;
      b.h.t = b.rest + (on ? grow * clamp(1.12 - d / 78, 0.06, 1) : 0);
      b.el.sil.classList.toggle("hi", on ? b === on : b.k === FAV);
    }
    read.textContent = on ? Math.round((on.h.t - 3) / F) + " floors" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { grow = v; }, destroy: bag.dispose };
}

hairline({
  name: "cityblock",
  means: "A square block of mixed buildings round a planted court: the roofs near the pointer rise, and floors appear under them.",
  rules: [1, 3, 5, 9],
  range: [12, 24, 30],
  tour: [[203, 96], [262, 195], [136, 146], null],
  mount,
});
