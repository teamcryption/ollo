/**
 * Inkle loom: a long board with a post at each end, the warp running between
 * them in two sets, and a shed lever on the near post. The nearer the pointer
 * comes, the further the lever swings and the open threads flip up from the
 * heddled ones, opening the shed. At rest the shed is a little open and the
 * open threads are bright. The slider is the reach.
 *
 * The pattern: a continuous answer on one spring; the hit is on the plane of
 * the warp, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -46, X1 = 46, YW = 12, BH = 5, PH = 44, ZF = 32, ZL = 24, ZH = 41, LV = [X1, 7, 20], LL = 15;
const YS = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], REST_T = 0.3;

function mount({ stage, svg, read }, value) {
  let R = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0 - 4, -YW, 0], [X1 + 4, YW, 0], [X0 - 4, YW, 0], [X1 + 4, -YW, 0], [X0, 0, PH + 2], [X1, 0, PH + 2], [X1 + LL + 3, 7, 20 + LL]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(X0 - 4, -YW, X1 + 4, YW, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, BH));
  const post = (x) => { const [r, i] = rings(x - 3, -5, x + 3, 5, 2.5, 0.8); put(solid(g), prism(P, front, r, i, BH, PH)); };
  post(X0);
  const fixed = mk("path", { class: "nf" }, g), moving = mk("path", { class: "nf hi" }, g);
  fixed.setAttribute("d", YS.filter((_, i) => i % 2 === 0).map((y) => seg(P(X0 + 3, y, ZF), P(X1 - 3, y, ZF))).join(""));
  post(X1);
  const lever = mk("path", { class: "sil" }, g), hub = mk("path", { class: "nf lo" }, g);
  const st = spring(REST_T);
  let last = NaN;

  function capsule(a, b, r) {
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push(P(c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t))); }
    return poly(hull(pts));
  }
  function draw(t) {
    if (t === last) return;
    last = t;
    const zm = lerp(ZL, ZH, t);
    moving.setAttribute("d", YS.filter((_, i) => i % 2 === 1).map((y) => seg(P(X0 + 3, y, ZF), P(X1 - 3, y, zm))).join(""));
    const th = rad(lerp(-35, 35, t)), end = [LV[0] + LL * Math.cos(th), LV[1], LV[2] + LL * Math.sin(th)];
    lever.setAttribute("d", capsule(LV, end, 1.8));
    const ring = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push(P(LV[0] + 2.6 * Math.cos(a), LV[1] + 0.5, LV[2] + 2.6 * Math.sin(a))); }
    hub.setAttribute("d", poly(ring));
  }

  const B = register(stage, (dt) => { const m = stepS(st, dt); draw(st.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZF), d = Math.hypot(x * 0.6, y);
      if (d < R) t = clamp(1.1 - d / R, 0.15, 1);
    }
    st.t = t ?? REST_T;
    read.textContent = t === null ? "rest" : `${Math.round(lerp(-35, 35, st.t))}°`;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { R = v; }, destroy: bag.dispose };
}

hairline({
  name: "inkleloom",
  means: "An inkle loom: as the pointer nears, the shed lever swings and the open warp threads flip up, opening the shed.",
  rules: [1, 3, 5, 8],
  range: [30, 55, 80],
  tour: [[200, 150], [250, 170], [150, 140], null],
  mount,
});
