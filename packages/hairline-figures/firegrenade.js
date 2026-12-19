/**
 * Fire grenade: a round glass bulb with a long neck and a capped mouth,
 * sitting in the cup of a wall bracket. The pointer is where it should go:
 * the bulb tips out of its cup toward it on a spring, further the further
 * the pointer is, clamped, and never back into the wall. At rest it leans a
 * little forward, the cap bright. The slider is the most tip.
 *
 * The pattern: a continuous aim (spotlights' spring, on a tilt); the hit is on
 * the cup's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 40, RB = 15, REST = [0.1, 0.16];

function frame(e) {
  let u = Math.abs(e[2]) < 0.95 ? [e[1], -e[0], 0] : [1, 0, 0];
  const n = Math.hypot(...u); u = u.map((x) => x / n);
  return [u, [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]];
}
function rod(P, a, b, r0, r1) {
  const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d), e = d.map((x) => x / n), [u, v] = frame(e);
  const ring = (c, r) => Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * Math.PI * 2;
    return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return poly(hull(ring(a, r0).concat(ring(b, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = (value * Math.PI) / 180;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-24, -27, 12], [24, -27, 12], [-24, -27, 96], [24, -27, 96], [40, 30, PZ], [-30, 30, PZ], [30, 34, PZ + 30], [0, 0, PZ + 2 * RB + 6]], 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  const [wr, wi] = rings(-24, -27, 24, -23, 3, 1);
  put(solid(g), prism(P, front, wr, wi, 12, 96));
  mk("path", { class: "nf lo", d: poly(circ(1.6, 12).map((q) => P(-16 + q.u, -23, 86 + q.v))) + poly(circ(1.6, 12).map((q) => P(16 + q.u, -23, 86 + q.v))) }, g);
  const [ar, ai] = rings(-2.5, -23, 2.5, -8, 1.2, 0.6);
  put(solid(g), prism(P, front, ar, ai, PZ - 7, PZ - 3.5));
  const bulb = mk("path", { class: "sil" }, g), band = mk("path", { class: "nf lo" }, g);
  const neck = mk("path", { class: "sil" }, g), cap = mk("path", { class: "sil hi" }, g);
  const cup = solid(g);
  put(cup, prism(P, front, circ(10.2, 40), circ(9, 40), PZ - 8, PZ - 1));
  const ax = spring(REST[0]), ay = spring(REST[1]);
  let last = "", over = null;
  const V = [Math.SQRT1_2 * 0.866, Math.SQRT1_2 * 0.866, 0.5];

  function draw() {
    const key = ax.x.toFixed(3) + "," + ay.x.toFixed(3);
    if (key === last) return;
    last = key;
    const th = Math.hypot(ax.x, ay.x), ph = Math.atan2(ay.x, ax.x);
    const e = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    const at = (s) => [e[0] * s, e[1] * s, PZ + e[2] * s];
    const c = at(RB - 5), pc = P(...c);
    bulb.setAttribute("d", poly(Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return [pc[0] + RB * S * Math.cos(t), pc[1] + RB * S * Math.sin(t)]; })));
    // a moulded rib round the bulb, its near half only
    const [u, v] = frame(e), rib = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2, q = u.map((x, j) => Math.cos(t) * x + Math.sin(t) * v[j]);
      if (q[0] * V[0] + q[1] * V[1] + q[2] * V[2] > 0) rib.push(P(...q.map((x, j) => c[j] + x * RB * 0.97 + e[j] * 3)));
    }
    band.setAttribute("d", rib.length > 1 ? "M" + rib.map((p) => p.map((n) => n.toFixed(2)).join(",")).join("L") : "");
    neck.setAttribute("d", rod(P, at(2 * RB - 9), at(2 * RB + 3), 3.6, 3.2));
    cap.setAttribute("d", rod(P, at(2 * RB + 2), at(2 * RB + 7), 4.4, 4));
  }

  const B = register(stage, (dt) => { const a = stepS(ax, dt), b = stepS(ay, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    ax.t = x; ay.t = y;
    read.textContent = over ? `${Math.round((Math.hypot(x, y) * 180) / Math.PI)}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PZ), r = Math.hypot(x, y);
      if (r > 110 || r < 2) over = null;
      else {
        const th = MAX * Math.min(1, r / 50);
        over = [(th * x) / r, Math.max(-0.12, (th * y) / r)];
      }
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { MAX = (v * Math.PI) / 180; }, destroy: bag.dispose };
}

hairline({
  name: "firegrenade",
  means: "A glass fire grenade in its wall bracket: the bulb tips out of its cup toward the pointer, clamped, never into the wall.",
  rules: [1, 3, 5, 8],
  range: [15, 30, 40],
  tour: [[219, 279], [308, 254], [90, 224], null],
  mount,
});
