/**
 * Melangeur: a stone grinder, a plinth carrying a granite drum, with two
 * granite rollers resting on the drum either side of a centre hub. The
 * pointer, read as an angle round the drum, turns the drum to it; the rollers
 * roll with it and the dial of the drum is the speed set, in rpm. At rest the
 * drum sits a little turned and the near roller is bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the drum's top plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RD = 30, ZD0 = 12, ZD = 22, RR = 9, RX0 = 6, RX1 = 18, REST = 0.7, RM = 12;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

// a roller lying on its side, from a to b, radius R: hull of its two ends, the near end as crease
function cyl(P, a, b, R, n = 32) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
  const near = b[0] + b[1] >= a[0] + a[1] ? b : a;
  const at = (c, r, t) => P(c[0] + r * Math.cos(t) * px, c[1] + r * Math.cos(t) * py, c[2] + r * Math.sin(t));
  const ring = (c, r) => { const o = []; for (let i = 0; i < n; i++) o.push(at(c, r, (i / n) * Math.PI * 2)); return o; };
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)))), crease: poly(ring(near, R - 1)), spoke: (t) => seg(at(near, 1.5, t), at(near, R - 2.5, t)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-RD - 4, -RD - 4, 0], [RD + 4, RD + 4, 0], [RD + 4, -RD - 4, 0], [-RD - 4, RD + 4, 0], [0, 0, ZD + 2 * RR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, ...rings(-RD - 4, -RD - 4, RD + 4, RD + 4, 12, 1.6), 0, ZD0));
  const drum = solid(g);
  put(drum, prism(P, front, circ(RD, 72), circ(RD - 1.6, 72), ZD0, ZD));
  const dots = [];
  for (let k = 0; k < 8; k++) dots.push(flatDot(g, C, 1.3, k === 0 ? "dot m" : "dot off"));

  const rollers = [], hub = solid(g);
  for (const s of [-1, 1]) {
    const grp = mk("g", {}, g), c = cyl(P, [s * RX1, 0, ZD + RR], [s * RX0, 0, ZD + RR], RR);
    const sil = mk("path", { class: "sil", d: c.sil }, grp);
    mk("path", { class: "nf lo", d: c.crease }, grp);
    rollers.push({ c, s, sil, spoke: mk("path", { class: "nf lo" }, grp), grp });
  }
  put(hub, prism(P, front, circ(5, 32), circ(4, 32), ZD, ZD + 2 * RR - 3));
  rollers[0].grp.before(hub.g); // far roller, hub, near roller

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    dots.forEach((d, k) => { const a = t + (k * Math.PI) / 4; place(d, P((RD - 4.5) * Math.cos(a), (RD - 4.5) * Math.sin(a), ZD)); });
    for (const r of rollers) r.spoke.setAttribute("d", r.c.spoke(-r.s * t * (RM / RR)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(over) {
    if (over) { const a = Math.atan2(over[1], over[0]); if (Math.hypot(over[0], over[1]) > 3) sp.t = sp.t + wrap(a - sp.t); }
    else sp.t = sp.t + wrap(REST - sp.t);
    drum.sil.classList.toggle("hi", !!over);
    rollers[1].sil.classList.toggle("hi", !over);
    const deg = ((((sp.t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2));
    read.textContent = over ? Math.round(deg * 120) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZD); set(Math.hypot(x, y) > RD + 12 ? null : [x, y]); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "melangeur",
  means: "A stone melangeur: the pointer, read round the drum, turns the granite drum under its two rollers to a speed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 166], [285, 140], [125, 145], null],
  mount,
});
