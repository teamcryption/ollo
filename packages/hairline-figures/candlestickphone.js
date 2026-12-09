/**
 * Candlestick phone: a weighted foot, a tall stem, the transmitter housing on
 * top with its mouthpiece flaring toward the viewer, a hook arm on the side
 * and the earpiece hanging on it, its cord looping across the table. The
 * pointer's nearness to the earpiece is how far it lifts off the hook, on a
 * spring; the cord follows. At rest it sits just off the hook, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous aim with a clamped reach; the hit is on a fixed
 * plane at the earpiece's height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HY = 13, HZ = 56, LIFT = 22, REST = 2.5, REACH = 46;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a cylinder between two world points, as the hull of its end rings
function tube(P, a, b, r0, r1 = r0, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), len = Math.hypot(...d), w = d.map((x) => x / len);
  const t = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j])));
  });
  const end = ring(b, r1);
  return { sil: poly(hull(ring(a, r0).concat(end))), end: poly(ring(b, r1 * 0.72)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-17, -17, 0], [17, 17, 0], [8, 40, 0], [0, HY + 8, HZ + 8 + LIFT], [0, 0, 70], [14, 14, 64]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the weighted foot and its tapered collar
  put(solid(g), prism(P, front, circ(17, 56), circ(15.6, 56), 0, 3));
  put(solid(g), {
    sil: poly(hull(ringAt(P, circ(15, 48), 3).concat(ringAt(P, circ(5, 32), 10)))),
    crease: open(ringAt(P, run(circ(4, 32), front), 10)),
  });
  put(solid(g), prism(P, front, circ(2.4, 20), null, 10, 60));
  // the hook arm and its fork
  mk("path", { class: "sil", d: tube(P, [0, 1.5, HZ], [0, HY, HZ], 1.2).sil }, g);
  mk("path", { class: "sil", d: tube(P, [0, HY, HZ - 1], [0, HY + 1.5, HZ + 3.5], 1).sil }, g);
  const cord = mk("path", { class: "nf lo" }, g);
  // the earpiece: handle below, cup above
  const handle = mk("path", { class: "sil" }, g), cup = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf lo" }, g);
  // the transmitter housing and its flared mouthpiece, nearest the viewer
  put(solid(g), prism(P, front, circ(5.5, 32), circ(4.6, 32), 59, 68));
  const mp = tube(P, [2, 2, 64], [10, 10, 64.5], 2.8, 6.5, 32);
  mk("path", { class: "sil", d: mp.sil }, g);
  mk("path", { class: "nf lo", d: mp.end }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const l = sp.x;
    if (Math.abs(l - drawn) < 1e-3) return;
    drawn = l;
    const y = HY + 1.5 + l * 0.35, z = HZ + 1 + l;
    handle.setAttribute("d", tube(P, [0, y, z], [0, y, z - 21], 1.9, 1.6).sil);
    const c = tube(P, [0, y, z - 0.5], [0, y, z + 5], 2.6, 4.6);
    cup.setAttribute("d", c.sil);
    mouth.setAttribute("d", c.end);
    // the cord: from the handle's foot, out across the table, back to the foot of the stand
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, s = 1 - t;
      const q = [0, 1, 2].map((j) => s * s * s * [0, y, z - 21][j] + 3 * s * s * t * [2, y + 16, 8][j] + 3 * s * t * t * [10, 40, -4][j] + t * t * t * [-4, 15, 1.5][j]);
      pts.push(P(q[0], q[1], Math.max(q[2], 0.3)));
    }
    cord.setAttribute("d", open(pts));
  }
  cup.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ + 2), d = Math.hypot(x, y - HY);
      if (d > REACH) { sp.t = REST; read.textContent = "rest"; }
      else { sp.t = LIFT * clamp(1.2 - d / 32, 0.2, 1); read.textContent = Math.round(sp.t * 0.6) + " cm"; }
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  read.textContent = "rest";
  draw();
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "candlestickphone",
  means: "A candlestick telephone: the earpiece lifts off its hook as the pointer comes near, and the cord follows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 231], [185, 120], [200, 88], null],
  mount,
});
