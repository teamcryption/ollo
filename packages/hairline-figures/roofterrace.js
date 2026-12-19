/**
 * Roof terrace: the top of a town house, a boarded deck inside a parapet,
 * with a planter of shrubs, a café table, and a glazed hatch over the stair.
 * The hatch runs on two rails: its back edge follows the pointer along them
 * and opens the stairwell below. At rest it stands a little open, bright.
 * The slider is how far the hatch may open.
 *
 * The pattern: one part that follows the pointer (a spring), read on the
 * fixed plane of the rails.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 116, W = 88, T = 4, PZ = 8, ZB = -32, HX = 12, HL_ = 50, HY0 = 33, HY1 = 73, KZ = 9, REST = 13;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** A screen polygon cut to a convex one: what can be seen down the stairwell. */
function cut(pts, win) {
  let out = pts;
  const cx = win.reduce((s, p) => s + p[0], 0) / win.length, cy = win.reduce((s, p) => s + p[1], 0) / win.length;
  win.forEach((a, i) => {
    const b = win[(i + 1) % win.length], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const s = Math.sign(side([cx, cy])), src = out;
    out = [];
    src.forEach((p, j) => {
      const q = src[(j + 1) % src.length], dp = side(p) * s, dq = side(q) * s;
      if (dp >= 0) out.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
  });
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, ZB], [L, W, ZB], [L, 0, ZB], [0, W, ZB], [0, 0, PZ + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const line = (d, c = "nf lo") => mk("path", { d, class: c }, g);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the house below: its walls, a coping line, windows and the street door
  box(0, 0, L, W, ZB, PZ, 2.5, 1);
  line(seg(P(1.5, W, 2), P(L - 1.5, W, 2)) + seg(P(L, W - 1.5, 2), P(L, 1.5, 2)));
  const onY = (q) => P(q.u, W, q.v), onX = (q) => P(L, q.u, q.v);
  const win = (c, f) => { line(poly(rrect(c - 7, -22, c + 7, -5, 0.8, 2).map(f)), ""); line(seg(f({ u: c, v: -21 }), f({ u: c, v: -6 })) + seg(f({ u: c - 6, v: -12 }), f({ u: c + 6, v: -12 })) + seg(f({ u: c - 9, v: -23.6 }), f({ u: c + 9, v: -23.6 }))); };
  for (const c of [20, 58, 96]) win(c, onY);
  win(64, onX);
  line(poly(rrect(20, ZB, 36, -6, 0.8, 2).map(onX)), "");
  line(poly(rrect(22.4, ZB + 2, 33.6, -13, 0.8, 2).map(onX)) + seg(P(L, 22, -10.6), P(L, 34, -10.6)));

  // the deck, sunk inside the parapet: what the near parapets hide is left out
  const hid = PZ / 0.8165, xe = L - T - hid, ye = W - T - hid;
  line(poly(ringAt(P, rrect(T, T, L - T, W - T, 1.2, 3), PZ)), "");
  line(seg(P(T, T, 0), P(xe, T, 0)) + seg(P(T, T, 0), P(T, ye, 0)) + seg(P(T, T, 0), P(T, T, PZ - 0.6)));
  line([17, 30, 43, 56, 69].map((y) => seg(P(T, y, 0), P(xe, y, 0))).join(""));

  // the planter along the far parapet, and its shrubs
  box(12, 8, 78, 20, 0, 8, 1.4, 1);
  for (const [x, r, h] of [[20, 6.4, 11], [33, 7.4, 15], [46, 6, 10], [58, 7.2, 14], [70, 6.2, 11]]) {
    const pts = [];
    for (let i = 0; i <= 7; i++) { const t = i / 7 * Math.PI / 2; pts.push(...ringAt(P, disc(x, 14, r * Math.cos(t * 0.96)), 8 + h * Math.sin(t))); }
    line(poly(hull(pts)), "");
    line(seg(P(x, 14, 11), P(x, 14, 8 + h * 0.72)) + seg(P(x, 14, 12 + h * 0.2), P(x + 3, 14, 10 + h * 0.55)));
  }
  // the café table
  const tb = (r, z0, z1) => put(solid(g), prism(P, front, disc(96, 20, r), disc(96, 20, Math.max(0.4, r - 1)), z0, z1));
  tb(4.5, 0, 1); tb(1, 1, 10); tb(9, 10, 11.4);

  // the hatch's kerb and rails, and the stair going down inside it
  box(HX, HY0, HX + HL_, HY1, 0, KZ, 1.4, 1);
  const mouth = ringAt(P, rrect(HX + 3, HY0 + 3, HX + HL_ - 2, HY1 - 3, 0.8, 2), KZ);
  line(poly(mouth), "");
  for (let i = 0; i < 6; i++) {
    const x = HX + 3 + i * 8, z = KZ - 2 - i * 5.4, a = HY0 + 3, b = HY1 - 3;
    const tread = cut([P(x, a, z), P(x + 8, a, z), P(x + 8, b, z), P(x, b, z)], mouth);
    const riser = cut([P(x + 8, a, z), P(x + 8, b, z), P(x + 8, b, z - 5.4), P(x + 8, a, z - 5.4)], mouth);
    if (tread.length > 2) line(poly(tread), "lo");
    if (riser.length > 2) line(poly(riser), "");
  }
  line(poly(mouth), "nf");
  for (const y of [HY0, HY1 - 2.4]) { box(86, y, 88.4, y + 2.4, 0, KZ - 2, 0.5, 0.4); box(HX + HL_, y, L - T - 2, y + 2.4, KZ - 2, KZ, 0.5, 0.4); }

  // the glazed lid
  const lid = solid(g), bars = mk("path", { class: "nf" }, lid.g), glint = mk("path", { class: "nf lo" }, lid.g);
  lid.sil.classList.add("hi");
  let last = NaN;
  function drawLid(s) {
    if (s === last) return;
    last = s;
    const x0 = HX + s, x1 = x0 + HL_, z = KZ + 3.4, [r, i] = rings(x0, HY0 - 1, x1, HY1 + 1, 1.6, 1);
    put(lid, prism(P, front, r, i, KZ, z));
    const w = (HL_ - 4) / 3;
    let d = "", m = "";
    for (let k = 0; k < 3; k++) {
      const a = x0 + 2 + k * w + 1, b = a + w - 2;
      d += poly(ringAt(P, rrect(a, HY0 + 2, b, HY1 - 2, 0.8, 2), z));
      m += seg(P(a + 3, HY1 - 8, z), P(b - 3, HY1 - 18, z)) + seg(P(a + 3, HY1 - 13, z), P(b - 6, HY1 - 19.5, z));
    }
    bars.setAttribute("d", d);
    glint.setAttribute("d", m);
  }

  const slide = spring(REST);
  const B = register(stage, (dt) => { const moving = stepS(slide, dt); drawLid(slide.x); return moving; });
  bag.add(B.unregister);

  let at = null;
  function aim(p) {
    at = p;
    let s = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], KZ);
      on = x > -4 && x < L + 8 && y > 4 && y < W + 8;
      if (on) s = clamp(x - HX, 0, reach);
    }
    slide.t = s;
    read.textContent = on ? Math.round(s * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "roofterrace",
  means: "A roof terrace behind its parapet: the glazed hatch slides along its rails after the pointer and opens the stair below.",
  rules: [1, 3, 5, 6],
  range: [24, 40, 46],
  tour: [[230, 160], [118, 111], [184, 144], null],
  mount,
});
