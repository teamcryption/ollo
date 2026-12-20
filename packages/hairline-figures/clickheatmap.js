/**
 * Click heatmap: a web page lying flat, its browser bar at the far edge, and
 * every block of it, menu, hero, cards, buttons, footer, standing as a
 * column as tall as the clicks it gets. The columns round the pointer rise,
 * the one under it tallest and bright. At rest the call-to-action stands out,
 * bright, over a low, uneven page. The slider is the reach.
 *
 * The pattern: a continuous field (terrain) over uneven blocks; each block is
 * tested on the plane of its own resting top.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 100, Y1 = 124, UP = 46;
// the page, in rows from the far edge: x0, y0, x1, y1, corner, rest height, lines [x0, y0, x1, y1] on the top
const BLK = [
  [5, 17, 25, 25, 3.5, 7, []], [52, 17, 64, 25, 2.5, 3, []], [67, 17, 79, 25, 2.5, 9, []], [82, 17, 95, 25, 2.5, 5, []],
  [5, 30, 59, 59, 3, 9, [[11, 38, 45, 38], [11, 44, 36, 44], [11, 51, 22, 51]]],
  [64, 30, 95, 37, 2, 6, []], [64, 41, 88, 46, 2, 3, []], [64, 50, 95, 59, 4.5, 24, [[73, 54.5, 86, 54.5]]],
  [5, 64, 32, 91, 3, 5, [[10, 82, 27, 82], [10, 86, 20, 86]]], [36, 64, 63, 91, 3, 13, [[41, 82, 58, 82], [41, 86, 51, 86]]], [67, 64, 95, 91, 3, 7, [[72, 82, 90, 82], [72, 86, 82, 86]]],
  [5, 96, 48, 101, 2, 3, []], [56, 96, 95, 107, 3, 10, [[61, 101.5, 76, 101.5]]], [5, 104, 36, 109, 2, 2, []],
  [5, 113, 95, 119, 2, 3, []],
];
const FAV = 7;
const falloff = (u) => (u <= 0.4 ? 1 - (u / 0.4) * 0.45 : u <= 1 ? 0.55 - ((u - 0.4) / 0.6) * 0.5 : 0.05);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null, act = -1;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, -5], [X1, Y1, -5], [X1, 0, -5], [0, Y1, -5], [20, 20, UP + 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  block(0, 0, X1, Y1, 6, 1.6, -5, 0);
  // the browser bar, its three buttons and the address field
  block(2, 2, X1 - 2, 13, 4, 1.1, 0, 4);
  for (const x of [9, 16, 23]) { const at = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + 7.5 })); put(solid(g), prism(P, front, at(2.4), at(1.6), 4, 5.5)); }
  block(32, 4.5, 92, 10.5, 3, 0.8, 4, 5.5);

  const cols = BLK.map((b, k) => {
    const [ring, inner] = rings(b[0], b[1], b[2], b[3], b[4], 1), el = solid(g);
    return { k, b, ring, inner, el, marks: mk("path", { class: "nf lo" }, el.g), cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, s: spring(b[5], { eps: 0.02 }), last: NaN };
  });
  function draw(c) {
    const h = Math.max(1, c.s.x);
    if (h === c.last) return;
    c.last = h;
    put(c.el, prism(P, front, c.ring, c.inner, 0, h));
    c.marks.setAttribute("d", c.b[6].map((l) => seg(P(l[0], l[1], h), P(l[2], l[3], h))).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const c of cols) { if (stepS(c.s, dt)) m = true; draw(c); } return m; });
  bag.add(B.unregister);

  const gap = (c, x, y) => Math.hypot(x - clamp(x, c.b[0], c.b[2]), y - clamp(y, c.b[1], c.b[3]));
  /** The nearest column the pointer is on, each on its own resting top; else the block nearest it on the page. */
  function hit([sx, sy]) {
    for (let k = cols.length - 1; k >= 0; k--) { const q = unproj(C, sx, sy, cols[k].b[5]); if (gap(cols[k], ...q) < 0.5) return [k, q]; }
    const q = unproj(C, sx, sy, 3);
    if (q[0] < -3 || q[0] > X1 + 3 || q[1] < -3 || q[1] > Y1 + 3) return null;
    return [cols.reduce((a, c) => (gap(c, ...q) < gap(cols[a], ...q) ? c.k : a), 0), q];
  }
  function retarget() {
    act = over ? over[0] : -1;
    for (const c of cols) {
      const d = over ? (gap(c, ...over[1]) * 0.6 + Math.hypot(c.cx - over[1][0], c.cy - over[1][1]) * 0.4) / reach : 0;
      const big = c.k === 4 ? 0.75 : c.b[3] - c.b[1] < 7 && c.k > 10 ? 0.45 : 1; // the hero and the thin rows in front stay lower
      c.s.t = !over ? c.b[5] : (c.k === act ? UP : 2 + (UP - 10) * falloff(d)) * big;
      c.el.sil.classList.toggle("hi", c.k === (over ? act : FAV));
    }
    read.textContent = over ? Math.round(120 + cols[act].b[5] * 41) + " clicks" : "rest";
    B.wake();
  }
  retarget();
  bag.add(pointer(stage, { move: (p) => { over = hit(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "clickheatmap",
  means: "A web page lying flat, its blocks standing as columns of clicks: those round the pointer rise, the one under it tallest.",
  rules: [1, 3, 5, 9],
  range: [30, 55, 85],
  tour: [[138, 174], [200, 126], [203, 227], null],
  mount,
});
