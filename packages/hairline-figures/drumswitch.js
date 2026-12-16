/**
 * Drum switch: a reversing drum controller, a rounded housing on a foot plate
 * with a hub across its lid and a lever standing from the hub, ball on its
 * tip. The pointer is which way the motor should run: the lever throws
 * forward or reverse toward it on a spring, further the further the pointer
 * is. At rest it leans a little forward, bright. The slider is how quickly.
 *
 * The pattern: a continuous lean (a spring on an angle); the hit is a screen
 * offset from the hub's rest point, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, spring, stepS, clamp,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 44, HUB = H + 5, LEN = 44, MAX = 0.8, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const ext = [[-28, -24, 0], [28, 24, 0], [-28, 24, 0], [28, -24, 0]];
  for (const s of [-1, 1]) ext.push([0, s * LEN * Math.sin(MAX), HUB + LEN * Math.cos(MAX) + 6], [0, 0, HUB + LEN + 6]);
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  /** A round bar from a to b: the hull of its two end rings. */
  const ring = (c, u, v, r) => Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    return P(c[0] + r * (Math.cos(t) * u[0] + Math.sin(t) * v[0]), c[1] + r * (Math.cos(t) * u[1] + Math.sin(t) * v[1]), c[2] + r * (Math.cos(t) * u[2] + Math.sin(t) * v[2]));
  });
  const [fr, fi] = rings(-28, -24, 28, 24, 6, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [hr, hi] = rings(-20, -16, 20, 16, 7, 1.8);
  put(solid(g), prism(P, front, hr, hi, 3, H));
  for (const s of [-1, 1]) place(flatDot(g, C, 1.2, "dot off"), P(0, s * 12, H));
  // the hub lies along x; the lever is painted before it when it leans back
  const hubA = ring([-12, 0, HUB], [0, 1, 0], [0, 0, 1], 5), hubB = ring([12, 0, HUB], [0, 1, 0], [0, 0, 1], 5);
  const hub = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(hubA.concat(hubB))) }, hub);
  mk("path", { class: "lo", d: poly(hubB) }, hub);
  const lever = mk("g", {}, g);
  const rod = mk("path", { class: "sil" }, lever), ball = mk("path", { class: "sil" }, lever);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, behind = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const d = [0, Math.sin(a), Math.cos(a)], u = [1, 0, 0], v = [0, d[2], -d[1]];
    const tip = [0, LEN * d[1], HUB + LEN * d[2]];
    rod.setAttribute("d", poly(hull(ring([0, 0, HUB], u, v, 2.2).concat(ring(tip, u, v, 2.2)))));
    const [bx, by] = P(...tip), br = 5.5 * C.S;
    ball.setAttribute("d", poly(Array.from({ length: 32 }, (_, i) => [bx + br * Math.cos((i / 32) * Math.PI * 2), by + br * Math.sin((i / 32) * Math.PI * 2)])));
    const b = a < 0;
    if (b !== behind) { behind = b; if (b) hub.before(lever); else hub.after(lever); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = P(0, 0, HUB), Y = P(0, 1, HUB), yx = Y[0] - O[0], yy = Y[1] - O[1], yl = yx * yx + yy * yy;
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    rod.classList.add("hi");
    ball.classList.add("hi");
    const deg = Math.round((sp.t * 180) / Math.PI);
    read.textContent = over === null ? "rest" : (deg >= 0 ? "+" : "−") + Math.abs(deg) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - O[0], dy = p[1] - O[1], s = (dx * yx + dy * yy) / yl;
      over = Math.hypot(dx, dy) > 190 ? null : clamp(s / 50, -1, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "drumswitch",
  means: "A reversing drum switch: the lever throws forward or reverse toward the pointer, further the further it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[134, 97], [283, 60], [117, 167], null],
  mount,
});
