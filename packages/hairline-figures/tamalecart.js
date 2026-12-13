/**
 * Tamale cart: a street pushcart, a rounded cabinet with a drawer on two
 * spoked wheels and a push bar behind, and a tall steamer pot on top with a
 * domed, hinged lid and a knob. The pointer nearing the pot opens the lid on
 * its back hinge, on a spring, and the steam rising out of the pot grows with
 * it. At rest the lid sits just ajar, a thread of steam escaping, the knob
 * bright. The slider is how far the lid can open, in degrees.
 *
 * The pattern: a continuous lift (spotlights' spring, on one angle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 25, PY = 17, PR = 13, PZ0 = 40, PZ1 = 60, LR = 14.5, HX = PX - LR, F0 = 8, WR = 14;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fmax = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-18, 0, 0], [50, 40, 0], [50, -4, 0], [-18, 34, 50], [PX, PY, PZ1 + 38], [PX + 4, PY, PZ1 + 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const unit = Math.hypot(...[0, 1].map((j) => P(0.7071, -0.7071, 0)[j] - P(0, 0, 0)[j]));
  const cap = (a, b, r) => {
    const pts = [];
    for (const c of [P(...a), P(...b)]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([c[0] + r * unit * Math.cos(t), c[1] + r * unit * Math.sin(t)]); }
    return poly(hull(pts));
  };
  const xz = (cx, y, cz, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  function wheel(y, s) {
    const w = solid(g);
    w.sil.setAttribute("d", poly(hull(xz(PX, y - 2, WR, WR).concat(xz(PX, y + 2, WR, WR)))));
    let d = poly(xz(PX, y + 2 * s, WR, WR - 3)) + poly(xz(PX, y + 2 * s, WR, 2, 12));
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; d += "M" + P(PX + 2 * Math.cos(t), y + 2 * s, WR + 2 * Math.sin(t)).join(",") + "L" + P(PX + (WR - 3) * Math.cos(t), y + 2 * s, WR + (WR - 3) * Math.sin(t)).join(","); }
    w.cr.setAttribute("d", d);
  }
  wheel(-3, 1);
  // the push bar, behind the cabinet
  mk("path", { class: "sil", d: cap([0, 7, 36], [-16, 7, 50], 1.4) + cap([0, 27, 36], [-16, 27, 50], 1.4) + cap([-16, 1, 50], [-16, 33, 50], 2.4) }, g);
  const [br, bi] = rings(0, 0, 50, 34, 6, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 16, PZ0));
  const drawer = [[8, 21], [42, 21], [42, 33], [8, 33]].map(([x, z]) => P(x, 34, z));
  mk("path", { class: "nf lo", d: poly(drawer) + "M" + P(21, 34, 28).join(",") + "L" + P(29, 34, 28).join(",") }, body.g);
  const pot = solid(g);
  put(pot, prism(P, front, disc(PX, PY, PR), disc(PX, PY, PR - 1.5), PZ0, PZ1));
  mk("path", { class: "nf lo", d: open(ringAt(P, disc(PX, PY, PR).filter(front), PZ0 + 4)) + poly(ringAt(P, disc(PX, PY, PR - 1.5), PZ1)) }, pot.g);
  const lid = mk("path", { class: "sil" }, g), lidCr = mk("path", { class: "nf lo" }, g), knob = mk("path", {}, g);
  const steam = mk("path", { class: "nf lo" }, g);
  wheel(37, 1);

  // the lid: rings in its own frame (dx from the hinge, dy, dz), turned up about the hinge
  const L = (dx, dy, dz, f) => P(HX + dx * Math.cos(f) - dz * Math.sin(f), PY + dy, PZ1 + dx * Math.sin(f) + dz * Math.cos(f));
  const lring = (r, dz, f, n = 36) => circ(r, n).map((q) => L(LR + q.u, q.v, dz, f));
  const ph = spring(F0);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const f = rad(deg);
    lid.setAttribute("d", poly(hull(lring(LR, 0, f).concat(lring(11, 3.5, f), lring(5, 5.5, f)))));
    lidCr.setAttribute("d", poly(lring(LR - 1.5, 1.2, f)));
    knob.setAttribute("d", poly(hull(lring(2.2, 5.5, f, 14).concat(lring(2.2, 9, f, 14)))));
    // once the lid's top turns away from us, the knob goes behind it
    if (Math.cos(f) * 0.5 - Math.sin(f) * 0.612 < 0) lid.before(knob); else lidCr.after(knob);
    const len = 6 + 34 * clamp(deg / 90, 0, 1);
    let d = "";
    [[-6, 2], [1, -4], [7, 3]].forEach(([dy, ph0], k) => {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const s = i / 10, z = PZ1 + 4 + k * 2 + s * len; pts.push(P(PX + 3 + 2.5 * Math.sin(s * 5 + ph0), PY + dy + 2 * Math.cos(s * 4 + ph0), z)); }
      d += open(pts);
    });
    steam.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(Math.round(ph.x * 100) / 100); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const on = x > -30 && x < 72 && y > -18 && y < 52;
    const deg = on ? lerp(22, fmax, clamp(1 - Math.hypot(x - PX, y - PY) / 50, 0, 1)) : F0;
    ph.t = deg;
    lid.classList.toggle("hi", on);
    knob.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  move([-999, -999]);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "tamalecart",
  means: "A tamale cart with a steamer pot: the nearer the pointer, the wider the lid lifts on its hinge and the more steam rises.",
  rules: [1, 3, 5, 8],
  range: [45, 75, 100],
  tour: [[290, 262], [213, 257], [150, 225], null],
  mount,
});
