/**
 * Hoop bender: a rotary bending jig on its table, a round former with a
 * centre pin, a steel tube clamped against it, and a bending arm with a
 * roller and a handle. The pointer is where the arm should be: the arm swings
 * round the former toward it and the tube bends round the jig behind the
 * roller, its free end running off straight. At rest the tube is part bent,
 * the handle bright. The slider is the most the jig will bend.
 *
 * The pattern: a continuous aim (spotlights) on an angle; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, RT = 4.5, ZC = 11, A0 = rad(45), L1 = 62, L2 = 52, ARM = 50, REST = rad(35);
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = rad(value);
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-62, -62, 0], [62, 62, 0], [62, -62, 0], [-62, 62, 0], [0, 0, 32]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), up = P(0, 0, 1), W = RT * (Math.abs(up[1] - o[1]) / 0.866) * 0.95;
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-50, -50, 50, 50, 12, 2);
  put(solid(g), prism(P, front, tr, ti, 0, 5));
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 2, 48), 5, 17));
  const tube = mk("path", { class: "sil" }, g), ridge = mk("path", { class: "nf lo" }, g);
  const roller = solid(g), arm = solid(g), knob = solid(g);
  put(solid(g), prism(P, front, circ(4, 20), circ(2.6, 20), 17, 25));
  const th = spring(REST);
  let last = NaN, act = false;

  function draw() {
    const t = th.x;
    if (Math.abs(t - last) < 1e-4) return;
    last = t;
    const rc = R + RT, line = [];
    const sx = rc * Math.cos(A0), sy = rc * Math.sin(A0), tx = -Math.sin(A0), ty = Math.cos(A0);
    for (let i = 6; i >= 1; i--) line.push([sx - tx * (L1 * i) / 6, sy - ty * (L1 * i) / 6]);
    const n = Math.max(2, Math.ceil(t / 0.08));
    for (let i = 0; i <= n; i++) { const a = A0 + (t * i) / n; line.push([rc * Math.cos(a), rc * Math.sin(a)]); }
    const ae = A0 + t, ex = rc * Math.cos(ae), ey = rc * Math.sin(ae), ux = -Math.sin(ae), uy = Math.cos(ae);
    for (let i = 1; i <= 5; i++) line.push([ex + (ux * L2 * i) / 5, ey + (uy * L2 * i) / 5]);
    // the tube's outline, offset on screen from its axis, with round ends
    const s = line.map(([x, y]) => P(x, y, ZC)), L = [], Rr = [];
    s.forEach((p, i) => {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      L.push([p[0] - (dy / m) * W, p[1] + (dx / m) * W]); Rr.push([p[0] + (dy / m) * W, p[1] - (dx / m) * W]);
    });
    const cap = (p, q, c) => { const a0 = Math.atan2(p[1] - c[1], p[0] - c[0]), out = []; for (let i = 1; i < 8; i++) { const a = a0 + (Math.PI * i) / 8; out.push([c[0] + W * Math.cos(a), c[1] + W * Math.sin(a)]); } return out; };
    const end = s.length - 1;
    tube.setAttribute("d", poly([...L, ...cap(L[end], Rr[end], s[end]), ...Rr.reverse(), ...cap(Rr[Rr.length - 1], L[0], s[0])]));
    ridge.setAttribute("d", open(line.map(([x, y]) => P(x, y, ZC + RT * 0.75))));
    const rx = (rc + RT + 5) * Math.cos(ae), ry = (rc + RT + 5) * Math.sin(ae);
    put(roller, prism(P, front, disc(rx, ry, 5), disc(rx, ry, 3.4), 5, 19));
    const [ar, ai] = rings(-6, -6, ARM + 6, 6, 6, 1.4);
    put(arm, prism(P, front, turn(ar, ae), turn(ai, ae), 19, 23));
    const kx = ARM * Math.cos(ae), ky = ARM * Math.sin(ae);
    put(knob, prism(P, front, disc(kx, ky, 3.6, 20), disc(kx, ky, 2.2, 20), 23, 34));
    read.textContent = act ? `${Math.round((t * 180) / Math.PI)}°` : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(t, on) {
    act = on; th.t = t; last = NaN;
    tube.classList.toggle("hi", on);
    knob.sil.classList.toggle("hi", !on);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 12 || r > 110) return set(REST, false);
      let d = Math.atan2(y, x) - A0;
      while (d < -Math.PI / 2) d += Math.PI * 2;
      while (d >= Math.PI * 1.5) d -= Math.PI * 2;
      set(clamp(d, rad(8), maxT), true);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST, false);
  return { set: (v) => { maxT = rad(v); }, destroy: bag.dispose };
}

hairline({
  name: "hoopbender",
  means: "A hoop bender: its arm swings round the former toward the pointer and the steel tube bends round the jig behind it.",
  rules: [1, 3, 5, 8],
  range: [60, 90, 120],
  tour: [[200, 221], [150, 200], [117, 149], null],
  mount,
});
