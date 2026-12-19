/**
 * Flyball governor: a spindle on a geared base, two arms hinged at its top
 * with a heavy ball on each, and a sleeve on the spindle tied to the arms by
 * two links. The nearer the pointer comes, the faster it turns: the balls
 * swing outward and the sleeve rises. At rest the balls hang low and the
 * sleeve is bright. The slider is the reach.
 *
 * The pattern: a continuous swing (a spring on one number); the hit is on a
 * fixed plane at the sleeve's height.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, seg, unproj, spring, stepS, r2, rad, lerp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 74, L = 36, BR = 7, A0 = 24, A1 = 64, REST = 0.12;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = value;
  const C = Cam(45, 0.5, 2.8);
  const sx = L * Math.sin(rad(A1)) + BR;
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [0, 0, H + 8], [-sx, 0, H - L * Math.cos(rad(A1))], [sx, 0, H - L * Math.cos(rad(A1))], [-20, 0, H - L], [20, 0, H - L]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 26, 48), disc(0, 0, 24, 48), 0, 5));
  put(solid(g), prism(P, front, disc(0, 0, 14, 40), disc(0, 0, 12.6, 40), 5, 12));
  const ballL = mk("path", { class: "sil" }, g);
  const arms = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 2.4), disc(0, 0, 1.6), 12, H + 2));
  put(solid(g), prism(P, front, disc(0, 0, 4.5), disc(0, 0, 3.3), H + 2, H + 7));
  const sleeve = solid(g);
  const armsN = mk("path", { class: "nf" }, g);
  const ballR = mk("path", { class: "sil" }, g);

  function ball(cx, cz) {
    const pts = [];
    for (let i = -4; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, disc(cx, 0, BR * Math.cos(t) + 0.01, 20), cz + BR * Math.sin(t))); }
    return poly(hull(pts));
  }

  const sp = spring(REST);
  let over = null, last = NaN;
  function draw() {
    const t = r2(sp.x);
    if (t === last) return;
    last = t;
    const a = rad(lerp(A0, A1, t)), s = Math.sin(a), c = Math.cos(a), zs = H - L * c;
    const bx = (L + BR) * s, bz = H - (L + BR) * c;
    ballL.setAttribute("d", ball(-bx, bz));
    ballR.setAttribute("d", ball(bx, bz));
    const mid = (k) => P(k * (L / 2) * s, 0, H - (L / 2) * c), end = (k) => P(k * L * s, 0, H - L * c);
    arms.setAttribute("d", seg(P(0, 0, H), end(-1)) + seg(mid(-1), P(0, 0, zs)));
    armsN.setAttribute("d", seg(P(0, 0, H), end(1)) + seg(mid(1), P(0, 0, zs)));
    put(sleeve, prism(P, front, disc(0, 0, 5), disc(0, 0, 3.8), zs - 4, zs + 3));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    sleeve.sil.classList.toggle("hi", over == null);
    ballL.classList.toggle("hi", over != null);
    ballR.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(lerp(60, 240, over)) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 46), d = Math.hypot(x, y);
      over = d > R ? null : clamp(1.2 - d / R, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { R = v; }, destroy: bag.dispose };
}

hairline({
  name: "flyballgovernor",
  means: "A flyball governor on its base: the balls swing outward and the sleeve rises as the pointer comes closer.",
  rules: [1, 3, 5, 8],
  range: [50, 80, 110],
  tour: [[160, 150], [200, 128], [240, 165], null],
  mount,
});
