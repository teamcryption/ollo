/**
 * Trailer bike: a child's half-bike, one rear wheel with spokes, a saddle,
 * cranks, its own little handlebar and a long boom running forward to the
 * hitch clamped on a stub of the lead bike's seat post. The pointer is where
 * the rider leans: the half-bike rolls on a spring about the line from hitch
 * to tyre, the hitch pivoting with it, and the wheel goes bright. At rest it
 * leans a little to one side, the hitch bright. The slider is how far it may
 * lean.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, unproj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const H = [-58, 0, 40], G = [24, 0, 0], AX = [24, 0, 16], BB = [-6, 0, 14], ST = [6, 0, 40], HB = [-16, 0, 42], WR = 16, REST = -16;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const K = unit(sub(G, H));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-62, -14, 0], [42, 14, 0], [42, -14, 54], [-62, 14, 54], [-62, -14, 54], [42, 14, 54]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const tube = (a, b, r, n = 10) => {
    const d = unit(sub(b, a)), z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = unit(cross(d, z)), v = cross(u, d), pts = [];
    for (const e of [a, b]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => e[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])))); }
    return poly(hull(pts));
  };
  // the lead bike's seat-post stub and the hitch clamp stay put
  mk("path", { class: "sil", d: tube([H[0], 0, 18], [H[0], 0, 50], 2) }, g);
  const clamp_ = mk("path", { class: "sil hi", d: tube([H[0], 0, H[2] - 3], [H[0], 0, H[2] + 3], 3.6, 16) }, g);
  const el = {};
  for (const k of ["farStays", "wheel", "spokes", "boom", "frame", "bar", "seat", "nearStays", "crank"]) el[k] = mk("path", { class: k === "wheel" ? "nf sil" : k === "spokes" ? "nf lo" : "sil" }, g);

  const th = spring(rad(-REST));
  let last = NaN;
  function draw() {
    const a = th.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a);
    // Rodrigues: roll a point about the axis from the hitch to the tyre's contact
    const R = (p) => {
      const v = sub(p, H), kv = cross(K, v), kd = dot(K, v);
      return [0, 1, 2].map((j) => H[j] + v[j] * c + kv[j] * s + K[j] * kd * (1 - c));
    };
    const T = (a3, b3, r, n) => tube(R(a3), R(b3), r, n);
    const off = (p, y) => [p[0], y, p[2]];
    el.farStays.setAttribute("d", T(off(BB, -2.5), off(AX, -2.5), 1.2) + T(off(ST, -2.5), off(AX, -2.5), 1.1));
    el.nearStays.setAttribute("d", T(off(BB, 2.5), off(AX, 2.5), 1.2) + T(off(ST, 2.5), off(AX, 2.5), 1.1));
    const wheel = (r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(...R([AX[0] + r * Math.cos(t), 0, AX[2] + r * Math.sin(t)])); });
    el.wheel.setAttribute("d", poly(wheel(WR)) + poly(wheel(WR - 2.4)));
    let sp = "";
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; sp += open([P(...R(AX)), P(...R([AX[0] + (WR - 2.4) * Math.cos(t), 0, AX[2] + (WR - 2.4) * Math.sin(t)]))]); }
    el.spokes.setAttribute("d", sp);
    el.boom.setAttribute("d", T([H[0] + 3, 0, H[2]], HB, 1.8) + T(HB, ST, 1.8));
    el.frame.setAttribute("d", T(BB, ST, 1.6) + T(BB, [HB[0] + 2, 0, HB[2] - 1], 1.6) + T(HB, [HB[0] - 1, 0, HB[2] + 8], 1.3));
    el.bar.setAttribute("d", T([HB[0] - 1, -8, HB[2] + 8], [HB[0] - 1, 8, HB[2] + 8], 1.3));
    el.seat.setAttribute("d", T([ST[0] - 1, 0, ST[2]], [ST[0] - 1, 0, ST[2] + 5], 1.1) + T([ST[0] - 6, 0, ST[2] + 6], [ST[0] + 5, 0, ST[2] + 6], 2.6));
    el.crank.setAttribute("d", T(BB, [BB[0] + 5, 4, BB[2] - 5], 1) + T([BB[0] + 5, 4, BB[2] - 5], [BB[0] + 5, 8, BB[2] - 5], 1.2) + T(BB, [BB[0] - 5, -4, BB[2] + 5], 1));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(over) {
    const deg = over ? clamp(over[1] * 1.4, -28, 28) * reach : REST;
    th.t = rad(-deg);
    el.wheel.classList.toggle("hi", !!over);
    clamp_.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(Math.abs(deg)) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(x < -80 || x > 60 || Math.abs(y) > 50 ? null : [x, y]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "trailerbike",
  means: "A trailer bike: the half-bike leans toward the pointer, rolling about its hitch, and the wheel goes bright.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[255, 184], [160, 150], [233, 250], null],
  mount,
});
