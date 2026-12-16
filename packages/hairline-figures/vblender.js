/**
 * V-blender: a V-shaped shell of two capped round legs joined at the apex,
 * hung on a horizontal axle between two pedestals on a base. The pointer to
 * either side tumbles the shell over toward it, further the further out it
 * is. At rest the V leans a little and its left leg is bright. The slider is
 * how far it can tumble.
 *
 * The pattern: one spring on an angle, from the pointer on a fixed plane; the
 * legs swap paint order by depth as they turn.
 */
const { Cam, clamp, fit, hull, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid, facing } = HL;

const H = 70, R = 11, APEX = [0, -20], ENDS = [[-38, 30], [38, 30]], VW = [0.612, 0.612, 0.5], REST = 12, D = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = 150 * value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-34, -56, 0], [34, 56, 0], [34, -56, 0], [-34, 56, 0], [0, -60, H + 60], [0, 60, H + 60]], 200, 166);
  const P = proj(C), front = facing(C);
  /** a round leg from a to b (world points), capped at b */
  function leg(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    const u = [1, 0, 0], v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (c, rr) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    const cap = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2] > 0;
    return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: cap ? poly(ring(b, r - 3)) : "" };
  }
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-34, -24, 34, 24, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  const ped = (x) => { const [r, i] = rings(x - 5, -9, x + 5, 9, 4, 1.4); put(solid(g), prism(P, front, r, i, 7, H + 8)); };
  ped(-26);
  const [ar, ai] = rings(-21, -3, -10, 3, 2.5, 0.8);
  put(solid(g), prism(P, front, ar, ai, H - 3, H + 3));
  const shell = mk("g", {}, g);
  const legs = [solid(shell), solid(shell)];
  const [nr, ni] = rings(10, -3, 21, 3, 2.5, 0.8);
  put(solid(g), prism(P, front, nr, ni, H - 3, H + 3));
  ped(26);
  const th = spring(REST);
  let last = NaN, hiLeg = 0;

  function draw() {
    if (Math.abs(th.x - last) < 0.01) return;
    last = th.x;
    const c = Math.cos(th.x * D), s = Math.sin(th.x * D), W = ([y, z]) => [0, y * c - z * s, H + y * s + z * c];
    const a = W(APEX), depth = [];
    ENDS.forEach((e, k) => { const b = W(e); put(legs[k], leg(a, b, R)); depth[k] = b[1] * VW[1] + b[2] * VW[2]; });
    if (depth[0] > depth[1]) legs[1].g.after(legs[0].g); else legs[0].g.after(legs[1].g);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    th.t = over === null ? REST : -clamp(over / 48, -1, 1) * most;
    hiLeg = over === null ? 0 : over < 0 ? 0 : 1;
    legs.forEach((l, k) => l.sil.classList.toggle("hi", k === hiLeg));
    read.textContent = over === null ? "rest" : Math.round(Math.abs(th.t)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), [u, v] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 44 && Math.abs(y) < 66 ? y : Math.abs(u) < 40 && Math.abs(v) < 60 ? v : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { most = 150 * v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "vblender",
  means: "A V-blender: the V-shaped shell tumbles over on its axle toward whichever side the pointer is on.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[142, 175], [258, 135], [200, 150], null],
  mount,
});
