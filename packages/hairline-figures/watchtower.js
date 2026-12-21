/**
 * Watchtower: a braced four-leg tower with a windowed cabin and a hipped
 * roof on a round yard. A searchlight on the cabin's front corner aims where
 * the pointer is: the can turns, its dashed beam swings, and the bright spot
 * follows across the yard on a spring. At rest it lights a patch to the
 * right. The slider is how quickly the light follows.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, rrect, ringAt, run, open, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GR = 74, GC = [30, 30], LC = [21, 21, 70], LEN = 12, RB = 3.5, RF = 5.5, REST = [72, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.48);
  fit(C, [[GC[0] - GR, GC[1] - GR, -5], [GC[0] + GR, GC[1] + GR, -5], [GC[0] + GR, GC[1] - GR, -5], [GC[0] - GR, GC[1] + GR, -5], [0, 0, 106]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const el = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  const taper = (foot, top, z0, z1, b) => {
    const el = solid(g), inner = top.map((q) => ({ ...q, u: q.u - Math.sign(q.u) * b, v: q.v - Math.sign(q.v) * b }));
    put(el, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) });
    return el;
  };
  const yard = circ(GR, 72).map((q) => ({ ...q, u: q.u + GC[0], v: q.v + GC[1] }));
  const yi = circ(GR - 2, 72).map((q) => ({ ...q, u: q.u + GC[0], v: q.v + GC[1] }));
  put(solid(g), prism(P, front, yard, yi, -5, 0));
  const spotEl = mk("path", { class: "nf hi" }, g);
  // legs, far to near, splayed; braces on the two faces that show
  const LEG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sy] of LEG) {
    const f = rrect(sx * 17 - 2, sy * 17 - 2, sx * 17 + 2, sy * 17 + 2, 1, 4), t = rrect(sx * 12 - 1.5, sy * 12 - 1.5, sx * 12 + 1.5, sy * 12 + 1.5, 1, 4);
    taper(f, t, 0, 62, 0.4);
    if (sx === 1 && sy === -1) {
      const br = mk("path", { class: "nf lo" }, g);
      const L = (x, y, z) => P(x, y, z);
      br.setAttribute("d", seg(L(17, -16, 4), L(15, 14, 30)) + seg(L(17, 16, 4), L(15, -14, 30)) + seg(L(15, -14, 34), L(13, 12, 58)) + seg(L(15, 14, 34), L(13, -12, 58))
        + seg(L(-16, 17, 4), L(14, 15, 30)) + seg(L(16, 17, 4), L(-14, 15, 30)) + seg(L(-14, 15, 34), L(12, 13, 58)) + seg(L(14, 15, 34), L(-12, 13, 58)));
    }
  }
  box(-20, -20, 20, 20, 62, 65, 1.5, 0.8);
  box(-15, -15, 15, 15, 65, 84, 1.5, 0.8);
  const win = mk("path", { class: "nf lo" }, g);
  let wd = "";
  for (const a of [-10, 1]) {
    wd += poly([P(a, 15, 71), P(a + 9, 15, 71), P(a + 9, 15, 81), P(a, 15, 81)]) + poly([P(15, a, 71), P(15, a + 9, 71), P(15, a + 9, 81), P(15, a, 81)]);
  }
  win.setAttribute("d", wd);
  taper(rrect(-20, -20, 20, 20, 2, 4), rrect(-2, -2, 2, 2, 1, 4), 84, 100, 0.5);
  const beam = mk("path", { class: "nf dash" }, g);
  box(LC[0] - 1, LC[1] - 1, LC[0] + 1, LC[1] + 1, 65, LC[2] - 3, 0.5, 0.2);
  const body = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);
  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const tx = spring(REST[0], sp), ty = spring(REST[1], sp);
  let last = "", over = null;

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const [cx, cy, cz] = LC;
    let d = [tx.x - cx, ty.x - cy, -cz]; const n = Math.hypot(...d); d = d.map((x) => x / n);
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, r) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, q = (j) => LC[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    const back = ring(-LEN / 2, RB), lr = ring(LEN / 2, RF);
    body.setAttribute("d", poly(hull(back.concat(lr))));
    lens.setAttribute("d", poly(lr));
    const spot = circ(11, 40).map((q) => P(tx.x + q.u, ty.x + q.v, 0.2));
    spotEl.setAttribute("d", poly(spot));
    const o = P(cx + d[0] * LEN / 2, cy + d[1] * LEN / 2, cz + d[2] * LEN / 2);
    beam.setAttribute("d", [0, 10, 20, 30].map((i) => seg(o, spot[i])).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    const deg = (Math.round(Math.atan2(y - LC[1], x - LC[0]) * 180 / Math.PI) + 360) % 360;
    read.textContent = over ? `${deg}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let [x, y] = unproj(C, p[0], p[1], 0);
      const dx = x - GC[0], dy = y - GC[1], r = Math.hypot(dx, dy);
      if (r > GR + 30) { over = null; return retarget(); }
      const k = Math.min(1, (GR - 12) / r); x = GC[0] + dx * k; y = GC[1] + dy * k;
      if (x + y < 44) { const s = (44 - x - y) / 2; x += s; y += s; }
      over = [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "watchtower",
  means: "A braced watchtower with a cabin and roof: its searchlight swings to aim where the pointer is, the spot sweeping the yard.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[137, 223], [250, 240], [205, 268], null],
  mount,
});
