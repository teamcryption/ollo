/**
 * Pretzel cart: a street cart on two spoked wheels with a push handle, and a
 * glass warmer on top holding a row of pretzels, its lid hinged at the back.
 * The pointer is the customer: the nearer it comes, the wider the lid swings
 * open toward it, on a spring. At rest the lid stands just ajar, bright. The
 * slider is the reach of the pointer.
 *
 * The pattern: a continuous falloff on one angle; the hit is on the cart's
 * top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, open, place, pointer, put, register, solid,
} = HL;

const L = 60, Wd = 30, BZ = 22, TZ = 44, GZ = 64, G0 = 5, G1 = 25, REST = 8, MAX = 72;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-16, 0, 0], [L, Wd + 4, 0], [L, 0, 0], [-16, Wd + 4, 0], [-16, 0, 52], [4, G0, GZ + 21], [L - 4, G0, GZ + 21], [L, Wd, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y, cz, R) => { const p = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; p.push(P(cx + R * Math.cos(a), y, cz + R * Math.sin(a))); } return p; };
  const wheelAt = (y0, y1) => {
    mk("path", { d: poly(hull(wheel(30, y0, 12, 12).concat(wheel(30, y1, 12, 12)))), class: "sil" }, g);
    mk("path", { d: poly(wheel(30, y1, 12, 10)), class: "nf lo" }, g);
    let d = "";
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; d += open([P(30, y1, 12), P(30 + 10 * Math.cos(a), y1, 12 + 10 * Math.sin(a))]); }
    mk("path", { d, class: "nf lo" }, g);
    place(flatDot(g, C, 1.3, "dot off"), P(30, y1, 12));
  };
  wheelAt(-3, -1);
  // the push handle, behind the body
  const rod = (a, b, r = 1.2) => mk("path", { d: poly(hull(a.concat(b))), class: "sil" }, g);
  const ring = (x, y, z, r) => { const p = []; for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; p.push(P(x + r * Math.cos(t), y + r * Math.sin(t), z)); } return p; };
  rod(ring(2, 5, TZ - 3, 1.2), ring(-14, 5, 50, 1.2));
  rod(ring(2, Wd - 5, TZ - 3, 1.2), ring(-14, Wd - 5, 50, 1.2));
  rod(ring(-14, 3, 50, 1.6), ring(-14, Wd - 3, 50, 1.6));
  put(solid(g), prism(P, front, ...rings(0, 0, L, Wd, 4, 1.6), BZ, TZ));
  put(solid(g), prism(P, front, ...rings(-1, -1, L + 1, Wd + 1, 4, 1.2), TZ, TZ + 2));
  mk("path", { class: "nf lo", d: poly([[14, Wd, BZ + 5], [46, Wd, BZ + 5], [46, Wd, TZ - 5], [14, Wd, TZ - 5]].map((p) => P(...p))) }, g);
  wheelAt(Wd + 1, Wd + 3);
  // the warmer: glass case, a rail, pretzels hanging in it
  const [gr, gi] = rings(4, G0, L - 4, G1, 2, 1);
  put(solid(g), prism(P, front, gr, null, TZ + 2, TZ + 4));
  mk("path", { class: "nf lo", d: open([P(8, 15, GZ - 3), P(L - 8, 15, GZ - 3)]) }, g);
  const pretzel = (cx, cz, s) => {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2, hx = 16 * Math.sin(t) ** 3, hz = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push(P(cx + hx * s, 15, cz + hz * s));
    }
    const notch = P(cx, 15, cz + 5 * s);
    mk("path", { class: "nf", d: open(pts) + open([notch, P(cx + 9 * s, 15, cz - 6 * s)]) + open([notch, P(cx - 9 * s, 15, cz - 6 * s)]) }, g);
  };
  [14, 30, 46].forEach((x) => pretzel(x, 53, 0.42));
  const glass = prism(P, front, gr, gi, TZ + 4, GZ);
  mk("path", { class: "nf sil", d: glass.sil }, g);
  const lid = mk("path", { class: "sil hi" }, g);
  place(flatDot(g, C, 1.2, "dot m"), P(L / 2, G0, GZ));

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const a = (sp.x * Math.PI) / 180;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const D = G1 - G0 + 1, c = Math.cos(a), s = Math.sin(a), pts = [];
    for (const x of [3, L - 3]) for (const t of [-1, D]) for (const h of [0, 1.8]) pts.push(P(x, G0 + t * c - h * s, GZ + t * s + h * c));
    lid.setAttribute("d", poly(hull(pts)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let out = "rest";
    sp.t = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      if (x > -20 && x < L + 24 && y > -12 && y < Wd + 30) {
        const d = Math.hypot(x - L / 2, Math.max(0, y - Wd / 2)), t = clamp(1 - d / (46 * reach), 0, 1);
        sp.t = REST + (MAX - REST) * t;
        out = Math.round(sp.t) + "°";
      }
    }
    read.textContent = out;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pretzelcart",
  means: "A pretzel cart with a glass warmer: the nearer the pointer comes, the wider the warmer's lid swings open toward it.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[283, 198], [209, 198], [194, 172], null],
  mount,
});
