/**
 * Invoice: a bill laid on a board, its heading, four lines and a total raised
 * as bars, and a round stamp in a press over the foot of the page. The nearer
 * the pointer comes to the stamp the lower it presses, and the lines round the
 * pointer rise. At rest the stamp waits half way up, its head bright. The
 * slider is how far along the page the rise reaches.
 *
 * The pattern: a continuous field (terrain) on the fixed plane of the sheet.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 80, L = 112, Z = 8, SX = 26, SY = 88, UP = 30, REST = 19;
// x0, y0, x1, y1, resting height
const BARS = [[8, 9, 30, 23, 8], [46, 9, 72, 13.5, 3], [54, 18, 72, 22.5, 2]]
  .concat([32, 42, 52, 62].flatMap((y, k) => [[8, y, [46, 36, 50, 40][k], y + 5, [3, 5, 4, 2][k]], [58, y, 72, y + 5, [3, 5, 4, 2][k]]]))
  .concat([[50, 78, 72, 83, 2], [46, 90, 72, 101, 7]]);
const disc = (r) => circ(r, 48).map((q) => ({ ...q, u: q.u + SX, v: q.v + SY }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-22, -6, 0], [W + 6, L + 6, 0], [W + 6, -6, 0], [-22, L + 6, 0], [8, 9, 34], [SX, SY, Z + 72]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const round = (el, r, b, z0, z1) => put(el, prism(P, front, disc(r), disc(r - b), z0, z1));

  box(-22, -6, W + 6, L + 6, 7, 1.6, 0, 5);
  box(0, 0, W, L, 2, 1, 5, Z);
  box(-18, SY - 7, -6, SY + 7, 3, 1, 5, 58);
  // the print the stamp leaves
  const ink = mk("g", {}, g);
  for (const r of [13, 10.5]) mk("path", { class: "nf lo", d: poly(ringAt(P, disc(r), Z)) }, ink);

  const bars = BARS.map(([x0, y0, x1, y1, h]) => ({ x0, y0, x1, y1, h, el: solid(g), sp: spring(h, { eps: 0.02 }), last: NaN }));
  const total = bars.pop();
  const head = solid(g), neck = solid(g), arm = solid(g), rod = solid(g), knob = solid(g), st = spring(REST, { eps: 0.02 });
  bars.push(total);
  g.append(total.el.g);
  box(-19, SY - 8, SX + 9, SY + 8, 7, 1.4, 50, 58, arm);
  let last = NaN;

  function drawBar(b) {
    const h = Math.max(0.6, b.sp.x);
    if (h === b.last) return;
    b.last = h;
    box(b.x0, b.y0, b.x1, b.y1, 1.6, 0.8, Z, Z + h, b.el);
  }
  function drawStamp() {
    const z = Z + clamp(st.x, 0, UP);
    if (z === last) return;
    last = z;
    round(head, 15, 1.4, z, z + 8);
    round(neck, 5, 1, z + 8, 50);
    round(rod, 4, 0.8, 58, z + 34);
    round(knob, 10, 2, z + 32, z + 41);
  }

  const B = register(stage, (dt) => {
    let m = stepS(st, dt);
    drawStamp();
    for (const b of bars) { if (stepS(b.sp, dt)) m = true; drawBar(b); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const d = over ? Math.hypot(over[0] - SX, over[1] - SY) : 0;
    st.t = over ? UP * clamp((d - 16) / 70, 0, 1) : REST;
    const press = over && d < 22;
    let pick = null, bd = Infinity;
    for (const b of bars) {
      const dx = over ? Math.max(b.x0 - over[0], 0, over[0] - b.x1) : 0, dy = over ? Math.abs((b.y0 + b.y1) / 2 - over[1]) : 0;
      const dd = Math.hypot(dx, dy);
      if (dd < bd) { bd = dd; pick = b; }
      b.sp.t = over ? 1.2 + 13 * clamp(1 - Math.hypot(dx * 0.4, dy) / reach, 0, 1) : b.h;
    }
    for (const b of bars) b.el.sil.classList.toggle("hi", !!over && !press && b === pick);
    knob.sil.classList.toggle("hi", !over || !!press);
    read.textContent = over ? (st.t / 5).toFixed(1) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z);
      over = x > -24 && x < W + 8 && y > -10 && y < L + 8 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "invoicepaid",
  means: "An invoice under a stamp press: the stamp comes down as the pointer nears it, and the lines near the pointer rise.",
  rules: [1, 3, 5, 9],
  range: [18, 34, 60],
  tour: [[270, 130], [230, 170], [140, 220], null],
  mount,
});
