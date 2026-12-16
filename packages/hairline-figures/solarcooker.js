/**
 * Box solar cooker: an insulated box with a glazed top and a pot inside it,
 * four flared reflector flaps hinged on its top edges. The pointer is the
 * sun: each flap swings open on its own spring by how squarely it faces the
 * pointer, and the flap facing it most is bright. At rest the flaps stand at
 * uneven angles, the back flap bright. The slider is how far they open.
 *
 * The pattern: a continuous aim (officechairs' springs, one per flap), hit
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 46, Y1 = 36, H = 18, L = 30, REACH = 130, FAV = 1;
const CX = X1 / 2, CY = Y1 / 2;
// hinge midpoint, outward normal, tangent, half width, rest tilt (deg from vertical)
const FLAPS = [
  { m: [CX, 0], n: [0, -1], t: [1, 0], hw: X1 / 2, rest: 24, min: 14 },
  { m: [0, CY], n: [-1, 0], t: [0, 1], hw: Y1 / 2, rest: 32, min: 14 },
  { m: [CX, Y1], n: [0, 1], t: [1, 0], hw: X1 / 2, rest: 62, min: 48 },
  { m: [X1, CY], n: [1, 0], t: [0, 1], hw: Y1 / 2, rest: 54, min: 48 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.25);
  const ext = [[0, 0, 0], [X1, Y1, 0]];
  for (const f of FLAPS) for (const s of [-1, 1]) ext.push([f.m[0] + f.t[0] * s * (f.hw + 9) + f.n[0] * L * 0.97, f.m[1] + f.t[1] * s * (f.hw + 9) + f.n[1] * L * 0.97, H + L * 0.9]);
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const mkFlap = (f) => { f.g = mk("g", {}, g); f.sil = mk("path", { class: "sil" }, f.g); f.th = mk("path", { class: "nf lo" }, f.g); };
  mkFlap(FLAPS[0]); mkFlap(FLAPS[1]);
  const [br, bi] = rings(0, 0, X1, Y1, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(6, 6, X1 - 6, Y1 - 6, 2, 1)[0], H)) }, g);
  const pot = circ(8, 32).map((q) => ({ ...q, u: q.u + CX, v: q.v + CY }));
  mk("path", { class: "nf lo", d: poly(ringAt(P, pot, H)) }, g);
  mkFlap(FLAPS[2]); mkFlap(FLAPS[3]);

  for (const f of FLAPS) { f.sp = spring(f.rest); f.drawn = NaN; }
  function draw(f) {
    const th = f.sp.x;
    if (Math.abs(th - f.drawn) < 1e-3) return;
    f.drawn = th;
    const a = (th * Math.PI) / 180, out = L * Math.sin(a), up = L * Math.cos(a), w = f.hw + 9;
    const at = (s, ww, o, z) => [f.m[0] + f.t[0] * s * ww + f.n[0] * o, f.m[1] + f.t[1] * s * ww + f.n[1] * o, z];
    const q = [at(-1, f.hw, 0, H), at(1, f.hw, 0, H), at(1, w, out, H + up), at(-1, w, out, H + up)].map((p) => P(...p));
    f.sil.setAttribute("d", poly(fillet(q, [1, 1, 2, 2], 3)));
    const lip = 1.6;
    f.th.setAttribute("d", open([P(...at(-1, w - 1, out - lip * Math.cos(a), H + up - lip)), P(...at(1, w - 1, out - lip * Math.cos(a), H + up - lip))]));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const f of FLAPS) { if (stepS(f.sp, dt)) m = true; draw(f); }
    return m;
  });
  bag.add(B.unregister);

  function aim(dir) {
    let best = FAV, bw = -1;
    FLAPS.forEach((f, k) => {
      const w = dir ? Math.max(0, f.n[0] * dir[0] + f.n[1] * dir[1]) : 0;
      if (w > bw) { bw = w; best = k; }
      f.sp.t = dir ? clamp(f.min + w * (84 - f.min) * amt, 10, 84) : f.rest;
    });
    FLAPS.forEach((f, k) => f.sil.classList.toggle("hi", k === best));
    read.textContent = dir ? Math.round(90 + bw * 85) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy);
      aim(d > REACH || d < 1 ? null : [dx / d, dy / d]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  for (const f of FLAPS) draw(f);
  return { set: (v) => { amt = v; }, destroy: bag.dispose };
}

hairline({
  name: "solarcooker",
  means: "A box solar cooker: its reflector flaps swing open toward the pointer, and the flap facing it most is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[253, 125], [132, 136], [208, 262], null],
  mount,
});
