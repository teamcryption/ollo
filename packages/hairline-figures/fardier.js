/**
 * Steam fardier: Cugnot's three-wheeled steam wagon, two tall rear wheels, a
 * long frame with a seat, a single front wheel, two cylinders and the round
 * boiler hung at the nose. The pointer is where to drive: the front wheel
 * steers toward it on a spring, and the two pistons pump as it turns. At rest
 * the wheel is a little turned, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous aim (terrain's spring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 70, FR = 13, RR = 16, MAXS = 35, REST = 12, REACH = 140, CX = 80;
const rad = Math.PI / 180;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

// a wheel standing on the ground, its plane heading a: the hull of two rims, and the near face's rim, hub and spokes
function wheel(P, cx, cy, r, a, w) {
  const ca = Math.cos(a), sa = Math.sin(a), f = (ca - sa > 0 ? 1 : -1) * w;
  const pt = (k, rr, t) => P(cx + rr * Math.cos(t) * ca - k * sa, cy + rr * Math.cos(t) * sa + k * ca, r + rr * Math.sin(t));
  const ring = (k, rr) => Array.from({ length: 36 }, (_, i) => pt(k, rr, (i / 36) * Math.PI * 2));
  let crease = poly(ring(f, r - 2.4)) + poly(ring(f, 2.4));
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.3; crease += seg(pt(f, 2.4, t), pt(f, r - 2.4, t)); }
  return { sil: poly(hull(ring(-w, r).concat(ring(w, r)))), crease };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-16, -22, 32], [-16, 22, 32], [16, 22, 0], [16, -22, 0], [112, 0, 0], [100, 0, 56], [CX, 9, 60], [CX, -9, 60], [88, 9, 30], [88, -9, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), wheel(P, 0, -20, RR, 0, 2));
  let [r, i] = rings(-6, -15, 8, 15, 3, 1.2);
  put(solid(g), prism(P, front, r, i, 12, 26));
  const fw = solid(g);
  fw.sil.classList.add("hi");
  [r, i] = rings(-10, -9, 88, 9, 4, 1.4);
  put(solid(g), prism(P, front, r, i, 26, 30));
  [r, i] = rings(12, -9, 16, 9, 1.5, 0.6);
  put(solid(g), prism(P, front, r, i, 30, 46));
  [r, i] = rings(16, -9, 32, 9, 3, 1.2);
  put(solid(g), prism(P, front, r, i, 30, 35));
  // the two cylinders, each with its piston rod and crosshead
  const cyls = [-7, 7].map((y) => {
    put(solid(g), prism(P, front, disc(CX, y, 3.6, 24), disc(CX, y, 2.6, 24), 30, 46));
    return { y, rod: mk("path", { class: "nf sil" }, g), cap: solid(g) };
  });
  // the boiler: a drum, its dome and the chimney
  put(solid(g), prism(P, front, disc(100, 0, 12, 40), null, 6, 30));
  const dome = [];
  for (let k = 0; k <= 6; k++) { const t = (k / 6) * (Math.PI / 2); dome.push(...ringAt(P, disc(100, 0, 12 * Math.cos(t), 32), 30 + 9 * Math.sin(t))); }
  put(solid(g), { sil: poly(hull(dome)), crease: "" });
  put(solid(g), prism(P, front, disc(100, 0, 2.4), disc(100, 0, 1.6), 38, 56));
  put(solid(g), wheel(P, 0, 20, RR, 0, 2));

  const st = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(st.x - drawn) < 0.05) return;
    drawn = st.x;
    const a = st.x * rad;
    put(fw, wheel(P, FX, 0, FR, a, 2));
    cyls.forEach((c, k) => {
      const p = 4 + 4 * Math.sin(6 * a + k * Math.PI);
      c.rod.setAttribute("d", seg(P(CX, c.y, 46), P(CX, c.y, 49 + p)));
      put(c.cap, prism(P, front, disc(CX, c.y, 1.9, 16), null, 49 + p, 51 + p));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(st, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { st.t = REST; read.textContent = "rest"; }
    else {
      st.t = clamp(Math.atan2(p[1], Math.max(p[0] - FX, 25)) / rad, -MAXS, MAXS);
      read.textContent = Math.round(st.t) + "°";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.hypot(x - 50, y) > REACH ? null : [x, y]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { st.k = 100 * v; st.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fardier",
  means: "A steam fardier: the front wheel steers toward the pointer, and the two pistons pump as it turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[249, 172], [290, 200], [230, 150], null],
  mount,
});
