/**
 * Malt mill: a squat frame carrying two fluted rollers side by side, with a
 * crank on the end of one, and a little crushed grist lying beside them. The
 * pointer is how hard the mill is cranked: the crank swings round on a
 * spring and the rollers turn against each other, their flutes rolling past.
 * At rest the crank stands part way round, bright. The slider is how far the
 * crank goes at full speed.
 *
 * The pattern: a continuous turn (terrain's spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BX = 28, BY = 22, BT = 18, RR = 7, ZC = BT + RR + 1, YR = 17, XR = [-7.6, 7.6], ARM = 14, REST = 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, 0, ZC + RR], [XR[1] - ARM, 34, ZC + ARM], [XR[1] + ARM, 34, ZC - ARM]], 200, 166);
  const P = proj(C), front = facing(C);
  const ring = (c, d, r, n = 24) => {
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u);
    u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const cyl = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d) || 1, e = d.map((x) => x / n); return { sil: poly(hull(ring(a, e, r).concat(ring(b, e, r)))), cap: poly(ring(b, e, r)) }; };
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, BT));
  [[-20, -14], [-17, -11], [-21, -9], [19, 12]].forEach(([x, y]) => place(flatDot(g, C, 1.1, "dot off"), P(x, y, BT)));
  const rollers = XR.map((x, k) => {
    const c = cyl([x, -YR, ZC], [x, YR, ZC], RR);
    mk("path", { class: "sil", d: c.sil }, g);
    mk("path", { class: "nf lo", d: c.cap }, g);
    return { x, dir: k ? 1 : -1, flutes: mk("path", { class: "nf lo" }, g) };
  });
  const axle = cyl([XR[1], YR, ZC], [XR[1], YR + 8, ZC], 2);
  mk("path", { class: "sil", d: axle.sil }, g);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g), knobCap = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN, over = null;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - last) < 1e-4) return;
    last = th;
    for (const r of rollers) {
      let d = "";
      for (let k = 0; k < 10; k++) {
        const a = r.dir * th + (k / 10) * Math.PI * 2, cx = Math.cos(a), sz = Math.sin(a);
        if (cx + 1.4 * sz < 0.15) continue;
        const q = (y) => P(r.x + (RR - 0.3) * cx, y, ZC + (RR - 0.3) * sz);
        d += seg(q(-YR + 1), q(YR - 1));
      }
      r.flutes.setAttribute("d", d);
    }
    const hub = [XR[1], YR + 8, ZC], end = [XR[1] + ARM * Math.cos(th), YR + 8, ZC + ARM * Math.sin(th)];
    arm.setAttribute("d", cyl(hub, end, 2.1).sil);
    const k = cyl(end, [end[0], end[1] + 5, end[2]], 2.6);
    knob.setAttribute("d", k.sil); knobCap.setAttribute("d", k.cap);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const f = over === null ? 0 : (over + 40) / 80;
    sp.t = REST + f * Math.PI * 3 * span;
    arm.classList.add("hi"); knob.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(20 + f * 100) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > BY + 30 || Math.abs(x) > BX + 30 ? null : clamp(x, -40, 40);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { span = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "maltmill",
  means: "Malt mill: the pointer cranks the handle round, and the two fluted rollers turn against each other.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[131, 150], [190, 180], [249, 210], null],
  mount,
});
