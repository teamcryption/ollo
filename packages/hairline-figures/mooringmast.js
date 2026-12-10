/**
 * Mooring mast: an airship mast, a tapering tower on a plinth with a gallery
 * at its head and a swivelling nose cup above it. The pointer is where the
 * airship's nose lies: the cup turns on its swivel to face it, on a spring.
 * At rest the cup faces a little off the viewer, bright. The slider is how
 * quickly the cup follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 96, HZ = 110, REST = rad(150);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function tube(P, c, d, a, b, ra, rb, n = 24) {
  const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
  const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const B = ring(b, rb);
  return { sil: poly(hull(ring(a, ra).concat(B))), end: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-18, -18, 0], [18, 18, 0], [18, -18, 0], [-18, 18, 0], [-12, -12, HZ + 10], [16, 16, HZ - 10], [16, -16, HZ], [-16, 16, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-18, -18, 18, 18, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const foot = rrect(-11, -11, 11, 11, 2, 4), top = rrect(-5, -5, 5, 5, 1.5, 4), inner = rrect(-3.8, -3.8, 3.8, 3.8, 0.5, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 5).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(inner, front), H)) });
  // the tower's lattice: cross braces on its two front faces, a dim X per bay
  const hw = (z) => 10.4 - (5.6 * (z - 5)) / (H - 5);
  let lat = "";
  for (let z = 5; z < H - 4; z += 18) {
    const z2 = Math.min(z + 18, H), a = hw(z), b = hw(z2);
    lat += seg(P(-a, a, z), P(b, b, z2)) + seg(P(a, a, z), P(-b, b, z2)) + seg(P(a, -a, z), P(b, b, z2)) + seg(P(a, a, z), P(b, -b, z2));
    lat += seg(P(-b, b, z2), P(b, b, z2)) + seg(P(b, b, z2), P(b, -b, z2));
  }
  mk("path", { class: "nf lo", d: lat }, g);
  put(solid(g), prism(P, front, circ(15, 48), circ(13.6, 48), H, H + 2.5));
  put(solid(g), prism(P, front, circ(3, 20), null, H + 3, HZ - 2));
  const cup = mk("g", {}, g), body = mk("path", { class: "sil" }, cup), mouth = mk("path", { class: "nf lo" }, cup);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const d = [Math.cos(a), Math.sin(a), 0], t = tube(P, [0, 0, HZ], d, -6, 16, 3.4, 10);
    body.setAttribute("d", t.sil);
    mouth.setAttribute("d", t.end);
    // the mouth faces the viewer when it points to +x+y; otherwise the body hides it
    if (d[0] + d[1] > -0.2) body.after(mouth); else body.before(mouth);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    sp.t = sp.t + wrap((over ? Math.atan2(p[1], p[0]) : REST) - sp.t);
    body.classList.toggle("hi", true);
    const deg = Math.round(((((sp.t * 180) / Math.PI) + 135) % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const w = unproj(C, p[0], p[1], 0), r = Math.hypot(w[0], w[1]);
      over = r > 4 && r < 110;
      retarget(w);
    },
    leave: () => { over = false; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mooringmast",
  means: "An airship mooring mast: the swivelling nose cup at the mast head turns to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[330, 250], [90, 250], [200, 300], null],
  mount,
});
