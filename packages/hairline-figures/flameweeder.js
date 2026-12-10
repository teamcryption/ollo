/**
 * Flame weeder: a hand-held weeding torch, a gas cartridge on top, a valve
 * collar at the grip, a long wand and a flared bell at its foot, with the
 * flame coming out of the bell. The grip stays where the hand is; the pointer
 * is the weed: the wand tips to aim at it, and the flame grows the nearer the
 * pointer is to the weeder. At rest the wand hangs aside on a pilot flame and
 * the valve is bright. The slider is the flame's size.
 *
 * The pattern: a continuous aim (spotlights' rotated hull); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const G = [-14, -14, 80], R0 = 46, R1 = 62, REST = [22, -40];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let size = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[G[0] - R1, G[1] - R1, 0], [G[0] + R1, G[1] + R1, 0], [G[0] + R1, G[1] - R1, 0], [G[0] - R1, G[1] + R1, 0], [G[0] - 10, G[1] - 10, G[2] + 30]], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "dash nf", d: poly(circ(R1, 64).map((q) => P(G[0] + q.u, G[1] + q.v, 0))) }, g);
  const spot = mk("path", { class: "nf lo" }, g);
  const pg = mk("g", {}, g);
  const names = ["can", "valve", "wand", "bell", "flame"];
  const el = {};
  for (const n of names) el[n] = mk("path", { class: "sil" }, pg);
  const neck = mk("path", { class: "nf lo" }, pg);
  const tx = spring(REST[0]), ty = spring(REST[1]), str = spring(0.25);
  let last = "", fwd = null, over = false;

  /** a tube along d from a to b, radius ra at a and rb at b, as one hull */
  function tube(a, b, ra, rb, d, u, v, mid) {
    const ring = (c, r) => Array.from({ length: 22 }, (_, i) => {
      const t = (i / 22) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    const pts = ring(a, ra).concat(ring(b, rb), mid ? ring(mid[0], mid[1]) : []);
    return { d: poly(hull(pts)), lip: ring(b, rb) };
  }
  const at = (d, s) => G.map((g0, j) => g0 + d[j] * s);

  function draw() {
    const key = [tx.x, ty.x, str.x, size].map((x) => x.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const T = [tx.x, ty.x, 0], dv = T.map((t, j) => t - G[j]), n = Math.hypot(...dv), d = dv.map((x) => x / n);
    let u = [d[1], -d[0], 0];
    const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const fl = (8 + 16 * str.x) * size;
    el.can.setAttribute("d", tube(at(d, -32), at(d, -5), 8, 8, d, u, v).d);
    neck.setAttribute("d", poly(tube(at(d, -32), at(d, -9), 8, 7.5, d, u, v).lip));
    el.valve.setAttribute("d", tube(at(d, -5), at(d, 7), 4.5, 4.5, d, u, v).d);
    el.wand.setAttribute("d", tube(at(d, 7), at(d, 56), 2, 2, d, u, v).d);
    el.bell.setAttribute("d", tube(at(d, 55), at(d, 66), 3, 7.5, d, u, v).d);
    el.flame.setAttribute("d", tube(at(d, 66), at(d, 66 + fl), 5.5, 0.6, d, u, v, [at(d, 66 + fl * 0.3), 8]).d);
    spot.setAttribute("d", poly(circ(5 + 6 * str.x, 28).map((q) => P(tx.x + q.u, ty.x + q.v, 0))));
    const f = 0.61 * (d[0] + d[1]) + 0.5 * d[2] > 0;
    if (f !== fwd) { fwd = f; const order = ["can", "valve", "wand", "bell", "flame"]; (f ? order : order.reverse()).forEach((k) => { pg.appendChild(el[k]); if (k === "can") pg.appendChild(neck); }); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const sp of [tx, ty, str]) m = stepS(sp, dt) || m;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - G[0], dy = y - G[1], r = Math.hypot(dx, dy) || 1;
      if (r < 110) {
        over = true;
        const k = clamp(r, R0, R1) / r;
        tx.t = G[0] + dx * k; ty.t = G[1] + dy * k;
        str.t = clamp(1.25 - r / 100, 0.31, 1);
      }
    }
    if (!over) { tx.t = REST[0]; ty.t = REST[1]; str.t = 0.25; }
    el.valve.classList.toggle("hi", !over);
    el.flame.classList.toggle("hi", over);
    read.textContent = over ? Math.round(500 + 700 * str.t) + "°C" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { size = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "flameweeder",
  means: "A hand-held flame weeder: the wand tips to aim at the pointer, and the flame grows the nearer the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.7, 0.85, 1],
  tour: [[200, 277], [117, 189], [283, 258], null],
  mount,
});
